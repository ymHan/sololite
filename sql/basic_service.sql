CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS basic;

-- updated_at 트리거
CREATE OR REPLACE FUNCTION basic.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ENUM
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'job_type') THEN
    CREATE TYPE basic.job_type AS ENUM ('recording','clip','thumbnail','transcode');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'job_status') THEN
    CREATE TYPE basic.job_status AS ENUM ('pending','queued','running','succeeded','failed','canceled');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'overlay_policy') THEN
    CREATE TYPE basic.overlay_policy AS ENUM ('auto','required','none');
  END IF;
END $$;

-- 잡 메인
CREATE TABLE IF NOT EXISTS basic.jobs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- 식별/연계
  partner_id        UUID,
  camera_id         UUID,

  -- 픽셀롯-like 입력 전용 공통 키(멱등성/중복 방지)
  intake_source     TEXT NOT NULL DEFAULT 'PIXELLOT_LIKE',   -- 입력 포맷 식별자
  intake_request_id TEXT,                                    -- 외부/클라이언트 요청 id
  intake_schema_ver TEXT,                                    -- 포맷 버전(예: "v1")
  -- 원문 전체 보존
  intake_payload    JSONB NOT NULL,

  -- 표준화된 핵심 컬럼(운영/스케줄/라우팅)
  type              basic.job_type NOT NULL,
  status            basic.job_status NOT NULL DEFAULT 'pending',
  priority          INT NOT NULL DEFAULT 100,                -- 낮을수록 우선
  retry_count       INT NOT NULL DEFAULT 0,
  max_retries       INT NOT NULL DEFAULT 3,

  tz                TEXT NOT NULL DEFAULT 'Asia/Seoul',
  scheduled_at      TIMESTAMPTZ,                             -- 즉시 실행 시 NULL 가능
  scheduled_date    DATE GENERATED ALWAYS AS (date_trunc('day', scheduled_at)::date) STORED,

  started_at        TIMESTAMPTZ,
  ended_at          TIMESTAMPTZ,

  overlay           basic.overlay_policy NOT NULL DEFAULT 'auto',
  overlay_url       TEXT,                                    -- 오버레이 URL
  overlay_meta      JSONB,                                   -- 오버레이 메타
  source_url        TEXT,                                    -- 카메라/인제스트 URL 힌트
  target_cluster_hint TEXT,                                  -- wowza/fos-worker 힌트
  output_profile    TEXT,                                    -- ex) hls_1080p6m, vod_6profile

  output_primary_url  TEXT,
  output_meta         JSONB,

  created_by        UUID,
  updated_by        UUID,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at        TIMESTAMPTZ,

  CONSTRAINT uq_jobs_intake UNIQUE (intake_source, intake_request_id)
);

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON basic.jobs;
CREATE TRIGGER trg_jobs_updated_at
BEFORE UPDATE ON basic.jobs
FOR EACH ROW EXECUTE FUNCTION basic.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_jobs_partner ON basic.jobs (partner_id);
CREATE INDEX IF NOT EXISTS idx_jobs_channel ON basic.jobs (channel_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON basic.jobs (status);
CREATE INDEX IF NOT EXISTS idx_jobs_sched ON basic.jobs (scheduled_at);
CREATE INDEX IF NOT EXISTS idx_jobs_priority ON basic.jobs (priority, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_jobs_deleted ON basic.jobs (deleted_at);

-- 상태/에러 로그
CREATE TABLE IF NOT EXISTS basic.job_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id       UUID NOT NULL,
  at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  level        TEXT NOT NULL DEFAULT 'info',       -- info|warn|error|debug
  from_service TEXT,                               -- basic|queue|fos-controller|worker|wowza
  code         TEXT,
  message      TEXT,
  context      JSONB,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_job_logs_job_at ON basic.job_logs (job_id, at DESC);
CREATE INDEX IF NOT EXISTS idx_job_logs_level ON basic.job_logs (level);

-- 산출물(멀티)
CREATE TABLE IF NOT EXISTS basic.job_outputs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id     UUID NOT NULL,
  kind       TEXT NOT NULL,          -- hls|vod|clip|thumbnail|sprite 등
  uri        TEXT NOT NULL,
  meta       JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_job_outputs_job ON basic.job_outputs (job_id, kind);
