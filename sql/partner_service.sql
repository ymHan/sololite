-- partner_service.sql
-- DB: partner_service_db (파트너 전용)
-- 필요시:  CREATE DATABASE partner_service_db;

-- gen_random_uuid() 사용 시
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- partners
CREATE TABLE partners (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(255) NOT NULL,
  api_key    CHAR(64) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- updated_at 자동 갱신
CREATE OR REPLACE FUNCTION set_partners_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_partners_update_timestamp
BEFORE UPDATE ON partners
FOR EACH ROW
EXECUTE FUNCTION set_partners_updated_at();

--조회 최적화
CREATE INDEX IF NOT EXISTS idx_partners_name ON partners(name);
