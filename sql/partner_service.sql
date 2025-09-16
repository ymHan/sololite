-- =====================================================================
-- partner_service_complete.sql
-- Solo Lite - Partner Service (파트너/기관 관리)
-- 완전한 버전: 기본 파트너 관리 + 설정/권한/감사 로그 + 상세 주석
-- =====================================================================

-- =====================================================================
-- 확장 및 스키마 생성
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto; -- UUID 생성용 함수

-- =====================================================================
-- 공용 함수: updated_at 자동 갱신
-- =====================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  -- UPDATE 발생 시 updated_at 필드 자동 갱신
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- TABLE: partners
-- 파트너(기관/업체) 기본 정보 및 API Key 관리
-- =====================================================================
CREATE TABLE IF NOT EXISTS partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 파트너 고유 식별자
  name VARCHAR(255) NOT NULL,                                 -- 파트너명 (기관/회사명)
  api_key CHAR(64) NOT NULL UNIQUE,                           -- 파트너 API Key (인증용, 고정 길이 64자)
  api_key_expires_at TIMESTAMPTZ,                             -- API Key 만료 시각 (NULL=만료 없음)
  is_active BOOLEAN NOT NULL DEFAULT TRUE,                    -- 활성 여부 (TRUE=사용 가능, FALSE=비활성화)
  created_by UUID,                                            -- 생성자 ID (user/admin UUID)
  updated_by UUID,                                            -- 마지막 수정자 ID
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 생성 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 수정 시각 (트리거로 자동 갱신)
  deleted_at TIMESTAMPTZ                                      -- soft delete 시각 (NULL=유효)
);

COMMENT ON TABLE partners IS '파트너(기관/업체) 기본 정보 및 API Key 관리 테이블';
COMMENT ON COLUMN partners.id IS '파트너 고유 식별자 (UUID)';
COMMENT ON COLUMN partners.name IS '파트너명 (예: 축구클럽 A, 방송사 B, 교육기관 C)';
COMMENT ON COLUMN partners.api_key IS '파트너 API Key (64자 고정 길이, 인증용)';
COMMENT ON COLUMN partners.api_key_expires_at IS 'API Key 만료 시각 (NULL이면 만료 없음)';
COMMENT ON COLUMN partners.is_active IS '파트너 활성 상태 (TRUE=정상 사용, FALSE=비활성화)';
COMMENT ON COLUMN partners.created_by IS '파트너를 생성한 사용자/관리자 ID';
COMMENT ON COLUMN partners.updated_by IS '파트너를 마지막으로 수정한 사용자/관리자 ID';
COMMENT ON COLUMN partners.deleted_at IS '논리적 삭제 시각 (NULL=유효, 값 있음=삭제됨)';

-- =====================================================================
-- TABLE: partner_settings
-- 파트너별 개별 설정값 관리
-- =====================================================================
CREATE TABLE IF NOT EXISTS partner_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 설정 고유 식별자
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE, -- 파트너 ID (FK)
  setting_key VARCHAR(100) NOT NULL,                          -- 설정 키 (예: max_video_duration, allowed_formats)
  setting_value JSONB,                                        -- 설정 값 (JSON 형태로 유연한 데이터 저장)
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 생성 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 수정 시각
  deleted_at TIMESTAMPTZ,                                     -- soft delete 시각
  UNIQUE(partner_id, setting_key)                             -- 파트너별 설정 키는 유일해야 함
);

COMMENT ON TABLE partner_settings IS '파트너별 개별 설정값 관리 테이블';
COMMENT ON COLUMN partner_settings.partner_id IS '설정을 소유한 파트너 ID';
COMMENT ON COLUMN partner_settings.setting_key IS '설정 키 (예: max_video_duration_minutes, allowed_formats)';
COMMENT ON COLUMN partner_settings.setting_value IS '설정 값 (JSON 형태로 저장)';

-- =====================================================================
-- TABLE: partner_permissions
-- 파트너별 세부 권한 관리
-- =====================================================================
CREATE TABLE IF NOT EXISTS partner_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 권한 고유 식별자
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE, -- 파트너 ID (FK)
  permission_key VARCHAR(100) NOT NULL,                       -- 권한 키 (예: video.upload, clip.create)
  is_granted BOOLEAN NOT NULL DEFAULT TRUE,                   -- 권한 부여 여부 (TRUE=허용, FALSE=차단)
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 생성 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 수정 시각
  deleted_at TIMESTAMPTZ,                                     -- soft delete 시각
  UNIQUE(partner_id, permission_key)                          -- 파트너별 권한 키는 유일해야 함
);

COMMENT ON TABLE partner_permissions IS '파트너별 세부 권한 관리 테이블';
COMMENT ON COLUMN partner_permissions.partner_id IS '권한을 소유한 파트너 ID';
COMMENT ON COLUMN partner_permissions.permission_key IS '권한 키 (예: video.upload, clip.create, api.unlimited)';
COMMENT ON COLUMN partner_permissions.is_granted IS '권한 부여 여부 (TRUE=허용, FALSE=차단)';

-- =====================================================================
-- TABLE: partner_usage
-- 파트너별 사용량 추적 (월별)
-- =====================================================================
CREATE TABLE IF NOT EXISTS partner_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 사용량 고유 식별자
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE, -- 파트너 ID (FK)
  month DATE NOT NULL,                                         -- 추적 월 (YYYY-MM-01 형식)
  video_count INTEGER DEFAULT 0,                              -- 비디오 업로드 수
  storage_gb DECIMAL(10,2) DEFAULT 0,                         -- 사용 스토리지 (GB)
  api_calls_count INTEGER DEFAULT 0,                          -- API 호출 수
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 생성 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 수정 시각
  UNIQUE(partner_id, month)                                    -- 파트너별 월별 사용량은 유일해야 함
);

COMMENT ON TABLE partner_usage IS '파트너별 사용량 추적 테이블 (월별 집계)';
COMMENT ON COLUMN partner_usage.partner_id IS '사용량을 추적할 파트너 ID';
COMMENT ON COLUMN partner_usage.month IS '추적 월 (YYYY-MM-01 형식, 예: 2024-01-01)';
COMMENT ON COLUMN partner_usage.video_count IS '해당 월에 업로드한 비디오 수';
COMMENT ON COLUMN partner_usage.storage_gb IS '해당 월에 사용한 스토리지 용량 (GB)';
COMMENT ON COLUMN partner_usage.api_calls_count IS '해당 월에 발생한 API 호출 수';

-- =====================================================================
-- TABLE: partner_audit_logs
-- 파트너 관련 모든 작업에 대한 감사 로그
-- =====================================================================
CREATE TABLE IF NOT EXISTS partner_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 감사 로그 고유 식별자
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE, -- 파트너 ID (FK)
  action VARCHAR(100) NOT NULL,                               -- 수행된 작업 (예: created, updated, deleted, api_key_rotated)
  actor_id UUID,                                              -- 작업 수행자 ID (user/admin UUID)
  old_values JSONB,                                           -- 변경 전 값들 (JSON 형태)
  new_values JSONB,                                           -- 변경 후 값들 (JSON 형태)
  ip_address INET,                                            -- 작업 수행 IP 주소
  user_agent TEXT,                                            -- 사용자 에이전트 정보
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP  -- 작업 수행 시각
);

COMMENT ON TABLE partner_audit_logs IS '파트너 관련 모든 작업에 대한 감사 로그 테이블';
COMMENT ON COLUMN partner_audit_logs.partner_id IS '작업이 수행된 파트너 ID';
COMMENT ON COLUMN partner_audit_logs.action IS '수행된 작업 유형 (created, updated, deleted, api_key_rotated 등)';
COMMENT ON COLUMN partner_audit_logs.actor_id IS '작업을 수행한 사용자/관리자 ID';
COMMENT ON COLUMN partner_audit_logs.old_values IS '변경 전 값들 (JSON 형태로 저장)';
COMMENT ON COLUMN partner_audit_logs.new_values IS '변경 후 값들 (JSON 형태로 저장)';
COMMENT ON COLUMN partner_audit_logs.ip_address IS '작업을 수행한 IP 주소';
COMMENT ON COLUMN partner_audit_logs.user_agent IS '작업을 수행한 클라이언트의 User-Agent 정보';

-- =====================================================================
-- 트리거 설정: updated_at 자동 갱신
-- =====================================================================

-- partners 테이블 트리거
DROP TRIGGER IF EXISTS trg_partners_update_timestamp ON partners;
CREATE TRIGGER trg_partners_update_timestamp
BEFORE UPDATE ON partners
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- partner_settings 테이블 트리거
DROP TRIGGER IF EXISTS trg_partner_settings_update_timestamp ON partner_settings;
CREATE TRIGGER trg_partner_settings_update_timestamp
BEFORE UPDATE ON partner_settings
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- partner_permissions 테이블 트리거
DROP TRIGGER IF EXISTS trg_partner_permissions_update_timestamp ON partner_permissions;
CREATE TRIGGER trg_partner_permissions_update_timestamp
BEFORE UPDATE ON partner_permissions
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- partner_usage 테이블 트리거
DROP TRIGGER IF EXISTS trg_partner_usage_update_timestamp ON partner_usage;
CREATE TRIGGER trg_partner_usage_update_timestamp
BEFORE UPDATE ON partner_usage
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- =====================================================================
-- 인덱스 생성: 성능 최적화
-- =====================================================================

-- partners 테이블 인덱스
CREATE INDEX IF NOT EXISTS idx_partners_name 
  ON partners(name);                     -- 이름 검색 최적화
CREATE INDEX IF NOT EXISTS idx_partners_api_key_expires 
  ON partners(api_key_expires_at);       -- API Key 만료일 기반 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partners_is_active 
  ON partners(is_active);                -- 활성/비활성 상태 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partners_deleted_at 
  ON partners(deleted_at);               -- soft delete 조회 최적화

-- partner_settings 테이블 인덱스
CREATE INDEX IF NOT EXISTS idx_partner_settings_partner_id 
  ON partner_settings(partner_id);       -- 파트너별 설정 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_settings_key 
  ON partner_settings(setting_key);     -- 설정 키별 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_settings_deleted_at 
  ON partner_settings(deleted_at);      -- soft delete 조회 최적화

-- partner_permissions 테이블 인덱스
CREATE INDEX IF NOT EXISTS idx_partner_permissions_partner_id 
  ON partner_permissions(partner_id);   -- 파트너별 권한 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_permissions_key 
  ON partner_permissions(permission_key); -- 권한 키별 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_permissions_granted 
  ON partner_permissions(is_granted);   -- 권한 부여 여부 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_permissions_deleted_at 
  ON partner_permissions(deleted_at);   -- soft delete 조회 최적화

-- partner_usage 테이블 인덱스
CREATE INDEX IF NOT EXISTS idx_partner_usage_partner_id 
  ON partner_usage(partner_id);          -- 파트너별 사용량 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_usage_month 
  ON partner_usage(month);               -- 월별 사용량 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_usage_partner_month 
  ON partner_usage(partner_id, month);   -- 파트너별 월별 사용량 조회 최적화

-- partner_audit_logs 테이블 인덱스
CREATE INDEX IF NOT EXISTS idx_partner_audit_logs_partner_id 
  ON partner_audit_logs(partner_id);     -- 파트너별 감사 로그 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_audit_logs_action 
  ON partner_audit_logs(action);        -- 작업 유형별 감사 로그 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_audit_logs_actor_id 
  ON partner_audit_logs(actor_id);      -- 수행자별 감사 로그 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_audit_logs_created_at 
  ON partner_audit_logs(created_at);    -- 시간순 감사 로그 조회 최적화

-- =====================================================================
-- 기본 데이터 삽입: 시스템 파트너 및 기본 설정
-- =====================================================================

-- 시스템 파트너 생성 (관리자용)
INSERT INTO partners (id, name, api_key, is_active, created_by) VALUES
('00000000-0000-0000-0000-000000000000', 'Solo Lite System', 'system-api-key-64-chars-long-for-internal-use-only', TRUE, '00000000-0000-0000-0000-000000000000')
ON CONFLICT (id) DO NOTHING;

-- 기본 권한 정의
INSERT INTO partner_permissions (partner_id, permission_key, is_granted) VALUES
('00000000-0000-0000-0000-000000000000', 'video.upload', TRUE),
('00000000-0000-0000-0000-000000000000', 'video.download', TRUE),
('00000000-0000-0000-0000-000000000000', 'clip.create', TRUE),
('00000000-0000-0000-0000-000000000000', 'thumbnail.generate', TRUE),
('00000000-0000-0000-0000-000000000000', 'api.unlimited', TRUE)
ON CONFLICT (partner_id, permission_key) DO NOTHING;

-- 기본 설정값 정의
INSERT INTO partner_settings (partner_id, setting_key, setting_value) VALUES
('00000000-0000-0000-0000-000000000000', 'max_video_duration_minutes', '120'),
('00000000-0000-0000-0000-000000000000', 'allowed_formats', '["mp4", "webm", "avi", "mov"]'),
('00000000-0000-0000-0000-000000000000', 'auto_thumbnail_generation', 'true'),
('00000000-0000-0000-0000-000000000000', 'max_file_size_gb', '10'),
('00000000-0000-0000-0000-000000000000', 'webhook_enabled', 'false')
ON CONFLICT (partner_id, setting_key) DO NOTHING;

-- =====================================================================
-- 유틸리티 함수: 파트너 관련 작업용
-- =====================================================================

-- 파트너 API Key 검증 함수
CREATE OR REPLACE FUNCTION validate_partner_api_key(api_key_param CHAR(64))
RETURNS TABLE(
  partner_id UUID,
  partner_name VARCHAR(255),
  is_active BOOLEAN,
  api_key_expires_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT p.id, p.name, p.is_active, p.api_key_expires_at
  FROM partners p
  WHERE p.api_key = api_key_param
    AND p.deleted_at IS NULL
    AND p.is_active = TRUE
    AND (p.api_key_expires_at IS NULL OR p.api_key_expires_at > CURRENT_TIMESTAMP);
END;
$$ LANGUAGE plpgsql;

-- 파트너 사용량 증가 함수
CREATE OR REPLACE FUNCTION increment_partner_usage(
  partner_id_param UUID,
  video_count_inc INTEGER DEFAULT 0,
  storage_gb_inc DECIMAL DEFAULT 0,
  api_calls_inc INTEGER DEFAULT 0
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO partner_usage (partner_id, month, video_count, storage_gb, api_calls_count)
  VALUES (
    partner_id_param,
    DATE_TRUNC('month', CURRENT_DATE),
    video_count_inc,
    storage_gb_inc,
    api_calls_inc
  )
  ON CONFLICT (partner_id, month)
  DO UPDATE SET
    video_count = partner_usage.video_count + EXCLUDED.video_count,
    storage_gb = partner_usage.storage_gb + EXCLUDED.storage_gb,
    api_calls_count = partner_usage.api_calls_count + EXCLUDED.api_calls_count,
    updated_at = CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 완료 메시지
-- =====================================================================
DO $$
BEGIN
  RAISE NOTICE 'Partner Service 스키마가 성공적으로 생성되었습니다.';
  RAISE NOTICE '생성된 테이블: partners, partner_settings, partner_permissions, partner_usage, partner_audit_logs';
  RAISE NOTICE '생성된 함수: validate_partner_api_key, increment_partner_usage';
  RAISE NOTICE '시스템 파트너 및 기본 설정이 초기화되었습니다.';
END $$;
