-- =====================================================================
-- auth_service.sql  (MSA 분리형)
-- =====================================================================
CREATE SCHEMA IF NOT EXISTS auth;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'device_status') THEN
    CREATE TYPE auth.device_status AS ENUM ('active', 'inactive', 'revoked');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'credential_status') THEN
    CREATE TYPE auth.credential_status AS ENUM ('active', 'rotating', 'revoked');
  END IF;
END$$;

-- 사용자 (운영/파트너 소속 사용자)
CREATE TABLE IF NOT EXISTS auth.users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id      UUID,                 -- FK 없음 (MSA 분리)
  email           CITEXT UNIQUE,
  phone           TEXT,
  password_hash   TEXT,
  display_name    TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_system       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- 파트너 무결성은 애플리케이션 레벨에서 검증 (gRPC/REST to partner-service)
  CONSTRAINT chk_users_partner_id_not_null_if_partner_user
    CHECK (is_system OR partner_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_users_partner ON auth.users(partner_id);
CREATE INDEX IF NOT EXISTS idx_users_active ON auth.users(is_active);

-- 역할/권한
CREATE TABLE IF NOT EXISTS auth.roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,  -- 'ADMIN','PARTNER_ADMIN','FOS_CTRL','CMS_EDITOR','DEVICE'
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS auth.permissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,  -- 'camera:register','camera:rotate', ...
  name        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth.role_permissions (
  role_id       UUID NOT NULL REFERENCES auth.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES auth.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS auth.user_roles (
  user_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id   UUID NOT NULL REFERENCES auth.roles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);

-- 카메라(디바이스) : partner_id는 UUID 참조만
CREATE TABLE IF NOT EXISTS auth.cameras (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id      UUID NOT NULL,        -- FK 없음 (MSA 분리)
  camera_key      TEXT NOT NULL UNIQUE, -- 예: CH-000123
  model           TEXT,
  status          auth.device_status NOT NULL DEFAULT 'active',
  note            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cameras_partner ON auth.cameras(partner_id);
CREATE INDEX IF NOT EXISTS idx_cameras_status ON auth.cameras(status);

-- 카메라 자격증명 (Wowza Source Auth 동기화 대상)
CREATE TABLE IF NOT EXISTS auth.camera_credentials (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  camera_id         UUID NOT NULL REFERENCES auth.cameras(id) ON DELETE CASCADE,
  username          TEXT NOT NULL,
  password_hash     TEXT NOT NULL,
  status            auth.credential_status NOT NULL DEFAULT 'active',
  active_from       TIMESTAMPTZ NOT NULL DEFAULT now(),
  active_until      TIMESTAMPTZ,
  wowza_synced_at   TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (camera_id, username)
);
CREATE INDEX IF NOT EXISTS idx_camcred_camera ON auth.camera_credentials(camera_id);
CREATE INDEX IF NOT EXISTS idx_camcred_status ON auth.camera_credentials(status);

-- 내부/서버 간 API 키
CREATE TABLE IF NOT EXISTS auth.api_keys (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type      TEXT NOT NULL,           -- 'service' | 'partner' | 'user'
  owner_id        UUID,
  key_id          TEXT NOT NULL UNIQUE,
  key_secret_hash TEXT NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at    TIMESTAMPTZ
);

-- 리보크된 JWT (필요 시)
CREATE TABLE IF NOT EXISTS auth.revoked_tokens (
  jti           TEXT PRIMARY KEY,
  subject_id    UUID,
  reason        TEXT,
  revoked_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ
);

-- 감사 로그
CREATE TABLE IF NOT EXISTS auth.audit_logs (
  id            BIGSERIAL PRIMARY KEY,
  actor_type    TEXT NOT NULL,            -- 'user'|'service'|'device'
  actor_id      TEXT,
  action        TEXT NOT NULL,            -- 'camera.create','camera.rotate', ...
  target_type   TEXT,
  target_id     TEXT,
  meta          JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON auth.audit_logs(created_at DESC);
