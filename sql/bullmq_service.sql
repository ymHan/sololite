-- queue_service_improved.sql
-- Solo Lite - Queue Service (녹화 예약 관리)
-- 개선 사항: 서비스 공통 권장사항(soft delete, updated_at 갱신 등) 적용 + 상세 주석

-- =====================================================================
-- 확장 및 스키마 생성
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- UUID 생성용
CREATE EXTENSION IF NOT EXISTS btree_gist; -- time range 중복 체크를 위한 GiST 인덱스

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
    CREATE TYPE reservation_status AS ENUM ('waiting','queued','processing','completed','failed','cancelled');
  END IF;
END$$;

-- =====================================================================
-- updated_at 자동 갱신 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 채널 테이블 (채널 단위로 예약 관리)
-- =====================================================================
CREATE TABLE IF NOT EXISTS channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 채널 PK
  partner_id UUID NOT NULL,                                  -- 소속 파트너 UUID
  channel_key VARCHAR(100) NOT NULL UNIQUE,                  -- 채널 고유 키
  name VARCHAR(255) NOT NULL,                                -- 채널 이름(예: "경기장 1번 카메라")
  is_active BOOLEAN NOT NULL DEFAULT true,                   -- 활성화 여부
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 생성 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 수정 시각
  deleted_at TIMESTAMPTZ                                     -- soft delete 시각
);
COMMENT ON TABLE channels IS '녹화 예약이 발생하는 채널(파트너 소속)';
CREATE TRIGGER trg_queue_channels_update
BEFORE UPDATE ON channels
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX IF NOT EXISTS idx_queue_channels_partner_id ON channels(partner_id);
CREATE INDEX IF NOT EXISTS idx_queue_channels_deleted ON channels(deleted_at);

-- =====================================================================
-- 녹화 예약 테이블 (예약 단위 관리)
-- =====================================================================
CREATE TABLE IF NOT EXISTS recording_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 예약 PK
  partner_id UUID NOT NULL,                                  -- 소속 파트너
  channel_key VARCHAR(100) NOT NULL,                         -- 채널 키(FK)
  start_time TIMESTAMPTZ NOT NULL,                           -- 녹화 시작 시각
  end_time TIMESTAMPTZ NOT NULL,                             -- 녹화 종료 시각
  job_id VARCHAR(100),                                       -- BullMQ 등 큐 잡 ID
  status reservation_status NOT NULL DEFAULT 'waiting',-- 예약 상태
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
COMMENT ON TABLE recording_reservations IS '녹화 예약(시작/종료/상태/오버레이)';
CREATE TRIGGER trg_queue_reservations_update
BEFORE UPDATE ON recording_reservations
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 내부 FK: 채널 키 참조
ALTER TABLE recording_reservations
ADD CONSTRAINT fk_queue_reservations_channel_key
FOREIGN KEY (channel_key) REFERENCES channels(channel_key) ON DELETE CASCADE;

-- 인덱스 최적화
CREATE INDEX IF NOT EXISTS idx_queue_reservations_partner_id ON recording_reservations(partner_id);
CREATE INDEX IF NOT EXISTS idx_queue_reservations_status ON recording_reservations(status);
CREATE INDEX IF NOT EXISTS idx_queue_reservations_time ON recording_reservations(start_time DESC, end_time DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_queue_reservations_job_id_unique
  ON recording_reservations(job_id) WHERE job_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_queue_reservations_partner_status_time
  ON recording_reservations(partner_id, status, start_time DESC);
CREATE INDEX IF NOT EXISTS idx_queue_reservations_deleted ON recording_reservations(deleted_at);

-- =====================================================================
-- 예약 로그 (상태 변경 이력)
-- =====================================================================
CREATE TABLE IF NOT EXISTS reservation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 로그 PK
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 로그 생성 시각
  reservation_id UUID NOT NULL,                              -- 예약 FK
  status reservation_status NOT NULL,                  -- 상태 값
  message TEXT,                                              -- 상태 변경 메시지
  error_code VARCHAR(50),                                    -- 오류 코드(실패 시)
  metadata JSONB,                                            -- 추가 메타데이터(JSON)
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE reservation_logs IS '예약 상태 변경 로그(이력 추적)';
CREATE TRIGGER trg_queue_res_logs_update
BEFORE UPDATE ON reservation_logs
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX IF NOT EXISTS idx_queue_logs_reservation_id ON reservation_logs(reservation_id);
CREATE INDEX IF NOT EXISTS idx_queue_logs_status ON reservation_logs(status);
CREATE INDEX IF NOT EXISTS idx_queue_logs_deleted ON reservation_logs(deleted_at);

-- =====================================================================
-- 상태 변경 시 자동 로그 기록 트리거
-- =====================================================================
CREATE OR REPLACE FUNCTION log_reservation_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- 상태가 변경되었을 때만 로그 삽입
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO reservation_logs (reservation_id, status, message, metadata)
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

DROP TRIGGER IF EXISTS trg_queue_log_status_change ON recording_reservations;
CREATE TRIGGER trg_queue_log_status_change
AFTER UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION log_reservation_status_change();

-- =====================================================================
-- 큐 설정 테이블 (BullMQ 설정 관리)
-- =====================================================================
CREATE TABLE IF NOT EXISTS queue_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 설정 PK
  queue_name VARCHAR(100) NOT NULL UNIQUE,                   -- 큐 이름 (예: 'recording')
  max_concurrency INTEGER NOT NULL DEFAULT 1,                -- 최대 동시 작업 수
  retry_attempts INTEGER NOT NULL DEFAULT 3,                 -- 재시도 횟수
  retry_delay_ms INTEGER NOT NULL DEFAULT 2000,              -- 재시도 지연 시간(ms)
  remove_on_complete INTEGER NOT NULL DEFAULT 100,           -- 완료된 작업 보관 개수
  remove_on_fail INTEGER NOT NULL DEFAULT 50,                -- 실패한 작업 보관 개수
  is_active BOOLEAN NOT NULL DEFAULT true,                   -- 활성화 여부
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE queue_settings IS 'BullMQ 큐별 설정 관리';
CREATE TRIGGER trg_queue_settings_update
BEFORE UPDATE ON queue_settings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX IF NOT EXISTS idx_queue_settings_queue_name ON queue_settings(queue_name);
CREATE INDEX IF NOT EXISTS idx_queue_settings_deleted ON queue_settings(deleted_at);

-- 기본 큐 설정 삽입
INSERT INTO queue_settings (queue_name, max_concurrency, retry_attempts, retry_delay_ms, remove_on_complete, remove_on_fail)
VALUES ('recording', 5, 3, 2000, 100, 50)
ON CONFLICT (queue_name) DO NOTHING;

-- =====================================================================
-- 작업 메타데이터 테이블 (BullMQ Job 확장 정보)
-- =====================================================================
CREATE TABLE IF NOT EXISTS job_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 메타데이터 PK
  job_id VARCHAR(100) NOT NULL UNIQUE,                       -- BullMQ Job ID
  reservation_id UUID NOT NULL,                              -- 예약 FK
  queue_name VARCHAR(100) NOT NULL,                          -- 큐 이름
  job_type VARCHAR(50) NOT NULL DEFAULT 'recording',         -- 작업 타입
  priority INTEGER NOT NULL DEFAULT 0,                       -- 우선순위 (높을수록 우선)
  delay_ms INTEGER NOT NULL DEFAULT 0,                       -- 지연 시간(ms)
  job_data JSONB NOT NULL DEFAULT '{}',                      -- 작업 데이터
  progress INTEGER NOT NULL DEFAULT 0,                       -- 진행률 (0-100)
  result_data JSONB,                                          -- 결과 데이터
  error_data JSONB,                                           -- 오류 데이터
  started_at TIMESTAMPTZ,                                    -- 시작 시각
  completed_at TIMESTAMPTZ,                                   -- 완료 시각
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE job_metadata IS 'BullMQ 작업 메타데이터 및 확장 정보';
CREATE TRIGGER trg_job_metadata_update
BEFORE UPDATE ON job_metadata
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- FK 제약조건
ALTER TABLE job_metadata
ADD CONSTRAINT fk_job_metadata_reservation_id
FOREIGN KEY (reservation_id) REFERENCES recording_reservations(id) ON DELETE CASCADE;

-- 인덱스 최적화
CREATE INDEX IF NOT EXISTS idx_job_metadata_job_id ON job_metadata(job_id);
CREATE INDEX IF NOT EXISTS idx_job_metadata_reservation_id ON job_metadata(reservation_id);
CREATE INDEX IF NOT EXISTS idx_job_metadata_queue_name ON job_metadata(queue_name);
CREATE INDEX IF NOT EXISTS idx_job_metadata_job_type ON job_metadata(job_type);
CREATE INDEX IF NOT EXISTS idx_job_metadata_priority ON job_metadata(priority DESC);
CREATE INDEX IF NOT EXISTS idx_job_metadata_deleted ON job_metadata(deleted_at);

-- =====================================================================
-- 큐 통계 테이블 (성능 모니터링)
-- =====================================================================
CREATE TABLE IF NOT EXISTS queue_statistics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 통계 PK
  queue_name VARCHAR(100) NOT NULL,                          -- 큐 이름
  date DATE NOT NULL DEFAULT CURRENT_DATE,                   -- 통계 날짜
  total_jobs INTEGER NOT NULL DEFAULT 0,                     -- 총 작업 수
  completed_jobs INTEGER NOT NULL DEFAULT 0,                  -- 완료된 작업 수
  failed_jobs INTEGER NOT NULL DEFAULT 0,                    -- 실패한 작업 수
  cancelled_jobs INTEGER NOT NULL DEFAULT 0,                  -- 취소된 작업 수
  avg_processing_time_ms INTEGER NOT NULL DEFAULT 0,          -- 평균 처리 시간(ms)
  max_processing_time_ms INTEGER NOT NULL DEFAULT 0,          -- 최대 처리 시간(ms)
  min_processing_time_ms INTEGER NOT NULL DEFAULT 0,          -- 최소 처리 시간(ms)
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(queue_name, date)
);
COMMENT ON TABLE queue_statistics IS '큐별 일일 통계 (성능 모니터링)';
CREATE TRIGGER trg_queue_statistics_update
BEFORE UPDATE ON queue_statistics
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX IF NOT EXISTS idx_queue_statistics_queue_date ON queue_statistics(queue_name, date DESC);
CREATE INDEX IF NOT EXISTS idx_queue_statistics_date ON queue_statistics(date DESC);

-- =====================================================================
-- 작업 진행률 업데이트 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION update_job_progress()
RETURNS TRIGGER AS $$
BEGIN
  -- 작업 메타데이터의 진행률 업데이트
  IF NEW.job_id IS NOT NULL THEN
    UPDATE job_metadata 
    SET progress = CASE 
      WHEN NEW.status = 'waiting' THEN 0
      WHEN NEW.status = 'queued' THEN 10
      WHEN NEW.status = 'processing' THEN 50
      WHEN NEW.status = 'completed' THEN 100
      WHEN NEW.status = 'failed' THEN 0
      WHEN NEW.status = 'cancelled' THEN 0
      ELSE progress
    END,
    started_at = CASE 
      WHEN NEW.status = 'processing' AND OLD.status != 'processing' THEN CURRENT_TIMESTAMP
      ELSE started_at
    END,
    completed_at = CASE 
      WHEN NEW.status IN ('completed', 'failed', 'cancelled') AND OLD.status NOT IN ('completed', 'failed', 'cancelled') THEN CURRENT_TIMESTAMP
      ELSE completed_at
    END
    WHERE job_id = NEW.job_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_job_progress ON recording_reservations;
CREATE TRIGGER trg_update_job_progress
AFTER UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION update_job_progress();

-- =====================================================================
-- 통계 집계 함수 (일일 통계 업데이트)
-- =====================================================================
CREATE OR REPLACE FUNCTION update_daily_queue_statistics()
RETURNS TRIGGER AS $$
DECLARE
  stat_date DATE := CURRENT_DATE;
BEGIN
  -- 해당 큐의 오늘 통계 업데이트
  INSERT INTO queue_statistics (
    queue_name, date, total_jobs, completed_jobs, failed_jobs, cancelled_jobs
  )
  VALUES (
    'recording', stat_date, 1, 
    CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
    CASE WHEN NEW.status = 'failed' THEN 1 ELSE 0 END,
    CASE WHEN NEW.status = 'cancelled' THEN 1 ELSE 0 END
  )
  ON CONFLICT (queue_name, date) 
  DO UPDATE SET
    total_jobs = queue_statistics.total_jobs + 1,
    completed_jobs = queue_statistics.completed_jobs + 
      CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
    failed_jobs = queue_statistics.failed_jobs + 
      CASE WHEN NEW.status = 'failed' THEN 1 ELSE 0 END,
    cancelled_jobs = queue_statistics.cancelled_jobs + 
      CASE WHEN NEW.status = 'cancelled' THEN 1 ELSE 0 END,
    updated_at = CURRENT_TIMESTAMP;
    
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_daily_stats ON recording_reservations;
CREATE TRIGGER trg_update_daily_stats
AFTER UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION update_daily_queue_statistics();
