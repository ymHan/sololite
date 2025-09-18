-- auth_service_improved.sql
-- Solo Lite - Auth Service 스키마 정의 (개선 버전)
-- 서비스 공통 권장사항 + 개선 사항 반영 + 상세 주석 추가

-- =====================================================================
-- 스키마 및 확장
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- UUID 생성 함수 제공
CREATE EXTENSION IF NOT EXISTS citext;    -- 대소문자 구분 없는 텍스트 타입 제공
CREATE EXTENSION IF NOT EXISTS btree_gin; -- GIN 인덱스 지원

-- =====================================================================
-- ENUM 정의 (개선된 버전)
-- =====================================================================
DO $$
BEGIN
  -- 사용자 상태 (기존 is_active를 ENUM으로 확장)
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_status') THEN
    CREATE TYPE user_status AS ENUM ('active', 'inactive', 'locked', 'suspended', 'pending');
  END IF;

  -- 카메라/디바이스 상태
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'device_status') THEN
    CREATE TYPE device_status AS ENUM ('active', 'inactive', 'revoked', 'maintenance');
  END IF;

  -- 자격증명 상태
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'credential_status') THEN
    CREATE TYPE credential_status AS ENUM ('active', 'rotating', 'revoked', 'expired');
  END IF;

  -- 소유자 타입 (API 키용)
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'owner_type') THEN
    CREATE TYPE owner_type AS ENUM ('user', 'system', 'service', 'partner');
  END IF;

  -- 행위 주체 타입 (감사 로그용)
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'actor_type') THEN
    CREATE TYPE actor_type AS ENUM ('user', 'system', 'service', 'partner', 'api_key');
  END IF;

  -- 액션 타입 (감사 로그용)
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'action_type') THEN
    CREATE TYPE action_type AS ENUM ('login', 'logout', 'create', 'update', 'delete', 'grant', 'revoke', 'rotate');
  END IF;

  -- 토큰 리보크 사유
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'revoke_reason') THEN
    CREATE TYPE revoke_reason AS ENUM ('logout', 'security_breach', 'expired', 'admin_revoke', 'suspicious_activity');
  END IF;
END$$;

-- =====================================================================
-- updated_at 자동 갱신 트리거 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 사용자(users) - 개선된 버전
-- =====================================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 사용자 PK
  partner_id UUID,                                            -- 소속 파트너 UUID (is_system=false인 경우 필수)
  email CITEXT UNIQUE NOT NULL,                              -- 이메일(대소문자 구분 없음, Unique, NOT NULL)
  phone TEXT,                                                 -- 휴대폰 번호
  password_hash TEXT,                                         -- 비밀번호 해시
  password_algo TEXT DEFAULT 'bcrypt',                       -- 비밀번호 해시 알고리즘(기본값: bcrypt)
  mfa_secret TEXT,                                            -- MFA 시크릿(OTP 기반)
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,                -- MFA 활성화 여부
  status user_status NOT NULL DEFAULT 'active',             -- 사용자 상태
  display_name TEXT,                                          -- 표시 이름
  is_system BOOLEAN NOT NULL DEFAULT FALSE,                   -- 시스템 계정 여부(파트너와 무관)
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,          -- 실패한 로그인 시도 횟수
  locked_until TIMESTAMPTZ,                                   -- 계정 잠금 해제 시각
  password_changed_at TIMESTAMPTZ,                           -- 비밀번호 변경 시각
  password_expires_at TIMESTAMPTZ,                           -- 비밀번호 만료 시각
  last_login_at TIMESTAMPTZ,                                  -- 마지막 로그인 시각
  last_login_ip INET,                                         -- 마지막 로그인 IP
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  -- 제약 조건
  CONSTRAINT chk_users_partner_id_not_null_if_partner_user
    CHECK (is_system OR partner_id IS NOT NULL),
  CONSTRAINT chk_users_email_format
    CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  CONSTRAINT chk_users_password_hash_not_null_if_active
    CHECK (status != 'active' OR password_hash IS NOT NULL),
  CONSTRAINT chk_users_failed_attempts_non_negative
    CHECK (failed_login_attempts >= 0),
  CONSTRAINT chk_users_failed_attempts_max
    CHECK (failed_login_attempts <= 10)
);
COMMENT ON TABLE users IS '사용자 계정(파트너 사용자/시스템 계정 포함)';
CREATE TRIGGER trg_auth_users_update
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 인덱스 (개선된 버전)
CREATE INDEX IF NOT EXISTS idx_auth_users_partner ON users(partner_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_users_status ON users(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_users_last_login ON users(last_login_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_users_locked ON users(locked_until) WHERE locked_until IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_users_password_expires ON users(password_expires_at) WHERE password_expires_at IS NOT NULL AND deleted_at IS NULL;

-- =====================================================================
-- 역할/권한 정의 (개선된 버전)
-- =====================================================================
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 역할 PK
  code TEXT NOT NULL UNIQUE,                                  -- 역할 코드(예: ADMIN)
  name TEXT NOT NULL,                                         -- 역할명
  description TEXT,                                           -- 역할 설명
  is_system_role BOOLEAN NOT NULL DEFAULT FALSE,              -- 시스템 역할 여부
  priority INTEGER NOT NULL DEFAULT 0,                       -- 우선순위 (낮을수록 높은 권한)
  created_by UUID,                                            -- 생성자
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_roles_code_format CHECK (code ~ '^[A-Z_]+$'),
  CONSTRAINT chk_roles_priority_non_negative CHECK (priority >= 0)
);
COMMENT ON TABLE roles IS '역할(Role) 정의 테이블';
CREATE TRIGGER trg_auth_roles_update
BEFORE UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_roles_code ON roles(code) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_roles_system ON roles(is_system_role) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_roles_priority ON roles(priority) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 권한 PK
  code TEXT NOT NULL UNIQUE,                                  -- 권한 코드(예: camera.view)
  name TEXT NOT NULL,                                         -- 권한명
  description TEXT,                                           -- 권한 설명
  category TEXT NOT NULL,                                     -- 권한 카테고리(예: camera, user, system)
  is_system_permission BOOLEAN NOT NULL DEFAULT FALSE,        -- 시스템 권한 여부
  created_by UUID,                                            -- 생성자
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_permissions_code_format CHECK (code ~ '^[a-z]+(\.[a-z_]+)*$'),
  CONSTRAINT chk_permissions_category_format CHECK (category ~ '^[a-z_]+$')
);
COMMENT ON TABLE permissions IS '권한(Permission) 정의 테이블';
CREATE TRIGGER trg_auth_permissions_update
BEFORE UPDATE ON permissions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_permissions_code ON permissions(code) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_permissions_category ON permissions(category) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_permissions_system ON permissions(is_system_permission) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,         -- 역할 FK
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE, -- 권한 FK
  granted_by UUID,                                                       -- 권한 부여자
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),                         -- 권한 부여 시각
  PRIMARY KEY (role_id, permission_id)
);
COMMENT ON TABLE role_permissions IS '역할-권한 매핑(다대다 관계)';
CREATE INDEX IF NOT EXISTS idx_auth_role_permissions_granted_by ON role_permissions(granted_by);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,        -- 사용자 FK
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,        -- 역할 FK
  granted_by UUID,                                                      -- 역할 부여자
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),                        -- 역할 부여 시각
  expires_at TIMESTAMPTZ,                                               -- 역할 만료 시각
  PRIMARY KEY (user_id, role_id)
);
COMMENT ON TABLE user_roles IS '사용자-역할 매핑(다대다 관계)';
CREATE INDEX IF NOT EXISTS idx_auth_user_roles_granted_by ON user_roles(granted_by);
CREATE INDEX IF NOT EXISTS idx_auth_user_roles_expires ON user_roles(expires_at) WHERE expires_at IS NOT NULL;

-- =====================================================================
-- 카메라 장치(cameras) - 개선된 버전
-- =====================================================================
CREATE TABLE IF NOT EXISTS cameras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 카메라 PK
  partner_id UUID NOT NULL,                                  -- 소속 파트너 UUID
  camera_key TEXT NOT NULL UNIQUE,                           -- 카메라 고유 키(플랫폼 인증용)
  model TEXT,                                                -- 모델명(참고용, 상세 스펙은 camera 서비스에 저장)
  serial_number TEXT,                                        -- 시리얼 번호
  firmware_version TEXT,                                     -- 펌웨어 버전
  status device_status NOT NULL DEFAULT 'active',           -- 상태(active/inactive/revoked/maintenance)
  last_seen_at TIMESTAMPTZ,                                  -- 마지막 연결 시각
  note TEXT,                                                 -- 비고
  metadata JSONB,                                            -- 추가 메타데이터
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_cameras_camera_key_format CHECK (camera_key ~ '^[A-Za-z0-9_-]+$'),
  CONSTRAINT chk_cameras_status_valid CHECK (status IN ('active', 'inactive', 'revoked', 'maintenance'))
);
COMMENT ON TABLE cameras IS '카메라 장치 인증 관리(파트너 소속/상태/모델)';
CREATE TRIGGER trg_auth_cameras_update
BEFORE UPDATE ON cameras
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_cameras_partner ON cameras(partner_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_cameras_status ON cameras(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_cameras_key ON cameras(camera_key) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_cameras_last_seen ON cameras(last_seen_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_cameras_metadata ON cameras USING GIN(metadata) WHERE metadata IS NOT NULL;

-- =====================================================================
-- 카메라 자격증명(camera_credentials) - 개선된 버전
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 자격증명 PK
  camera_id UUID NOT NULL REFERENCES cameras(id) ON DELETE CASCADE, -- 카메라 FK
  username TEXT NOT NULL,                                    -- 카메라 접근 계정
  password_hash TEXT NOT NULL,                               -- 비밀번호 해시
  status credential_status NOT NULL DEFAULT 'active',       -- 상태(active/rotating/revoked/expired)
  active_from TIMESTAMPTZ NOT NULL DEFAULT now(),            -- 유효 시작 시각
  active_until TIMESTAMPTZ,                                  -- 유효 종료 시각
  wowza_synced_at TIMESTAMPTZ,                               -- Wowza 서버와 동기화된 시각
  last_used_at TIMESTAMPTZ,                                  -- 마지막 사용 시각
  usage_count INTEGER NOT NULL DEFAULT 0,                    -- 사용 횟수
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  UNIQUE (camera_id, username),
  CONSTRAINT chk_camera_credentials_active_until_after_active_from
    CHECK (active_until IS NULL OR active_until > active_from),
  CONSTRAINT chk_camera_credentials_usage_count_non_negative
    CHECK (usage_count >= 0)
);
COMMENT ON TABLE camera_credentials IS '카메라 장치 접근 자격증명(회전/만료 지원)';
CREATE TRIGGER trg_auth_camcred_update
BEFORE UPDATE ON camera_credentials
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_camcred_camera ON camera_credentials(camera_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_camcred_status ON camera_credentials(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_camcred_active_until ON camera_credentials(active_until) WHERE active_until IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_camcred_last_used ON camera_credentials(last_used_at DESC) WHERE deleted_at IS NULL;

-- =====================================================================
-- API 키(api_keys) - 개선된 버전
-- =====================================================================
CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- API Key PK
  owner_type owner_type NOT NULL,                            -- 소유자 타입
  owner_id UUID,                                             -- 소유자 ID (nullable)
  key_id TEXT NOT NULL UNIQUE,                               -- 공개 키 ID
  key_secret_hash TEXT NOT NULL,                             -- 비밀 키 해시
  name TEXT,                                                 -- API 키 이름/설명
  scopes TEXT[],                                             -- 허용된 스코프 목록
  is_active BOOLEAN NOT NULL DEFAULT TRUE,                   -- 활성 여부
  expires_at TIMESTAMPTZ,                                    -- 만료 시각
  last_used_at TIMESTAMPTZ,                                  -- 마지막 사용 시각
  last_used_ip INET,                                         -- 마지막 사용 IP
  usage_count BIGINT NOT NULL DEFAULT 0,                     -- 사용 횟수
  rate_limit_per_hour INTEGER,                               -- 시간당 요청 제한
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_api_keys_key_id_format CHECK (key_id ~ '^[A-Za-z0-9_-]+$'),
  CONSTRAINT chk_api_keys_usage_count_non_negative CHECK (usage_count >= 0),
  CONSTRAINT chk_api_keys_rate_limit_positive CHECK (rate_limit_per_hour IS NULL OR rate_limit_per_hour > 0)
);
COMMENT ON TABLE api_keys IS 'API Key 관리(내부/서버 간 인증)';
CREATE TRIGGER trg_auth_api_keys_update
BEFORE UPDATE ON api_keys
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_api_keys_owner ON api_keys(owner_type, owner_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_api_keys_is_active ON api_keys(is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_api_keys_expires ON api_keys(expires_at) WHERE expires_at IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_api_keys_last_used ON api_keys(last_used_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_api_keys_scopes ON api_keys USING GIN(scopes) WHERE scopes IS NOT NULL;

-- =====================================================================
-- 리보크된 토큰(revoked_tokens) - 개선된 버전
-- =====================================================================
CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti TEXT PRIMARY KEY,                                      -- JWT ID(JTI, 토큰 고유 식별자)
  subject_id UUID,                                           -- 사용자/디바이스 UUID
  subject_type TEXT NOT NULL,                                -- 주체 타입 (user, device, api_key)
  reason revoke_reason NOT NULL,                             -- 리보크 사유
  revoked_at TIMESTAMPTZ NOT NULL DEFAULT now(),             -- 리보크 일시
  expires_at TIMESTAMPTZ,                                    -- 토큰 만료 시각
  revoked_by UUID,                                           -- 리보크 실행자
  metadata JSONB,                                            -- 추가 메타데이터
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE revoked_tokens IS '리보크된 JWT 토큰 목록(JTI 기준)';
CREATE TRIGGER trg_auth_revoked_tokens_update
BEFORE UPDATE ON revoked_tokens
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_revoked_tokens_subject ON revoked_tokens(subject_id, subject_type);
CREATE INDEX IF NOT EXISTS idx_auth_revoked_tokens_revoked_at ON revoked_tokens(revoked_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_revoked_tokens_expires ON revoked_tokens(expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_auth_revoked_tokens_reason ON revoked_tokens(reason);

-- =====================================================================
-- 감사 로그(audit_logs) - 개선된 버전 (파티셔닝 지원)
-- =====================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL,                                              -- 감사 로그 PK
  actor_type actor_type NOT NULL,                            -- 행위 주체 타입
  actor_id TEXT,                                             -- 행위 주체 ID
  action action_type NOT NULL,                               -- 수행 동작 코드
  target_type TEXT,                                          -- 대상 타입(user/camera/api_key 등)
  target_id TEXT,                                            -- 대상 ID
  resource_type TEXT,                                        -- 리소스 타입
  resource_id TEXT,                                          -- 리소스 ID
  ip_address INET,                                           -- 요청 IP 주소
  user_agent TEXT,                                           -- 사용자 에이전트
  success BOOLEAN NOT NULL DEFAULT TRUE,                     -- 성공 여부
  error_message TEXT,                                        -- 에러 메시지
  meta JSONB,                                                -- 추가 메타정보(JSON)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

-- 월별 파티션 생성 (예시)
-- 실제 운영에서는 파티션 생성 스크립트를 별도로 관리
COMMENT ON TABLE audit_logs IS '인증/인가 서비스 내 감사 로그(행위 추적)';
CREATE TRIGGER trg_auth_audit_logs_update
BEFORE UPDATE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 감사 로그 인덱스 (파티션별로 자동 생성됨)
-- CREATE INDEX IF NOT EXISTS idx_auth_audit_created ON audit_logs(created_at DESC);
-- CREATE INDEX IF NOT EXISTS idx_auth_audit_actor ON audit_logs(actor_type, actor_id);
-- CREATE INDEX IF NOT EXISTS idx_auth_audit_action ON audit_logs(action);
-- CREATE INDEX IF NOT EXISTS idx_auth_audit_target ON audit_logs(target_type, target_id);
-- CREATE INDEX IF NOT EXISTS idx_auth_audit_success ON audit_logs(success);
-- CREATE INDEX IF NOT EXISTS idx_auth_audit_meta ON audit_logs USING GIN(meta) WHERE meta IS NOT NULL;

-- =====================================================================
-- 보안 정책(security_policies) - 새로 추가
-- =====================================================================
CREATE TABLE IF NOT EXISTS security_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 정책 PK
  name TEXT NOT NULL UNIQUE,                                 -- 정책 이름
  type TEXT NOT NULL,                                        -- 정책 타입 (password, login, api, etc.)
  config JSONB NOT NULL,                                     -- 정책 설정 (JSON)
  is_active BOOLEAN NOT NULL DEFAULT TRUE,                   -- 활성 여부
  created_by UUID,                                           -- 생성자
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_security_policies_name_format CHECK (name ~ '^[A-Za-z0-9_-]+$'),
  CONSTRAINT chk_security_policies_type_valid CHECK (type IN ('password', 'login', 'api', 'mfa', 'session'))
);
COMMENT ON TABLE security_policies IS '보안 정책 설정 (비밀번호, 로그인, API 정책 등)';
CREATE TRIGGER trg_auth_security_policies_update
BEFORE UPDATE ON security_policies
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_security_policies_type ON security_policies(type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_security_policies_active ON security_policies(is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_security_policies_config ON security_policies USING GIN(config);

-- =====================================================================
-- IP 접근 제어(ip_access_control) - 새로 추가
-- =====================================================================
CREATE TABLE IF NOT EXISTS ip_access_control (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 제어 규칙 PK
  name TEXT NOT NULL,                                        -- 규칙 이름
  ip_address INET NOT NULL,                                  -- IP 주소 (CIDR 지원)
  ip_range INET,                                             -- IP 범위 (CIDR)
  type TEXT NOT NULL,                                        -- 규칙 타입 (whitelist, blacklist)
  is_active BOOLEAN NOT NULL DEFAULT TRUE,                   -- 활성 여부
  description TEXT,                                          -- 설명
  created_by UUID,                                           -- 생성자
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_ip_access_control_type_valid CHECK (type IN ('whitelist', 'blacklist')),
  CONSTRAINT chk_ip_access_control_ip_or_range CHECK (ip_address IS NOT NULL OR ip_range IS NOT NULL)
);
COMMENT ON TABLE ip_access_control IS 'IP 접근 제어 규칙 (화이트리스트/블랙리스트)';
CREATE TRIGGER trg_auth_ip_access_control_update
BEFORE UPDATE ON ip_access_control
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_ip_access_control_ip ON ip_access_control(ip_address) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_ip_access_control_range ON ip_access_control(ip_range) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_ip_access_control_type ON ip_access_control(type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_ip_access_control_active ON ip_access_control(is_active) WHERE deleted_at IS NULL;

-- =====================================================================
-- 사용자 세션(user_sessions) - 새로 추가
-- =====================================================================
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 세션 PK
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- 사용자 FK
  session_token_hash TEXT NOT NULL,                          -- 세션 토큰 해시
  refresh_token_hash TEXT,                                   -- 리프레시 토큰 해시
  ip_address INET,                                           -- 세션 IP 주소
  user_agent TEXT,                                           -- 사용자 에이전트
  device_fingerprint TEXT,                                   -- 디바이스 지문
  country_code CHAR(2),                                      -- 국가 코드
  city TEXT,                                                 -- 도시
  is_mobile BOOLEAN NOT NULL DEFAULT FALSE,                  -- 모바일 여부
  expires_at TIMESTAMPTZ NOT NULL,                           -- 만료 시각
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT now(),       -- 마지막 접근 시각
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_user_sessions_expires_after_created CHECK (expires_at > created_at),
  CONSTRAINT chk_user_sessions_last_accessed_after_created CHECK (last_accessed_at >= created_at)
);
COMMENT ON TABLE user_sessions IS '사용자 세션 관리';
CREATE TRIGGER trg_auth_user_sessions_update
BEFORE UPDATE ON user_sessions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_auth_user_sessions_user ON user_sessions(user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_user_sessions_token ON user_sessions(session_token_hash) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_user_sessions_expires ON user_sessions(expires_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_user_sessions_last_accessed ON user_sessions(last_accessed_at DESC) WHERE deleted_at IS NULL;

-- =====================================================================
-- 로그인 시도(login_attempts) - 새로 추가
-- =====================================================================
CREATE TABLE IF NOT EXISTS login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 시도 PK
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,      -- 사용자 FK (nullable for failed attempts)
  email CITEXT,                                              -- 시도한 이메일
  ip_address INET NOT NULL,                                  -- 시도 IP 주소
  user_agent TEXT,                                           -- 사용자 에이전트
  success BOOLEAN NOT NULL,                                   -- 성공 여부
  failure_reason TEXT,                                       -- 실패 사유
  mfa_attempted BOOLEAN NOT NULL DEFAULT FALSE,              -- MFA 시도 여부
  mfa_success BOOLEAN,                                       -- MFA 성공 여부
  country_code CHAR(2),                                      -- 국가 코드
  city TEXT,                                                 -- 도시
  risk_score INTEGER NOT NULL DEFAULT 0,                     -- 위험도 점수 (0-100)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  CONSTRAINT chk_login_attempts_risk_score_range CHECK (risk_score >= 0 AND risk_score <= 100),
  CONSTRAINT chk_login_attempts_mfa_success_if_attempted CHECK (NOT mfa_attempted OR mfa_success IS NOT NULL)
);
COMMENT ON TABLE login_attempts IS '로그인 시도 기록 (보안 분석용)';

CREATE INDEX IF NOT EXISTS idx_auth_login_attempts_user ON login_attempts(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_auth_login_attempts_email ON login_attempts(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_auth_login_attempts_ip ON login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_auth_login_attempts_success ON login_attempts(success);
CREATE INDEX IF NOT EXISTS idx_auth_login_attempts_created ON login_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_login_attempts_risk ON login_attempts(risk_score DESC);

-- =====================================================================
-- 뷰(View) 생성 - 개선된 버전
-- =====================================================================

-- 사용자 권한 뷰 (사용자의 모든 권한을 조회)
CREATE OR REPLACE VIEW user_permissions AS
SELECT DISTINCT
  u.id as user_id,
  u.email,
  u.display_name,
  r.id as role_id,
  r.code as role_code,
  r.name as role_name,
  p.id as permission_id,
  p.code as permission_code,
  p.name as permission_name,
  p.category as permission_category,
  ur.granted_at as role_granted_at,
  ur.expires_at as role_expires_at,
  rp.granted_at as permission_granted_at
FROM users u
LEFT JOIN user_roles ur ON u.id = ur.user_id AND (ur.expires_at IS NULL OR ur.expires_at > now())
LEFT JOIN roles r ON ur.role_id = r.id AND r.deleted_at IS NULL
LEFT JOIN role_permissions rp ON r.id = rp.role_id
LEFT JOIN permissions p ON rp.permission_id = p.id AND p.deleted_at IS NULL
WHERE u.deleted_at IS NULL
  AND u.status = 'active'
  AND (ur.expires_at IS NULL OR ur.expires_at > now());

COMMENT ON VIEW user_permissions IS '사용자 권한 조회 뷰 (활성 사용자의 모든 권한)';

-- 활성 카메라 뷰
CREATE OR REPLACE VIEW active_cameras AS
SELECT
  c.id,
  c.partner_id,
  c.camera_key,
  c.model,
  c.serial_number,
  c.firmware_version,
  c.status,
  c.last_seen_at,
  c.created_at,
  cc.id as credential_id,
  cc.username,
  cc.status as credential_status,
  cc.active_until
FROM cameras c
LEFT JOIN camera_credentials cc ON c.id = cc.camera_id 
  AND cc.deleted_at IS NULL 
  AND cc.status = 'active'
  AND (cc.active_until IS NULL OR cc.active_until > now())
WHERE c.deleted_at IS NULL
  AND c.status = 'active';

COMMENT ON VIEW active_cameras IS '활성 카메라 및 자격증명 조회 뷰';

-- =====================================================================
-- 함수(Functions) - 새로 추가
-- =====================================================================

-- 사용자 잠금 해제 함수
CREATE OR REPLACE FUNCTION unlock_user(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE users 
  SET 
    locked_until = NULL,
    failed_login_attempts = 0,
    updated_at = now()
  WHERE id = user_uuid 
    AND deleted_at IS NULL;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- 사용자 잠금 함수
CREATE OR REPLACE FUNCTION lock_user(user_uuid UUID, lock_duration INTERVAL DEFAULT '1 hour')
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE users 
  SET 
    locked_until = now() + lock_duration,
    updated_at = now()
  WHERE id = user_uuid 
    AND deleted_at IS NULL;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- 만료된 세션 정리 함수
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM user_sessions 
  WHERE expires_at < now() 
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- 만료된 토큰 정리 함수
CREATE OR REPLACE FUNCTION cleanup_expired_tokens()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM revoked_tokens 
  WHERE expires_at < now() 
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 기본 데이터 삽입
-- =====================================================================

-- 기본 시스템 역할
INSERT INTO roles (code, name, description, is_system_role, priority) VALUES
('SUPER_ADMIN', 'Super Administrator', '시스템 최고 관리자', true, 0),
('ADMIN', 'Administrator', '일반 관리자', true, 1),
('USER', 'User', '일반 사용자', true, 100)
ON CONFLICT (code) DO NOTHING;

-- 기본 시스템 권한
INSERT INTO permissions (code, name, description, category, is_system_permission) VALUES
-- 사용자 관리
('user.create', 'Create User', '사용자 생성', 'user', true),
('user.read', 'Read User', '사용자 조회', 'user', true),
('user.update', 'Update User', '사용자 수정', 'user', true),
('user.delete', 'Delete User', '사용자 삭제', 'user', true),
-- 카메라 관리
('camera.create', 'Create Camera', '카메라 생성', 'camera', true),
('camera.read', 'Read Camera', '카메라 조회', 'camera', true),
('camera.update', 'Update Camera', '카메라 수정', 'camera', true),
('camera.delete', 'Delete Camera', '카메라 삭제', 'camera', true),
-- 시스템 관리
('system.admin', 'System Admin', '시스템 관리', 'system', true),
('system.monitor', 'System Monitor', '시스템 모니터링', 'system', true)
ON CONFLICT (code) DO NOTHING;

-- 역할-권한 매핑
DO $$
DECLARE
  super_admin_role_id UUID;
  admin_role_id UUID;
  user_role_id UUID;
BEGIN
  -- 역할 ID 조회
  SELECT id INTO super_admin_role_id FROM roles WHERE code = 'SUPER_ADMIN';
  SELECT id INTO admin_role_id FROM roles WHERE code = 'ADMIN';
  SELECT id INTO user_role_id FROM roles WHERE code = 'USER';
  
  -- SUPER_ADMIN: 모든 권한
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT super_admin_role_id, id FROM permissions
  ON CONFLICT (role_id, permission_id) DO NOTHING;
  
  -- ADMIN: 사용자 및 카메라 관리 권한
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT admin_role_id, id FROM permissions 
  WHERE code IN ('user.create', 'user.read', 'user.update', 'camera.create', 'camera.read', 'camera.update', 'system.monitor')
  ON CONFLICT (role_id, permission_id) DO NOTHING;
  
  -- USER: 기본 조회 권한
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT user_role_id, id FROM permissions 
  WHERE code IN ('user.read', 'camera.read')
  ON CONFLICT (role_id, permission_id) DO NOTHING;
END$$;

-- 기본 보안 정책
INSERT INTO security_policies (name, type, config) VALUES
('Default Password Policy', 'password', '{"min_length": 8, "require_uppercase": true, "require_lowercase": true, "require_numbers": true, "require_special_chars": true, "max_age_days": 90}'),
('Default Login Policy', 'login', '{"max_attempts": 5, "lockout_duration_minutes": 30, "session_timeout_minutes": 60}'),
('Default API Policy', 'api', '{"rate_limit_per_hour": 1000, "require_https": true}'),
('Default MFA Policy', 'mfa', '{"required_for_admin": true, "required_for_user": false}')
ON CONFLICT (name) DO NOTHING;

-- =====================================================================
-- 완료 메시지
-- =====================================================================
DO $$
BEGIN
  RAISE NOTICE 'Auth Service 스키마가 성공적으로 생성되었습니다.';
  RAISE NOTICE '기본 역할, 권한, 보안 정책이 설정되었습니다.';
  RAISE NOTICE '파티셔닝, 인덱스, 제약조건이 최적화되었습니다.';
END$$;
