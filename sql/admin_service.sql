-- admin_service.sql
-- DB: admin_service  (예: CREATE DATABASE admin_service;)
-- 확장
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid()

-- ================================
--  ENUM/기초
-- ================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admin_status') THEN
    CREATE TYPE admin_status AS ENUM ('active','locked','suspended');
  END IF;
END$$;

-- updated_at 자동 갱신 함수 (공용)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ================================
--  관리자 계정
-- ================================
CREATE TABLE IF NOT EXISTS admins (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email                CITEXT NOT NULL UNIQUE,   -- 이메일 고유
  display_name         VARCHAR(100) NOT NULL,
  status               admin_status NOT NULL DEFAULT 'active',
  password_hash        TEXT NOT NULL,            -- 예: argon2/bcrypt 해시
  password_algo        VARCHAR(32) NOT NULL,     -- 예: argon2id, bcrypt
  password_updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at        TIMESTAMPTZ,
  mfa_secret           TEXT,                     -- TOTP 등 (옵션)
  is_super_admin       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_admins_updated
BEFORE UPDATE ON admins
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_admins_status ON admins(status);
CREATE INDEX IF NOT EXISTS idx_admins_last_login ON admins(last_login_at DESC);

-- ================================
--  역할/권한
-- ================================
CREATE TABLE IF NOT EXISTS roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        VARCHAR(64) NOT NULL UNIQUE,   -- 예: ADMIN, AUDITOR
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_roles_updated
BEFORE UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS permissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        VARCHAR(128) NOT NULL UNIQUE,  -- 예: admin.read, admin.write
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_permissions_updated
BEFORE UPDATE ON permissions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 역할-권한 매핑 (N:M)
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id)
);

-- 관리자-역할 매핑 (N:M)
CREATE TABLE IF NOT EXISTS admin_roles (
  admin_id   UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  role_id    UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (admin_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_admin_roles_admin ON admin_roles(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_roles_role  ON admin_roles(role_id);

-- ================================
--  API 키 (옵션: 운영툴 자동화/외부 관리도구)
-- ================================
CREATE TABLE IF NOT EXISTS admin_api_keys (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id     UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  name         VARCHAR(100) NOT NULL,
  api_key_hash TEXT NOT NULL,                -- 해시로만 보관
  expires_at   TIMESTAMPTZ,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_admin_api_keys_updated
BEFORE UPDATE ON admin_api_keys
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_admin_api_keys_admin ON admin_api_keys(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_active ON admin_api_keys(is_active);

-- ================================
--  세션/로그인 시도 (옵션)
-- ================================
CREATE TABLE IF NOT EXISTS admin_sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id      UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_agent    TEXT,
  ip_address    INET
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin ON admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_last_seen ON admin_sessions(last_seen_at DESC);

CREATE TABLE IF NOT EXISTS admin_login_attempts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id     UUID,                  -- 익명 실패일 수 있으니 NULL 허용
  email        CITEXT,
  success      BOOLEAN NOT NULL,
  ip_address   INET,
  user_agent   TEXT,
  error_code   VARCHAR(64),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_admin ON admin_login_attempts(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_email ON admin_login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_created ON admin_login_attempts(created_at DESC);

-- ================================
--  감사로그 (운영/보안 감사)
-- ================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_admin_id UUID,                                -- 관리자 주체(없으면 NULL)
  action        VARCHAR(128) NOT NULL,                -- 예: 'admin.update', 'role.assign'
  resource_type VARCHAR(64) NOT NULL,                 -- 예: 'admin','role','permission'
  resource_id   UUID,                                 -- 대상 리소스 ID
  description   TEXT,
  metadata      JSONB
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
