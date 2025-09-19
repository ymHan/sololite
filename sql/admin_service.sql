-- admin_service_improved.sql
-- Solo Lite - Admin Service (관리자 계정/권한/세션 관리)
-- 개선 사항: 보안 강화, 제약조건 추가, 파티셔닝, 성능 최적화, 백업 전략 포함

-- =====================================================================
-- 확장 및 스키마 생성
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto; -- UUID 생성 함수 제공
CREATE EXTENSION IF NOT EXISTS CITEXT; -- 대소문자 구분 없는 텍스트 타입 제공
CREATE EXTENSION IF NOT EXISTS btree_gin; -- GIN 인덱스 성능 향상

-- =====================================================================
-- ENUM 정의 (확장)
-- =====================================================================
DO $$
BEGIN
  -- 관리자 계정 상태 (확장)
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admin_status') THEN
    CREATE TYPE admin_status AS ENUM (
      'active',     -- 정상 사용 가능
      'locked',     -- 잠금(비밀번호 오류, 보안 정책 등)
      'suspended',  -- 일시 정지(관리자 조치 등)
      'pending',    -- 승인 대기
      'expired'     -- 계정 만료
    );
  END IF;

  -- 로그인 시도 결과 상태
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'login_result') THEN
    CREATE TYPE login_result AS ENUM (
      'success',           -- 성공
      'invalid_credentials', -- 잘못된 인증 정보
      'account_locked',    -- 계정 잠금
      'account_suspended', -- 계정 정지
      'mfa_required',      -- MFA 필요
      'mfa_invalid',       -- MFA 실패
      'rate_limited',      -- 속도 제한
      'ip_blocked',        -- IP 차단
      'session_expired'    -- 세션 만료
    );
  END IF;

  -- 감사 로그 레벨
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'audit_level') THEN
    CREATE TYPE audit_level AS ENUM (
      'info',     -- 정보
      'warning',  -- 경고
      'error',    -- 오류
      'critical'  -- 치명적
    );
  END IF;
END$$;

-- =====================================================================
-- 유틸리티 함수들
-- =====================================================================

-- updated_at 자동 갱신 트리거 함수
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 비밀번호 강도 검증 함수
CREATE OR REPLACE FUNCTION validate_password_strength(password TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  -- 최소 8자, 대문자, 소문자, 숫자, 특수문자 포함
  RETURN password ~ '^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$';
END;
$$ LANGUAGE plpgsql;

-- 이메일 형식 검증 함수
CREATE OR REPLACE FUNCTION validate_email(email TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$';
END;
$$ LANGUAGE plpgsql;

-- IP 주소 검증 함수
CREATE OR REPLACE FUNCTION validate_ip_address(ip TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN ip::INET IS NOT NULL;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 관리자(admins) - 보안 강화
-- =====================================================================
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email CITEXT NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  status admin_status NOT NULL DEFAULT 'pending', -- 기본값을 pending으로 변경
  password_hash TEXT NOT NULL,
  password_algo VARCHAR(32) NOT NULL DEFAULT 'bcrypt',
  password_updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  password_expires_at TIMESTAMPTZ, -- 비밀번호 만료 시각 추가
  last_login_at TIMESTAMPTZ,
  last_login_ip INET, -- 마지막 로그인 IP 추가
  mfa_secret TEXT,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE, -- MFA 활성화 상태
  failed_login_attempts INTEGER NOT NULL DEFAULT 0, -- 실패 시도 횟수
  locked_until TIMESTAMPTZ, -- 잠금 해제 시각
  is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES admins(id), -- 생성자 추적
  approved_by UUID REFERENCES admins(id), -- 승인자 추적
  approved_at TIMESTAMPTZ, -- 승인 시각
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE admins IS '관리자 계정(보안 강화, 승인 프로세스 포함)';

-- 제약조건 추가
ALTER TABLE admins ADD CONSTRAINT chk_display_name_length 
CHECK (char_length(display_name) >= 2 AND char_length(display_name) <= 100);

ALTER TABLE admins ADD CONSTRAINT chk_email_format 
CHECK (validate_email(email));

ALTER TABLE admins ADD CONSTRAINT chk_password_hash_length 
CHECK (char_length(password_hash) >= 60); -- bcrypt 해시 최소 길이

ALTER TABLE admins ADD CONSTRAINT chk_failed_attempts 
CHECK (failed_login_attempts >= 0 AND failed_login_attempts <= 10);

ALTER TABLE admins ADD CONSTRAINT chk_password_expiry 
CHECK (password_expires_at IS NULL OR password_expires_at > created_at);

-- 트리거 및 인덱스
CREATE TRIGGER trg_admins_updated
BEFORE UPDATE ON admins
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_admins_status ON admins(status);
CREATE INDEX IF NOT EXISTS idx_admins_last_login ON admins(last_login_at DESC);
CREATE INDEX IF NOT EXISTS idx_admins_deleted ON admins(deleted_at);
CREATE INDEX IF NOT EXISTS idx_admins_created_by ON admins(created_by);
CREATE INDEX IF NOT EXISTS idx_admins_approved_by ON admins(approved_by);
CREATE INDEX IF NOT EXISTS idx_admins_password_expiry ON admins(password_expires_at);

-- =====================================================================
-- 역할/권한 정의 (개선)
-- =====================================================================
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_system_role BOOLEAN NOT NULL DEFAULT FALSE, -- 시스템 역할 여부
  priority INTEGER NOT NULL DEFAULT 0, -- 역할 우선순위
  created_by UUID REFERENCES admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE roles IS '관리자 역할 정의(우선순위 및 시스템 역할 구분)';

ALTER TABLE roles ADD CONSTRAINT chk_role_code_format 
CHECK (code ~ '^[A-Z][A-Z0-9_]*$'); -- 대문자, 숫자, 언더스코어만 허용

ALTER TABLE roles ADD CONSTRAINT chk_role_name_length 
CHECK (char_length(name) >= 2 AND char_length(name) <= 100);

ALTER TABLE roles ADD CONSTRAINT chk_role_priority 
CHECK (priority >= 0 AND priority <= 1000);

CREATE TRIGGER trg_roles_updated
BEFORE UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_roles_code ON roles(code);
CREATE INDEX IF NOT EXISTS idx_roles_priority ON roles(priority DESC);
CREATE INDEX IF NOT EXISTS idx_roles_system ON roles(is_system_role);

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(128) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(64), -- 권한 카테고리
  is_system_permission BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE permissions IS '권한 정의(카테고리 및 시스템 권한 구분)';

ALTER TABLE permissions ADD CONSTRAINT chk_permission_code_format 
CHECK (code ~ '^[a-z][a-z0-9._]*$'); -- 소문자, 숫자, 점, 언더스코어만 허용

ALTER TABLE permissions ADD CONSTRAINT chk_permission_name_length 
CHECK (char_length(name) >= 2 AND char_length(name) <= 100);

CREATE TRIGGER trg_permissions_updated
BEFORE UPDATE ON permissions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_permissions_code ON permissions(code);
CREATE INDEX IF NOT EXISTS idx_permissions_category ON permissions(category);
CREATE INDEX IF NOT EXISTS idx_permissions_system ON permissions(is_system_permission);

-- 역할-권한 매핑 (개선)
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  granted_by UUID REFERENCES admins(id), -- 권한 부여자
  granted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMPTZ, -- 권한 만료 시각
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id)
);

COMMENT ON TABLE role_permissions IS '역할-권한 매핑(만료 시각 및 부여자 추적)';

CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission ON role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_expiry ON role_permissions(expires_at);

-- 관리자-역할 매핑 (개선)
CREATE TABLE IF NOT EXISTS admin_roles (
  admin_id UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES admins(id), -- 역할 부여자
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMPTZ, -- 역할 만료 시각
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (admin_id, role_id)
);

COMMENT ON TABLE admin_roles IS '관리자-역할 매핑(만료 시각 및 부여자 추적)';

CREATE INDEX IF NOT EXISTS idx_admin_roles_admin ON admin_roles(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_roles_role ON admin_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_admin_roles_expiry ON admin_roles(expires_at);

-- =====================================================================
-- 관리자 API 키 (보안 강화)
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  api_key_hash TEXT NOT NULL,
  api_key_prefix VARCHAR(10) NOT NULL, -- API 키 접두사 (sk_live_, sk_test_ 등)
  scopes TEXT[], -- API 키 권한 범위
  expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ, -- 마지막 사용 시각
  last_used_ip INET, -- 마지막 사용 IP
  usage_count BIGINT NOT NULL DEFAULT 0, -- 사용 횟수
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE admin_api_keys IS '관리자 API Key 관리(사용 추적 및 범위 제한)';

ALTER TABLE admin_api_keys ADD CONSTRAINT chk_api_key_name_length 
CHECK (char_length(name) >= 2 AND char_length(name) <= 100);

ALTER TABLE admin_api_keys ADD CONSTRAINT chk_api_key_hash_length 
CHECK (char_length(api_key_hash) >= 32);

ALTER TABLE admin_api_keys ADD CONSTRAINT chk_usage_count 
CHECK (usage_count >= 0);

CREATE TRIGGER trg_admin_api_keys_updated
BEFORE UPDATE ON admin_api_keys
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_admin_api_keys_admin ON admin_api_keys(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_active ON admin_api_keys(is_active);
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_deleted ON admin_api_keys(deleted_at);
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_last_used ON admin_api_keys(last_used_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_api_keys_expiry ON admin_api_keys(expires_at);

-- =====================================================================
-- 관리자 세션 (보안 강화)
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  session_token_hash TEXT NOT NULL, -- 세션 토큰 해시 추가
  refresh_token_hash TEXT, -- 리프레시 토큰 해시 추가
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMPTZ NOT NULL, -- 세션 만료 시각
  user_agent TEXT,
  user_agent_hash TEXT, -- User Agent 해시 (개인정보 보호)
  ip_address INET,
  country_code VARCHAR(2), -- 국가 코드
  city VARCHAR(100), -- 도시
  is_mobile BOOLEAN DEFAULT FALSE, -- 모바일 여부
  device_fingerprint TEXT, -- 디바이스 지문
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE admin_sessions IS '관리자 세션 정보(지리적 정보 및 디바이스 추적)';

ALTER TABLE admin_sessions ADD CONSTRAINT chk_session_expiry 
CHECK (expires_at > created_at);

ALTER TABLE admin_sessions ADD CONSTRAINT chk_session_token_hash_length 
CHECK (char_length(session_token_hash) >= 32);

CREATE TRIGGER trg_admin_sessions_update
BEFORE UPDATE ON admin_sessions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin ON admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_last_seen ON admin_sessions(last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_deleted ON admin_sessions(deleted_at);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry ON admin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_ip ON admin_sessions(ip_address);

-- =====================================================================
-- 관리자 로그인 시도 기록 (개선)
-- =====================================================================
CREATE TABLE IF NOT EXISTS admin_login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES admins(id),
  email CITEXT,
  success BOOLEAN NOT NULL,
  result login_result NOT NULL, -- 로그인 결과 상태
  ip_address INET,
  user_agent TEXT,
  user_agent_hash TEXT,
  country_code VARCHAR(2),
  city VARCHAR(100),
  mfa_attempted BOOLEAN DEFAULT FALSE, -- MFA 시도 여부
  mfa_success BOOLEAN DEFAULT FALSE, -- MFA 성공 여부
  error_code VARCHAR(64),
  error_message TEXT, -- 상세 오류 메시지
  session_id UUID, -- 연결된 세션 ID
  risk_score INTEGER DEFAULT 0, -- 위험도 점수 (0-100)
  is_blocked BOOLEAN DEFAULT FALSE, -- 차단 여부
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE admin_login_attempts IS '관리자 로그인 시도 기록(위험도 분석 및 지리적 정보)';

ALTER TABLE admin_login_attempts ADD CONSTRAINT chk_risk_score 
CHECK (risk_score >= 0 AND risk_score <= 100);

CREATE TRIGGER trg_admin_login_attempts_update
BEFORE UPDATE ON admin_login_attempts
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_admin ON admin_login_attempts(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_email ON admin_login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_created ON admin_login_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_deleted ON admin_login_attempts(deleted_at);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_result ON admin_login_attempts(result);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_ip ON admin_login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_risk ON admin_login_attempts(risk_score DESC);

-- =====================================================================
-- 감사 로그 (파티셔닝 및 개선)
-- =====================================================================

-- 파티셔닝된 감사 로그 테이블 생성
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_admin_id UUID,
  action VARCHAR(128) NOT NULL,
  resource_type VARCHAR(64) NOT NULL,
  resource_id UUID,
  description TEXT,
  old_value JSONB,
  new_value JSONB,
  metadata JSONB,
  level audit_level NOT NULL DEFAULT 'info',
  ip_address INET,
  user_agent TEXT,
  session_id UUID,
  request_id UUID, -- 요청 추적 ID
  duration_ms INTEGER, -- 처리 시간 (밀리초)
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

COMMENT ON TABLE audit_logs IS '관리자 행위 감사 로그(파티셔닝, 레벨별 분류)';

-- 월별 파티션 생성 함수
CREATE OR REPLACE FUNCTION create_audit_log_partition(start_date DATE)
RETURNS VOID AS $$
DECLARE
  partition_name TEXT;
  end_date DATE;
BEGIN
  partition_name := 'audit_logs_' || to_char(start_date, 'YYYY_MM');
  end_date := start_date + INTERVAL '1 month';
  
  EXECUTE format('CREATE TABLE IF NOT EXISTS %I PARTITION OF audit_logs
                  FOR VALUES FROM (%L) TO (%L)',
                  partition_name, start_date, end_date);
  
  -- 파티션별 인덱스 생성
  EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_actor ON %I(actor_admin_id)',
                  partition_name, partition_name);
  EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_action ON %I(action)',
                  partition_name, partition_name);
  EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_resource ON %I(resource_type, resource_id)',
                  partition_name, partition_name);
  EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_level ON %I(level)',
                  partition_name, partition_name);
END;
$$ LANGUAGE plpgsql;

-- 현재 월과 다음 3개월 파티션 생성
SELECT create_audit_log_partition(date_trunc('month', CURRENT_DATE));
SELECT create_audit_log_partition(date_trunc('month', CURRENT_DATE + INTERVAL '1 month'));
SELECT create_audit_log_partition(date_trunc('month', CURRENT_DATE + INTERVAL '2 months'));
SELECT create_audit_log_partition(date_trunc('month', CURRENT_DATE + INTERVAL '3 months'));

-- =====================================================================
-- 보안 정책 테이블
-- =====================================================================
CREATE TABLE IF NOT EXISTS security_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  policy_type VARCHAR(64) NOT NULL, -- password, login, session, api 등
  config JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE security_policies IS '보안 정책 설정(비밀번호, 로그인, 세션 정책 등)';

CREATE TRIGGER trg_security_policies_updated
BEFORE UPDATE ON security_policies
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_security_policies_type ON security_policies(policy_type);
CREATE INDEX IF NOT EXISTS idx_security_policies_active ON security_policies(is_active);

-- =====================================================================
-- IP 화이트리스트/블랙리스트
-- =====================================================================
CREATE TABLE IF NOT EXISTS ip_access_control (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address INET NOT NULL,
  ip_range CIDR, -- IP 범위 지원
  access_type VARCHAR(20) NOT NULL CHECK (access_type IN ('whitelist', 'blacklist')),
  reason TEXT,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE ip_access_control IS 'IP 접근 제어(화이트리스트/블랙리스트)';

CREATE TRIGGER trg_ip_access_control_updated
BEFORE UPDATE ON ip_access_control
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_ip_access_control_ip ON ip_access_control(ip_address);
CREATE INDEX IF NOT EXISTS idx_ip_access_control_range ON ip_access_control USING GIST(ip_range);
CREATE INDEX IF NOT EXISTS idx_ip_access_control_type ON ip_access_control(access_type);
CREATE INDEX IF NOT EXISTS idx_ip_access_control_active ON ip_access_control(is_active);

-- =====================================================================
-- 뷰 생성 (편의성 향상)
-- =====================================================================

-- 관리자 권한 뷰
CREATE OR REPLACE VIEW admin_permissions_view AS
SELECT DISTINCT
  a.id as admin_id,
  a.email,
  a.display_name,
  r.id as role_id,
  r.code as role_code,
  r.name as role_name,
  p.id as permission_id,
  p.code as permission_code,
  p.name as permission_name,
  p.category as permission_category,
  ar.expires_at as role_expires_at,
  rp.expires_at as permission_expires_at
FROM admins a
LEFT JOIN admin_roles ar ON a.id = ar.admin_id AND ar.expires_at IS NULL OR ar.expires_at > NOW()
LEFT JOIN roles r ON ar.role_id = r.id AND r.deleted_at IS NULL
LEFT JOIN role_permissions rp ON r.id = rp.role_id AND rp.expires_at IS NULL OR rp.expires_at > NOW()
LEFT JOIN permissions p ON rp.permission_id = p.id AND p.deleted_at IS NULL
WHERE a.deleted_at IS NULL
  AND a.status = 'active';

-- 활성 세션 뷰
CREATE OR REPLACE VIEW active_admin_sessions_view AS
SELECT
  s.id,
  s.admin_id,
  a.email,
  a.display_name,
  s.last_seen_at,
  s.ip_address,
  s.country_code,
  s.city,
  s.is_mobile,
  s.expires_at
FROM admin_sessions s
JOIN admins a ON s.admin_id = a.id
WHERE s.deleted_at IS NULL
  AND s.expires_at > NOW()
  AND a.deleted_at IS NULL
  AND a.status = 'active';

-- =====================================================================
-- 트리거 함수들 (보안 강화)
-- =====================================================================

-- 로그인 실패 시 계정 잠금 트리거
CREATE OR REPLACE FUNCTION handle_failed_login()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.success = FALSE THEN
    -- 관리자 계정의 실패 횟수 증가
    UPDATE admins 
    SET failed_login_attempts = failed_login_attempts + 1,
        locked_until = CASE 
          WHEN failed_login_attempts >= 4 THEN NOW() + INTERVAL '15 minutes'
          ELSE locked_until
        END
    WHERE id = NEW.admin_id;
  ELSE
    -- 성공 시 실패 횟수 초기화
    UPDATE admins 
    SET failed_login_attempts = 0,
        locked_until = NULL,
        last_login_at = NEW.created_at,
        last_login_ip = NEW.ip_address
    WHERE id = NEW.admin_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_handle_failed_login
AFTER INSERT ON admin_login_attempts
FOR EACH ROW EXECUTE FUNCTION handle_failed_login();

-- =====================================================================
-- 초기 데이터 삽입
-- =====================================================================

-- 기본 보안 정책 삽입
INSERT INTO security_policies (name, description, policy_type, config, is_active) VALUES
('password_policy', '비밀번호 정책', 'password', 
 '{"min_length": 8, "require_uppercase": true, "require_lowercase": true, "require_numbers": true, "require_symbols": true, "max_age_days": 90}', 
 true),
('login_policy', '로그인 정책', 'login',
 '{"max_attempts": 5, "lockout_duration_minutes": 15, "session_timeout_minutes": 60, "max_sessions": 5}',
 true),
('api_policy', 'API 정책', 'api',
 '{"rate_limit_per_minute": 100, "require_https": true, "key_expiry_days": 365}',
 true)
ON CONFLICT (name) DO NOTHING;

-- 기본 시스템 역할 삽입
INSERT INTO roles (code, name, description, is_system_role, priority) VALUES
('SUPER_ADMIN', '슈퍼 관리자', '모든 권한을 가진 최고 관리자', true, 1000),
('ADMIN', '일반 관리자', '일반적인 관리 권한', true, 900),
('OPERATOR', '운영자', '운영 관련 권한', true, 800),
('VIEWER', '조회자', '조회만 가능한 권한', true, 700)
ON CONFLICT (code) DO NOTHING;

-- 기본 시스템 권한 삽입
INSERT INTO permissions (code, name, description, category, is_system_permission) VALUES
-- 관리자 관리
('admin.create', '관리자 생성', '새로운 관리자 계정을 생성할 수 있습니다', 'admin', true),
('admin.read', '관리자 조회', '관리자 정보를 조회할 수 있습니다', 'admin', true),
('admin.update', '관리자 수정', '관리자 정보를 수정할 수 있습니다', 'admin', true),
('admin.delete', '관리자 삭제', '관리자 계정을 삭제할 수 있습니다', 'admin', true),
('admin.approve', '관리자 승인', '대기 중인 관리자를 승인할 수 있습니다', 'admin', true),

-- 역할 관리
('role.create', '역할 생성', '새로운 역할을 생성할 수 있습니다', 'role', true),
('role.read', '역할 조회', '역할 정보를 조회할 수 있습니다', 'role', true),
('role.update', '역할 수정', '역할 정보를 수정할 수 있습니다', 'role', true),
('role.delete', '역할 삭제', '역할을 삭제할 수 있습니다', 'role', true),

-- 권한 관리
('permission.create', '권한 생성', '새로운 권한을 생성할 수 있습니다', 'permission', true),
('permission.read', '권한 조회', '권한 정보를 조회할 수 있습니다', 'permission', true),
('permission.update', '권한 수정', '권한 정보를 수정할 수 있습니다', 'permission', true),
('permission.delete', '권한 삭제', '권한을 삭제할 수 있습니다', 'permission', true),

-- 감사 로그
('audit.read', '감사 로그 조회', '감사 로그를 조회할 수 있습니다', 'audit', true),
('audit.export', '감사 로그 내보내기', '감사 로그를 내보낼 수 있습니다', 'audit', true),

-- 시스템 설정
('system.config', '시스템 설정', '시스템 설정을 변경할 수 있습니다', 'system', true),
('system.monitor', '시스템 모니터링', '시스템 상태를 모니터링할 수 있습니다', 'system', true)
ON CONFLICT (code) DO NOTHING;

-- =====================================================================
-- 백업 및 유지보수 함수들
-- =====================================================================

-- 오래된 감사 로그 아카이빙 함수
CREATE OR REPLACE FUNCTION archive_old_audit_logs(retention_days INTEGER DEFAULT 365)
RETURNS INTEGER AS $$
DECLARE
  archived_count INTEGER;
BEGIN
  -- 오래된 파티션 삭제 (실제 운영에서는 아카이브 테이블로 이동)
  DELETE FROM audit_logs 
  WHERE created_at < NOW() - (retention_days || ' days')::INTERVAL;
  
  GET DIAGNOSTICS archived_count = ROW_COUNT;
  
  -- 로그 기록
  INSERT INTO audit_logs (action, resource_type, description, metadata)
  VALUES ('archive_audit_logs', 'system', 'Archived old audit logs', 
          jsonb_build_object('retention_days', retention_days, 'archived_count', archived_count));
  
  RETURN archived_count;
END;
$$ LANGUAGE plpgsql;

-- 오래된 로그인 시도 기록 정리 함수
CREATE OR REPLACE FUNCTION cleanup_old_login_attempts(retention_days INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
  cleaned_count INTEGER;
BEGIN
  UPDATE admin_login_attempts 
  SET deleted_at = NOW()
  WHERE created_at < NOW() - (retention_days || ' days')::INTERVAL
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  
  RETURN cleaned_count;
END;
$$ LANGUAGE plpgsql;

-- 만료된 세션 정리 함수
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
  cleaned_count INTEGER;
BEGIN
  UPDATE admin_sessions 
  SET deleted_at = NOW()
  WHERE expires_at < NOW() 
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  
  RETURN cleaned_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 성능 최적화를 위한 통계 업데이트
-- =====================================================================

-- 테이블 통계 업데이트
ANALYZE admins;
ANALYZE roles;
ANALYZE permissions;
ANALYZE admin_roles;
ANALYZE role_permissions;
ANALYZE admin_api_keys;
ANALYZE admin_sessions;
ANALYZE admin_login_attempts;
ANALYZE audit_logs;
ANALYZE security_policies;
ANALYZE ip_access_control;

-- =====================================================================
-- 완료 메시지
-- =====================================================================

DO $$
BEGIN
  RAISE NOTICE 'Admin Service Database Schema Improved Successfully!';
  RAISE NOTICE 'Features Added:';
  RAISE NOTICE '- Enhanced Security (Password policies, IP control, Risk scoring)';
  RAISE NOTICE '- Audit Log Partitioning';
  RAISE NOTICE '- Advanced Session Management';
  RAISE NOTICE '- Comprehensive Constraints';
  RAISE NOTICE '- Performance Optimizations';
  RAISE NOTICE '- Backup & Maintenance Functions';
  RAISE NOTICE '- Initial Data Setup';
END$$;
