-- API 키 테이블 생성 마이그레이션
-- 실행일: 2024-01-XX
-- 설명: API 키 인증 시스템을 위한 테이블 생성

-- =====================================================================
-- ENUM 타입 생성 (이미 존재하는 경우 무시)
-- =====================================================================
DO $$ BEGIN
    CREATE TYPE owner_type AS ENUM ('user', 'partner', 'system', 'service');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================================
-- API 키 테이블 생성
-- =====================================================================
CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- API Key PK
    owner_type owner_type NOT NULL DEFAULT 'user',             -- 소유자 타입
    owner_id UUID,                                             -- 소유자 ID (nullable)
    key_id TEXT NOT NULL UNIQUE,                               -- 공개 키 ID
    key_secret_hash TEXT NOT NULL,                             -- 비밀 키 해시
    name TEXT,                                                 -- API 키 이름/설명
    scopes TEXT[] DEFAULT '{}',                                -- 허용된 스코프 목록
    is_active BOOLEAN NOT NULL DEFAULT TRUE,                   -- 활성 여부
    expires_at TIMESTAMPTZ,                                    -- 만료 시각
    last_used_at TIMESTAMPTZ,                                  -- 마지막 사용 시각
    last_used_ip INET,                                         -- 마지막 사용 IP
    usage_count BIGINT NOT NULL DEFAULT 0,                     -- 사용 횟수
    rate_limit_per_hour INTEGER,                               -- 시간당 요청 제한
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    
    CONSTRAINT chk_api_keys_key_id_format CHECK (key_id ~ '^sk_(live|test)_[A-Za-z0-9_-]{12}$'),
    CONSTRAINT chk_api_keys_usage_count_non_negative CHECK (usage_count >= 0),
    CONSTRAINT chk_api_keys_rate_limit_positive CHECK (rate_limit_per_hour IS NULL OR rate_limit_per_hour > 0)
);

-- 테이블 코멘트
COMMENT ON TABLE api_keys IS 'API Key 관리(내부/서버 간 인증)';
COMMENT ON COLUMN api_keys.owner_type IS '소유자 타입 (user, partner, system, service)';
COMMENT ON COLUMN api_keys.owner_id IS '소유자 ID (UUID, nullable)';
COMMENT ON COLUMN api_keys.key_id IS '공개 키 ID (sk_live_xxxxxxxxxxxx 형식)';
COMMENT ON COLUMN api_keys.key_secret_hash IS '비밀 키 해시 (SHA-256)';
COMMENT ON COLUMN api_keys.name IS 'API 키 이름/설명';
COMMENT ON COLUMN api_keys.scopes IS '허용된 스코프 목록 (*는 모든 권한)';
COMMENT ON COLUMN api_keys.is_active IS '활성 여부';
COMMENT ON COLUMN api_keys.expires_at IS '만료 시각 (NULL이면 만료 없음)';
COMMENT ON COLUMN api_keys.last_used_at IS '마지막 사용 시각';
COMMENT ON COLUMN api_keys.last_used_ip IS '마지막 사용 IP 주소';
COMMENT ON COLUMN api_keys.usage_count IS '총 사용 횟수';
COMMENT ON COLUMN api_keys.rate_limit_per_hour IS '시간당 요청 제한 (NULL이면 제한 없음)';

-- =====================================================================
-- 인덱스 생성
-- =====================================================================

-- 소유자별 조회 최적화
CREATE INDEX IF NOT EXISTS idx_api_keys_owner ON api_keys(owner_type, owner_id) WHERE deleted_at IS NULL;

-- 활성 상태별 조회 최적화
CREATE INDEX IF NOT EXISTS idx_api_keys_is_active ON api_keys(is_active) WHERE deleted_at IS NULL;

-- 만료 시각별 조회 최적화
CREATE INDEX IF NOT EXISTS idx_api_keys_expires ON api_keys(expires_at) WHERE expires_at IS NOT NULL AND deleted_at IS NULL;

-- 마지막 사용 시각별 조회 최적화
CREATE INDEX IF NOT EXISTS idx_api_keys_last_used ON api_keys(last_used_at DESC) WHERE deleted_at IS NULL;

-- 스코프 검색 최적화 (GIN 인덱스)
CREATE INDEX IF NOT EXISTS idx_api_keys_scopes ON api_keys USING GIN(scopes) WHERE scopes IS NOT NULL AND deleted_at IS NULL;

-- 삭제된 레코드 조회 최적화
CREATE INDEX IF NOT EXISTS idx_api_keys_deleted ON api_keys(deleted_at) WHERE deleted_at IS NOT NULL;

-- =====================================================================
-- 트리거 함수 생성 (이미 존재하는 경우 무시)
-- =====================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- =====================================================================
-- 트리거 생성
-- =====================================================================
DROP TRIGGER IF EXISTS trg_api_keys_update ON api_keys;
CREATE TRIGGER trg_api_keys_update
    BEFORE UPDATE ON api_keys
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- =====================================================================
-- API 키 검증 함수 생성
-- =====================================================================
CREATE OR REPLACE FUNCTION validate_api_key(
    p_key_id TEXT,
    p_key_secret_hash TEXT
)
RETURNS TABLE (
    id UUID,
    owner_type owner_type,
    owner_id UUID,
    name TEXT,
    scopes TEXT[],
    is_active BOOLEAN,
    expires_at TIMESTAMPTZ,
    usage_count BIGINT,
    rate_limit_per_hour INTEGER,
    is_valid BOOLEAN,
    error_message TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ak.id,
        ak.owner_type,
        ak.owner_id,
        ak.name,
        ak.scopes,
        ak.is_active,
        ak.expires_at,
        ak.usage_count,
        ak.rate_limit_per_hour,
        CASE 
            WHEN ak.id IS NULL THEN FALSE
            WHEN ak.key_secret_hash != p_key_secret_hash THEN FALSE
            WHEN ak.deleted_at IS NOT NULL THEN FALSE
            WHEN ak.is_active = FALSE THEN FALSE
            WHEN ak.expires_at IS NOT NULL AND ak.expires_at < now() THEN FALSE
            ELSE TRUE
        END as is_valid,
        CASE 
            WHEN ak.id IS NULL THEN 'API key not found'
            WHEN ak.key_secret_hash != p_key_secret_hash THEN 'Invalid API key'
            WHEN ak.deleted_at IS NOT NULL THEN 'API key is deleted'
            WHEN ak.is_active = FALSE THEN 'API key is inactive'
            WHEN ak.expires_at IS NOT NULL AND ak.expires_at < now() THEN 'API key expired'
            ELSE NULL
        END as error_message
    FROM api_keys ak
    WHERE ak.key_id = p_key_id;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- API 키 사용량 업데이트 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION update_api_key_usage(
    p_key_id TEXT,
    p_client_ip INET DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE api_keys 
    SET 
        usage_count = usage_count + 1,
        last_used_at = now(),
        last_used_ip = COALESCE(p_client_ip, last_used_ip),
        updated_at = now()
    WHERE key_id = p_key_id 
      AND deleted_at IS NULL;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- API 키 통계 조회 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION get_api_key_stats(
    p_owner_type owner_type DEFAULT NULL,
    p_owner_id UUID DEFAULT NULL,
    p_start_date TIMESTAMPTZ DEFAULT NULL,
    p_end_date TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
    total_keys BIGINT,
    active_keys BIGINT,
    expired_keys BIGINT,
    total_usage BIGINT,
    avg_usage_per_key NUMERIC,
    top_used_keys JSONB
) AS $$
BEGIN
    RETURN QUERY
    WITH stats AS (
        SELECT 
            COUNT(*) as total_count,
            COUNT(*) FILTER (WHERE is_active = TRUE AND deleted_at IS NULL) as active_count,
            COUNT(*) FILTER (WHERE expires_at IS NOT NULL AND expires_at < now() AND deleted_at IS NULL) as expired_count,
            COALESCE(SUM(usage_count), 0) as total_usage,
            COALESCE(AVG(usage_count), 0) as avg_usage
        FROM api_keys
        WHERE 
            (p_owner_type IS NULL OR owner_type = p_owner_type)
            AND (p_owner_id IS NULL OR owner_id = p_owner_id)
            AND (p_start_date IS NULL OR created_at >= p_start_date)
            AND (p_end_date IS NULL OR created_at <= p_end_date)
    ),
    top_keys AS (
        SELECT jsonb_agg(
            jsonb_build_object(
                'key_id', key_id,
                'name', name,
                'usage_count', usage_count,
                'last_used_at', last_used_at
            ) ORDER BY usage_count DESC
        ) as top_keys_json
        FROM (
            SELECT key_id, name, usage_count, last_used_at
            FROM api_keys
            WHERE 
                (p_owner_type IS NULL OR owner_type = p_owner_type)
                AND (p_owner_id IS NULL OR owner_id = p_owner_id)
                AND (p_start_date IS NULL OR created_at >= p_start_date)
                AND (p_end_date IS NULL OR created_at <= p_end_date)
                AND deleted_at IS NULL
            ORDER BY usage_count DESC
            LIMIT 10
        ) top_10
    )
    SELECT 
        stats.total_count,
        stats.active_count,
        stats.expired_count,
        stats.total_usage,
        stats.avg_usage,
        COALESCE(top_keys.top_keys_json, '[]'::jsonb)
    FROM stats, top_keys;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 샘플 데이터 삽입 (개발 환경용)
-- =====================================================================
-- 주의: 프로덕션 환경에서는 이 부분을 제거하거나 주석 처리하세요

-- 시스템용 기본 API 키 생성 (개발/테스트용)
INSERT INTO api_keys (
    owner_type,
    owner_id,
    key_id,
    key_secret_hash,
    name,
    scopes,
    is_active,
    expires_at
) VALUES (
    'system',
    NULL,
    'sk_live_dev_system',
    'dev_system_hash_placeholder', -- 실제로는 SHA-256 해시여야 함
    'Development System Key',
    ARRAY['*'],
    TRUE,
    NULL
) ON CONFLICT (key_id) DO NOTHING;

-- =====================================================================
-- 마이그레이션 완료 로그
-- =====================================================================
DO $$
BEGIN
    RAISE NOTICE 'API Keys table migration completed successfully';
    RAISE NOTICE 'Created table: api_keys';
    RAISE NOTICE 'Created indexes: 6 indexes for performance optimization';
    RAISE NOTICE 'Created functions: validate_api_key, update_api_key_usage, get_api_key_stats';
    RAISE NOTICE 'Created triggers: trg_api_keys_update for automatic updated_at';
    RAISE NOTICE 'Inserted sample data: 1 system key for development';
END $$;
