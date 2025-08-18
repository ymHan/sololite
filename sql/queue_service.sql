-- queue_service_improved.sql
-- Solo Lite - Queue Service (녹화 예약 관리)
-- 개선 사항: 서비스 공통 권장사항(soft delete, updated_at 갱신 등) 적용 + 상세 주석

-- =====================================================================
-- 확장 및 스키마 생성
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- UUID 생성용
CREATE EXTENSION IF NOT EXISTS btree_gist; -- time range 중복 체크를 위한 GiST 인덱스
CREATE SCHEMA IF NOT EXISTS queue;

-- =====================================================================
-- ENUM 정의
-- =====================================================================
DO $$
BEGIN
  -- 예약 상태 ENUM
  -- waiting: 예약만 등록된 상태
  -- queued: 큐에 작업이 들어간 상태
  -- processing: 실제 녹화 중
  -- completed: 녹화 완료
  -- failed: 오류로 실패
  -- cancelled: 취소됨
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reservation_status') THEN
    CREATE TYPE queue.reservation_status AS ENUM ('waiting','queued','processing','completed','failed','cancelled');
  END IF;
END$$;

-- =====================================================================
-- updated_at 자동 갱신 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION queue.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 채널 테이블 (채널 단위로 예약 관리)
-- =====================================================================
CREATE TABLE IF NOT EXISTS queue.channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 채널 PK
  partner_id UUID NOT NULL,                                  -- 소속 파트너 UUID
  channel_key VARCHAR(100) NOT NULL UNIQUE,                  -- 채널 고유 키
  name VARCHAR(255) NOT NULL,                                -- 채널 이름(예: "경기장 1번 카메라")
  is_active BOOLEAN NOT NULL DEFAULT true,                   -- 활성화 여부
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 생성 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 수정 시각
  deleted_at TIMESTAMPTZ                                     -- soft delete 시각
);
COMMENT ON TABLE queue.channels IS '녹화 예약이 발생하는 채널(파트너 소속)';
CREATE TRIGGER trg_queue_channels_update
BEFORE UPDATE ON queue.channels
FOR EACH ROW EXECUTE FUNCTION queue.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_queue_channels_partner_id ON queue.channels(partner_id);
CREATE INDEX IF NOT EXISTS idx_queue_channels_deleted ON queue.channels(deleted_at);

-- =====================================================================
-- 녹화 예약 테이블 (예약 단위 관리)
-- =====================================================================
CREATE TABLE IF NOT EXISTS queue.recording_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 예약 PK
  partner_id UUID NOT NULL,                                  -- 소속 파트너
  channel_key VARCHAR(100) NOT NULL,                         -- 채널 키(FK)
  start_time TIMESTAMPTZ NOT NULL,                           -- 녹화 시작 시각
  end_time TIMESTAMPTZ NOT NULL,                             -- 녹화 종료 시각
  job_id VARCHAR(100),                                       -- BullMQ 등 큐 잡 ID
  status queue.reservation_status NOT NULL DEFAULT 'waiting',-- 예약 상태
  overlay_required BOOLEAN NOT NULL DEFAULT false,           -- 오버레이 필요 여부
  cancel_reason TEXT,                                        -- 취소 사유(취소 시만)
  created_by UUID,                                           -- 생성 주체 ID
  created_by_type VARCHAR(20),                               -- 생성 주체 타입(user/system 등)
  updated_by UUID,                                           -- 마지막 수정 주체
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ,
  UNIQUE(channel_key, start_time),                           -- 동일 채널, 동일 시작 시각 예약 불가
  CONSTRAINT chk_time_order CHECK (start_time < end_time),   -- 시작 < 종료 제약
  CONSTRAINT no_time_overlap EXCLUDE USING gist (            -- 동일 채널 중복 시간 예약 금지
    channel_key WITH =,
    tstzrange(start_time, end_time) WITH &&
  )
);
COMMENT ON TABLE queue.recording_reservations IS '녹화 예약(시작/종료/상태/오버레이)';
CREATE TRIGGER trg_queue_reservations_update
BEFORE UPDATE ON queue.recording_reservations
FOR EACH ROW EXECUTE FUNCTION queue.set_updated_at();

-- 내부 FK: 채널 키 참조
ALTER TABLE queue.recording_reservations
ADD CONSTRAINT fk_queue_reservations_channel_key
FOREIGN KEY (channel_key) REFERENCES queue.channels(channel_key) ON DELETE CASCADE;

-- 인덱스 최적화
CREATE INDEX IF NOT EXISTS idx_queue_reservations_partner_id ON queue.recording_reservations(partner_id);
CREATE INDEX IF NOT EXISTS idx_queue_reservations_status ON queue.recording_reservations(status);
CREATE INDEX IF NOT EXISTS idx_queue_reservations_time ON queue.recording_reservations(start_time DESC, end_time DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_queue_reservations_job_id_unique
  ON queue.recording_reservations(job_id) WHERE job_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_queue_reservations_partner_status_time
  ON queue.recording_reservations(partner_id, status, start_time DESC);
CREATE INDEX IF NOT EXISTS idx_queue_reservations_deleted ON queue.recording_reservations(deleted_at);

-- =====================================================================
-- 예약 로그 (상태 변경 이력)
-- =====================================================================
CREATE TABLE IF NOT EXISTS queue.reservation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 로그 PK
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 로그 생성 시각
  reservation_id UUID NOT NULL,                              -- 예약 FK
  status queue.reservation_status NOT NULL,                  -- 상태 값
  message TEXT,                                              -- 상태 변경 메시지
  error_code VARCHAR(50),                                    -- 오류 코드(실패 시)
  metadata JSONB,                                            -- 추가 메타데이터(JSON)
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE queue.reservation_logs IS '예약 상태 변경 로그(이력 추적)';
CREATE TRIGGER trg_queue_res_logs_update
BEFORE UPDATE ON queue.reservation_logs
FOR EACH ROW EXECUTE FUNCTION queue.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_queue_logs_reservation_id ON queue.reservation_logs(reservation_id);
CREATE INDEX IF NOT EXISTS idx_queue_logs_status ON queue.reservation_logs(status);
CREATE INDEX IF NOT EXISTS idx_queue_logs_deleted ON queue.reservation_logs(deleted_at);

-- =====================================================================
-- 상태 변경 시 자동 로그 기록 트리거
-- =====================================================================
CREATE OR REPLACE FUNCTION queue.log_reservation_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- 상태가 변경되었을 때만 로그 삽입
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO queue.reservation_logs (reservation_id, status, message, metadata)
    VALUES (
      NEW.id,
      NEW.status,
      CONCAT('Status changed from ', OLD.status, ' to ', NEW.status),
      jsonb_build_object('updated_by', NEW.updated_by, 'updated_at', CURRENT_TIMESTAMP)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_queue_log_status_change ON queue.recording_reservations;
CREATE TRIGGER trg_queue_log_status_change
AFTER UPDATE ON queue.recording_reservations
FOR EACH ROW
EXECUTE FUNCTION queue.log_reservation_status_change();
