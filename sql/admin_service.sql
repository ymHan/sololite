-- admin_service_improved.sql
-- Solo Lite - Admin Service (관리자 계정/권한/세션 관리)
-- 개선 사항: 서비스 공통 권장사항(soft delete, updated_at 자동 갱신 등) 적용 + 상세 주석 추가

-- =====================================================================
-- 확장 및 스키마 생성
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto; -- UUID 생성 함수 제공
CREATE SCHEMA IF NOT EXISTS admin;

-- =====================================================================
-- ENUM 정의
-- =====================================================================
DO $$
BEGIN
  -- 관리자 계정 상태
  -- - active: 정상 사용 가능
  -- - locked: 잠금(비밀번호 오류, 보안 정책 등)
  -- - suspended: 일시 정지(관리자 조치 등)
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admin_status') THEN
    CREATE TYPE admin.admin_status AS ENUM ('active','locked','suspended');
  END IF;
END$$;

-- =====================================================================
-- updated_at 자동 갱신 트리거 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION admin.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 관리자(admins)
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin.admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 관리자 PK
  email CITEXT NOT NULL UNIQUE,                              -- 로그인용 이메일 (대소문자 구분 없음, Unique)
  display_name VARCHAR(100) NOT NULL,                        -- 관리자 이름
  status admin.admin_status NOT NULL DEFAULT 'active',       -- 상태(active/locked/suspended)
  password_hash TEXT NOT NULL,                               -- 비밀번호 해시
  password_algo VARCHAR(32) NOT NULL,                        -- 해시 알고리즘 (예: bcrypt)
  password_updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 비밀번호 마지막 갱신 시각
  last_login_at TIMESTAMPTZ,                                 -- 마지막 로그인 시각
  mfa_secret TEXT,                                           -- MFA 시크릿 (OTP 기반)
  is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,             -- 슈퍼 관리자 여부
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 생성 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 수정 시각
  deleted_at TIMESTAMPTZ                                     -- soft delete 시각
);
COMMENT ON TABLE admin.admins IS '관리자 계정(슈퍼관리자 포함, soft delete 지원)';
CREATE TRIGGER trg_admins_updated
BEFORE UPDATE ON admin.admins
FOR EACH ROW EXECUTE FUNCTION admin.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_admins_status ON admin.admins(status);
CREATE INDEX IF NOT EXISTS idx_admins_last_login ON admin.admins(last_login_at DESC);
CREATE INDEX IF NOT EXISTS idx_admins_deleted ON admin.admins(deleted_at);

-- =====================================================================
-- 역할/권한 정의
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 역할 PK
  code VARCHAR(64) NOT NULL UNIQUE,                          -- 역할 코드 (예: ADMIN)
  name VARCHAR(100) NOT NULL,                                -- 역할명
  description TEXT,                                          -- 설명
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE admin.roles IS '관리자 역할(Role) 정의';
CREATE TRIGGER trg_roles_updated
BEFORE UPDATE ON admin.roles
FOR EACH ROW EXECUTE FUNCTION admin.set_updated_at();

CREATE TABLE IF NOT EXISTS admin.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 권한 PK
  code VARCHAR(128) NOT NULL UNIQUE,                         -- 권한 코드 (예: user.manage)
  name VARCHAR(100) NOT NULL,                                -- 권한명
  description TEXT,                                          -- 설명
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE admin.permissions IS '권한(Permission) 정의';
CREATE TRIGGER trg_permissions_updated
BEFORE UPDATE ON admin.permissions
FOR EACH ROW EXECUTE FUNCTION admin.set_updated_at();

-- 역할-권한 매핑 (다대다 관계)
CREATE TABLE IF NOT EXISTS admin.role_permissions (
  role_id UUID NOT NULL REFERENCES admin.roles(id) ON DELETE CASCADE,       -- 역할 FK
  permission_id UUID NOT NULL REFERENCES admin.permissions(id) ON DELETE CASCADE, -- 권한 FK
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id)
);
COMMENT ON TABLE admin.role_permissions IS '역할-권한 매핑 테이블';

-- 관리자-역할 매핑 (다대다 관계)
CREATE TABLE IF NOT EXISTS admin.admin_roles (
  admin_id UUID NOT NULL REFERENCES admin.admins(id) ON DELETE CASCADE,     -- 관리자 FK
  role_id UUID NOT NULL REFERENCES admin.roles(id) ON DELETE CASCADE,       -- 역할 FK
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (admin_id, role_id)
);
COMMENT ON TABLE admin.admin_roles IS '관리자-역할 매핑 테이블';
CREATE INDEX IF NOT EXISTS idx_admin_roles_admin ON admin.admin_roles(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_roles_role  ON admin.admin_roles(role_id);

-- =====================================================================
-- 관리자 API 키
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin.admin_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- API Key PK
  admin_id UUID NOT NULL REFERENCES admin.admins(id) ON DELETE CASCADE, -- 소속 관리자
  name VARCHAR(100) NOT NULL,                                -- 키 이름(식별 목적)
  api_key_hash TEXT NOT NULL,                                -- API Key 해시
  expires_at TIMESTAMPTZ,                                    -- 만료 시각
  is_active BOOLEAN NOT NULL DEFAULT TRUE,                   -- 활성 여부
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE admin.admin_api_keys IS '관리자 API Key 관리(soft delete 지원)';
CREATE TRIGGER trg_admin_api_keys_updated
BEFORE UPDATE ON admin.admin_api_keys
FOR EACH ROW EXECUTE FUNCTION admin.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_admin ON admin.admin_api_keys(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_active ON admin.admin_api_keys(is_active);
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_deleted ON admin.admin_api_keys(deleted_at);

-- =====================================================================
-- 관리자 세션(admin_sessions)
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin.admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 세션 PK
  admin_id UUID NOT NULL REFERENCES admin.admins(id) ON DELETE CASCADE, -- 관리자 FK
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 세션 생성 시각
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 마지막 활동 시각
  user_agent TEXT,                                           -- 접속 User Agent
  ip_address INET,                                           -- 접속 IP
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE admin.admin_sessions IS '관리자 세션 정보(활동 추적, soft delete 지원)';
CREATE TRIGGER trg_admin_sessions_update
BEFORE UPDATE ON admin.admin_sessions
FOR EACH ROW EXECUTE FUNCTION admin.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin ON admin.admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_last_seen ON admin.admin_sessions(last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_deleted ON admin.admin_sessions(deleted_at);

-- =====================================================================
-- 관리자 로그인 시도 기록(admin_login_attempts)
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin.admin_login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 로그인 시도 PK
  admin_id UUID,                                             -- 성공 시: 관리자 FK
  email CITEXT,                                              -- 로그인 시도 이메일
  success BOOLEAN NOT NULL,                                  -- 성공 여부
  ip_address INET,                                           -- 접속 IP
  user_agent TEXT,                                           -- User Agent
  error_code VARCHAR(64),                                    -- 실패 시 오류 코드
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 시도 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE admin.admin_login_attempts IS '관리자 로그인 시도 기록(성공/실패/오류)';
CREATE TRIGGER trg_admin_login_attempts_update
BEFORE UPDATE ON admin.admin_login_attempts
FOR EACH ROW EXECUTE FUNCTION admin.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_admin ON admin.admin_login_attempts(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_email ON admin.admin_login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_created ON admin.admin_login_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_deleted ON admin.admin_login_attempts(deleted_at);

-- =====================================================================
-- 감사 로그(audit_logs)
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 감사 로그 PK
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 발생 시각
  actor_admin_id UUID,                                       -- 행위자 관리자 FK
  action VARCHAR(128) NOT NULL,                              -- 수행된 액션 코드 (예: admin.update_role)
  resource_type VARCHAR(64) NOT NULL,                        -- 리소스 타입 (예: role, permission)
  resource_id UUID,                                          -- 리소스 ID
  description TEXT,                                          -- 설명/사유
  old_value JSONB,                                           -- 변경 전 값(JSON)
  new_value JSONB,                                           -- 변경 후 값(JSON)
  metadata JSONB                                             -- 기타 메타데이터
);
COMMENT ON TABLE admin.audit_logs IS '관리자 행위 감사 로그(변경 전/후 값 포함)';
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON admin.audit_logs(actor_admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON admin.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON admin.audit_logs(created_at DESC);
