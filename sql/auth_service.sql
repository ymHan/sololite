-- auth_service_improved.sql
-- Solo Lite - Auth Service 스키마 정의
-- 서비스 공통 권장사항 + 개선 사항 반영 + 상세 주석 추가

-- =====================================================================
-- 스키마 및 확장
-- =====================================================================
CREATE SCHEMA IF NOT EXISTS auth;
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- UUID 생성 함수 제공

-- =====================================================================
-- ENUM 정의
-- =====================================================================
DO $$
BEGIN
  -- 카메라/디바이스 상태
  -- - active: 활성 상태
  -- - inactive: 비활성 상태(중지)
  -- - revoked: 회수/폐기
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'device_status') THEN
    CREATE TYPE auth.device_status AS ENUM ('active', 'inactive', 'revoked');
  END IF;

  -- 자격증명 상태
  -- - active: 사용 중
  -- - rotating: 교체 중(신규 발급 병행)
  -- - revoked: 만료/폐기
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'credential_status') THEN
    CREATE TYPE auth.credential_status AS ENUM ('active', 'rotating', 'revoked');
  END IF;
END$$;

-- =====================================================================
-- updated_at 자동 갱신 트리거 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION auth.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 사용자(users)
-- =====================================================================
CREATE TABLE IF NOT EXISTS auth.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 사용자 PK
  partner_id UUID,                                            -- 소속 파트너 UUID (is_system=false인 경우 필수)
  email CITEXT UNIQUE,                                        -- 이메일(대소문자 구분 없음, Unique)
  phone TEXT,                                                 -- 휴대폰 번호
  password_hash TEXT,                                         -- 비밀번호 해시
  password_algo TEXT,                                         -- 비밀번호 해시 알고리즘(예: bcrypt)
  mfa_secret TEXT,                                            -- MFA 시크릿(OTP 기반)
  last_login_at TIMESTAMPTZ,                                  -- 마지막 로그인 시각
  display_name TEXT,                                          -- 표시 이름
  is_active BOOLEAN NOT NULL DEFAULT TRUE,                    -- 계정 활성 여부
  is_system BOOLEAN NOT NULL DEFAULT FALSE,                   -- 시스템 계정 여부(파트너와 무관)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  -- 시스템 계정이 아닌 경우 partner_id는 반드시 존재해야 함
  CONSTRAINT chk_users_partner_id_not_null_if_partner_user
    CHECK (is_system OR partner_id IS NOT NULL)
);
COMMENT ON TABLE auth.users IS '사용자 계정(파트너 사용자/시스템 계정 포함)';
CREATE TRIGGER trg_auth_users_update
BEFORE UPDATE ON auth.users
FOR EACH ROW EXECUTE FUNCTION auth.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_auth_users_partner ON auth.users(partner_id);
CREATE INDEX IF NOT EXISTS idx_auth_users_active ON auth.users(is_active);
CREATE INDEX IF NOT EXISTS idx_auth_users_deleted ON auth.users(deleted_at);

-- =====================================================================
-- 역할/권한 정의
-- =====================================================================
CREATE TABLE IF NOT EXISTS auth.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 역할 PK
  code TEXT NOT NULL UNIQUE,                                  -- 역할 코드(예: ADMIN)
  name TEXT NOT NULL,                                         -- 역할명
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE auth.roles IS '역할(Role) 정의 테이블';
CREATE TRIGGER trg_auth_roles_update
BEFORE UPDATE ON auth.roles
FOR EACH ROW EXECUTE FUNCTION auth.set_updated_at();

CREATE TABLE IF NOT EXISTS auth.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 권한 PK
  code TEXT NOT NULL UNIQUE,                                  -- 권한 코드(예: camera.view)
  name TEXT NOT NULL,                                         -- 권한명
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE auth.permissions IS '권한(Permission) 정의 테이블';
CREATE TRIGGER trg_auth_permissions_update
BEFORE UPDATE ON auth.permissions
FOR EACH ROW EXECUTE FUNCTION auth.set_updated_at();

CREATE TABLE IF NOT EXISTS auth.role_permissions (
  role_id UUID NOT NULL REFERENCES auth.roles(id) ON DELETE CASCADE,         -- 역할 FK
  permission_id UUID NOT NULL REFERENCES auth.permissions(id) ON DELETE CASCADE, -- 권한 FK
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);
COMMENT ON TABLE auth.role_permissions IS '역할-권한 매핑(다대다 관계)';

CREATE TABLE IF NOT EXISTS auth.user_roles (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,        -- 사용자 FK
  role_id UUID NOT NULL REFERENCES auth.roles(id) ON DELETE CASCADE,        -- 역할 FK
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);
COMMENT ON TABLE auth.user_roles IS '사용자-역할 매핑(다대다 관계)';

-- =====================================================================
-- 카메라 장치(cameras)
-- =====================================================================
CREATE TABLE IF NOT EXISTS auth.cameras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 카메라 PK
  partner_id UUID NOT NULL,                                  -- 소속 파트너 UUID
  camera_key TEXT NOT NULL UNIQUE,                           -- 카메라 고유 키(플랫폼 인증용)
  model TEXT,                                                -- 모델명(참고용, 상세 스펙은 camera 서비스에 저장)
  status auth.device_status NOT NULL DEFAULT 'active',       -- 상태(active/inactive/revoked)
  note TEXT,                                                 -- 비고
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE auth.cameras IS '카메라 장치 인증 관리(파트너 소속/상태/모델)';
CREATE TRIGGER trg_auth_cameras_update
BEFORE UPDATE ON auth.cameras
FOR EACH ROW EXECUTE FUNCTION auth.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_auth_cameras_partner ON auth.cameras(partner_id);
CREATE INDEX IF NOT EXISTS idx_auth_cameras_status ON auth.cameras(status);
CREATE INDEX IF NOT EXISTS idx_auth_cameras_deleted ON auth.cameras(deleted_at);

-- =====================================================================
-- 카메라 자격증명(camera_credentials)
-- =====================================================================
CREATE TABLE IF NOT EXISTS auth.camera_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 자격증명 PK
  camera_id UUID NOT NULL REFERENCES auth.cameras(id) ON DELETE CASCADE, -- 카메라 FK
  username TEXT NOT NULL,                                    -- 카메라 접근 계정
  password_hash TEXT NOT NULL,                               -- 비밀번호 해시
  status auth.credential_status NOT NULL DEFAULT 'active',   -- 상태(active/rotating/revoked)
  active_from TIMESTAMPTZ NOT NULL DEFAULT now(),            -- 유효 시작 시각
  active_until TIMESTAMPTZ,                                  -- 유효 종료 시각
  wowza_synced_at TIMESTAMPTZ,                               -- Wowza 서버와 동기화된 시각
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (camera_id, username)
);
COMMENT ON TABLE auth.camera_credentials IS '카메라 장치 접근 자격증명(회전/만료 지원)';
CREATE TRIGGER trg_auth_camcred_update
BEFORE UPDATE ON auth.camera_credentials
FOR EACH ROW EXECUTE FUNCTION auth.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_auth_camcred_camera ON auth.camera_credentials(camera_id);
CREATE INDEX IF NOT EXISTS idx_auth_camcred_status ON auth.camera_credentials(status);
CREATE INDEX IF NOT EXISTS idx_auth_camcred_deleted ON auth.camera_credentials(deleted_at);

-- =====================================================================
-- API 키(api_keys) - 서비스 간 통신/내부 인증용
-- =====================================================================
CREATE TABLE IF NOT EXISTS auth.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- API Key PK
  owner_type TEXT NOT NULL,                                  -- 소유자 타입(user/system/service)
  owner_id UUID,                                             -- 소유자 ID (nullable)
  key_id TEXT NOT NULL UNIQUE,                               -- 공개 키 ID
  key_secret_hash TEXT NOT NULL,                             -- 비밀 키 해시
  is_active BOOLEAN NOT NULL DEFAULT TRUE,                   -- 활성 여부
  expires_at TIMESTAMPTZ,                                    -- 만료 시각
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ,                                  -- 마지막 사용 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE auth.api_keys IS 'API Key 관리(내부/서버 간 인증)';
CREATE TRIGGER trg_auth_api_keys_update
BEFORE UPDATE ON auth.api_keys
FOR EACH ROW EXECUTE FUNCTION auth.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_auth_api_keys_is_active ON auth.api_keys(is_active);
CREATE INDEX IF NOT EXISTS idx_auth_api_keys_expires ON auth.api_keys(expires_at);
CREATE INDEX IF NOT EXISTS idx_auth_api_keys_last_used ON auth.api_keys(last_used_at);
CREATE INDEX IF NOT EXISTS idx_auth_api_keys_deleted ON auth.api_keys(deleted_at);

-- =====================================================================
-- 리보크된 토큰(revoked_tokens)
-- =====================================================================
CREATE TABLE IF NOT EXISTS auth.revoked_tokens (
  jti TEXT PRIMARY KEY,                                      -- JWT ID(JTI, 토큰 고유 식별자)
  subject_id UUID,                                           -- 사용자/디바이스 UUID
  reason TEXT,                                               -- 리보크 사유
  revoked_at TIMESTAMPTZ NOT NULL DEFAULT now(),             -- 리보크 일시
  expires_at TIMESTAMPTZ,                                    -- 토큰 만료 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE auth.revoked_tokens IS '리보크된 JWT 토큰 목록(JTI 기준)';
CREATE TRIGGER trg_auth_revoked_tokens_update
BEFORE UPDATE ON auth.revoked_tokens
FOR EACH ROW EXECUTE FUNCTION auth.set_updated_at();

-- =====================================================================
-- 감사 로그(audit_logs)
-- =====================================================================
CREATE TABLE IF NOT EXISTS auth.audit_logs (
  id BIGSERIAL PRIMARY KEY,                                  -- 감사 로그 PK
  actor_type TEXT NOT NULL,                                  -- 행위 주체 타입(user/system/service)
  actor_id TEXT,                                             -- 행위 주체 ID
  action TEXT NOT NULL,                                      -- 수행 동작 코드(예: login.success)
  target_type TEXT,                                          -- 대상 타입(user/camera/api_key 등)
  target_id TEXT,                                            -- 대상 ID
  meta JSONB,                                                -- 추가 메타정보(JSON)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE auth.audit_logs IS '인증/인가 서비스 내 감사 로그(행위 추적)';
CREATE TRIGGER trg_auth_audit_logs_update
BEFORE UPDATE ON auth.audit_logs
FOR EACH ROW EXECUTE FUNCTION auth.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_auth_audit_created ON auth.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_audit_deleted ON auth.audit_logs(deleted_at);
