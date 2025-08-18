-- partner_service_improved.sql
-- Solo Lite - Partner Service (파트너/기관 관리)
-- 개선 사항: 서비스 공통 권장사항(soft delete, updated_at 자동 갱신 등) 적용 + 상세 주석 추가

-- =====================================================================
-- 확장 및 스키마 생성
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto; -- UUID 생성용 함수
CREATE SCHEMA IF NOT EXISTS partner;     -- partner 서비스 전용 스키마

-- =====================================================================
-- updated_at 자동 갱신 트리거 함수
-- =====================================================================
CREATE OR REPLACE FUNCTION partner.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  -- UPDATE 발생 시 updated_at 필드 자동 갱신
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 파트너 테이블
-- =====================================================================
CREATE TABLE IF NOT EXISTS partner.partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),              -- 파트너 PK
  name VARCHAR(255) NOT NULL,                                 -- 파트너명 (기관/회사명)
  api_key CHAR(64) NOT NULL UNIQUE,                           -- 파트너 API Key (인증용, 고정 길이 64자)
  api_key_expires_at TIMESTAMPTZ,                             -- API Key 만료 시각
  is_active BOOLEAN NOT NULL DEFAULT TRUE,                    -- 활성 여부 (TRUE=사용 가능, FALSE=비활성화)
  created_by UUID,                                            -- 생성자 ID (user/admin UUID)
  updated_by UUID,                                            -- 마지막 수정자 ID
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 생성 시각
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 수정 시각 (트리거로 자동 갱신)
  deleted_at TIMESTAMPTZ                                      -- soft delete 시각(NULL=유효)
);
COMMENT ON TABLE partner.partners IS '파트너(기관/업체) 기본 정보 및 API Key 관리 테이블';

-- =====================================================================
-- updated_at 트리거
-- =====================================================================
DROP TRIGGER IF EXISTS trg_partners_update_timestamp ON partner.partners;
CREATE TRIGGER trg_partners_update_timestamp
BEFORE UPDATE ON partner.partners
FOR EACH ROW
EXECUTE FUNCTION partner.set_updated_at();

-- =====================================================================
-- 인덱스
-- =====================================================================
CREATE INDEX IF NOT EXISTS idx_partner_partners_name 
  ON partner.partners(name);                     -- 이름 검색 최적화
CREATE INDEX IF NOT EXISTS idx_partner_partners_api_key_expires 
  ON partner.partners(api_key_expires_at);       -- API Key 만료일 기반 조회 최적화
CREATE INDEX IF NOT EXISTS idx_partner_partners_is_active 
  ON partner.partners(is_active);                -- 활성/비활성 상태 조회 최적화
