-- queue_service.sql (수정본)
-- DB: queue_service
-- 필요 시: CREATE DATABASE queue_service_db;

-- 필요한 확장
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 예약 상태 enum (기존과 동일)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reservation_status') THEN
    CREATE TYPE reservation_status AS ENUM ('waiting','queued','processing','completed','failed','cancelled');
  END IF;
END$$;

-- channels: partner_id는 교차-DB FK를 둘 수 없으므로 FK 제거, 인덱스만 유지
CREATE TABLE IF NOT EXISTS channels (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id  UUID NOT NULL,
  channel_key VARCHAR(100) NOT NULL UNIQUE,
  name        VARCHAR(255) NOT NULL,
  is_active   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_channels_partner_id ON channels(partner_id);

-- recording_reservations: partner_id FK 제거, channel_key → channels(channel_key) FK는 유지
CREATE TABLE IF NOT EXISTS recording_reservations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id       UUID NOT NULL,
  channel_key      VARCHAR(100) NOT NULL,
  start_time       TIMESTAMPTZ NOT NULL,
  end_time         TIMESTAMPTZ NOT NULL,
  job_id           VARCHAR(100),
  status           reservation_status DEFAULT 'waiting',
  overlay_required BOOLEAN DEFAULT false,
  cancel_reason    TEXT,
  created_by       UUID,
  created_by_type  VARCHAR(20),
  updated_by       UUID,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(channel_key, start_time),
  CONSTRAINT no_time_overlap EXCLUDE USING gist (
    channel_key WITH =,
    tstzrange(start_time, end_time) WITH &&
  )
);

-- 내부 FK (동일 DB 내 참조는 유지)
ALTER TABLE recording_reservations
  ADD CONSTRAINT fk_reservations_channel_key
  FOREIGN KEY (channel_key) REFERENCES channels(channel_key) ON DELETE CASCADE;

-- 인덱스 최적화 (기존과 동일)
CREATE INDEX IF NOT EXISTS idx_reservations_partner_id ON recording_reservations(partner_id);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON recording_reservations(status);
CREATE INDEX IF NOT EXISTS idx_reservations_time ON recording_reservations(start_time DESC, end_time DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservations_job_id_unique
  ON recording_reservations(job_id) WHERE job_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reservations_partner_status_time
  ON recording_reservations(partner_id, status, start_time DESC);

-- reservation_logs (기존과 동일)
CREATE TABLE IF NOT EXISTS reservation_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reservation_id UUID NOT NULL,
  status        reservation_status NOT NULL,
  message       TEXT,
  error_code    VARCHAR(50),
  metadata      JSONB
);

CREATE INDEX IF NOT EXISTS idx_logs_reservation_id ON reservation_logs(reservation_id);
CREATE INDEX IF NOT EXISTS idx_logs_status ON reservation_logs(status);

-- updated_at 자동 갱신(기존과 동일)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_timestamp ON recording_reservations;
CREATE TRIGGER trg_update_timestamp
BEFORE UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- 상태 변경 로그(기존과 동일)
CREATE OR REPLACE FUNCTION log_reservation_status_change()
RETURNS TRIGGER AS $$
BEGIN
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

DROP TRIGGER IF EXISTS trg_log_status_change ON recording_reservations;
CREATE TRIGGER trg_log_status_change
AFTER UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION log_reservation_status_change();
