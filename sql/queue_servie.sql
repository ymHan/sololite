-- ================================
--  ENUM 정의
-- ================================
CREATE TYPE reservation_status AS ENUM (
    'waiting', 'queued', 'processing', 'completed', 'failed', 'cancelled'
);

-- ================================
--  partners
-- ================================
CREATE TABLE partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    api_key CHAR(64) NOT NULL UNIQUE, -- 고정 길이 + 인덱스 효율
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ================================
--  channels
-- ================================
CREATE TABLE channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
    channel_key VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ================================
--  recording_reservations
-- ================================
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE recording_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
    channel_key VARCHAR(100) NOT NULL REFERENCES channels(channel_key) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    job_id VARCHAR(100),
    status reservation_status DEFAULT 'waiting',
    overlay_required BOOLEAN DEFAULT false,
    cancel_reason TEXT,
    created_by UUID,
    created_by_type VARCHAR(20), -- system, api, admin 등
    updated_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(channel_key, start_time),
    CONSTRAINT no_time_overlap EXCLUDE USING gist (
        channel_key WITH =,
        tstzrange(start_time, end_time) WITH &&
    )
);

-- 인덱스 최적화
CREATE INDEX idx_reservations_partner_id ON recording_reservations(partner_id);
CREATE INDEX idx_reservations_status ON recording_reservations(status);
CREATE INDEX idx_reservations_time ON recording_reservations(start_time DESC, end_time DESC);
CREATE UNIQUE INDEX idx_reservations_job_id_unique ON recording_reservations(job_id) WHERE job_id IS NOT NULL;
CREATE INDEX idx_reservations_partner_status_time
    ON recording_reservations(partner_id, status, start_time DESC);

-- ================================
--  reservation_logs (파티셔닝 가능)
-- ================================
CREATE TABLE reservation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reservation_id UUID NOT NULL REFERENCES recording_reservations(id) ON DELETE CASCADE,
    status reservation_status NOT NULL,
    message TEXT,
    error_code VARCHAR(50),
    metadata JSONB
);

-- 예시 파티션
-- CREATE TABLE reservation_logs_2025_08 PARTITION OF reservation_logs
--     FOR VALUES FROM ('2025-08-01') TO ('2025-09-01');

CREATE INDEX idx_logs_reservation_id ON reservation_logs(reservation_id);
CREATE INDEX idx_logs_status ON reservation_logs(status);

-- ================================
--  트리거: updated_at 자동 갱신
-- ================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_timestamp
BEFORE UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ================================
--  트리거: 상태 변경 시 로그 기록 (변경 사유 포함)
-- ================================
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

CREATE TRIGGER trg_log_status_change
AFTER UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION log_reservation_status_change();
