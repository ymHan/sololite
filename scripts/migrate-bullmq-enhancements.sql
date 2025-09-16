-- =====================================================================
-- BullMQ Service Enhancement Migration Script
-- Solo Lite - BullMQ 서비스 확장 마이그레이션
-- =====================================================================
-- 
-- 이 스크립트는 기존 bullmq_service.sql에 추가된 새로운 테이블들을
-- 기존 데이터베이스에 적용하기 위한 마이그레이션 스크립트입니다.
--
-- 실행 전 주의사항:
-- 1. 데이터베이스 백업을 먼저 수행하세요
-- 2. 프로덕션 환경에서는 점검 시간에 실행하세요
-- 3. 각 단계별로 결과를 확인하세요
--
-- =====================================================================

-- 마이그레이션 시작 로그
DO $$
BEGIN
  RAISE NOTICE 'BullMQ Service Enhancement Migration Started at %', NOW();
END$$;

-- =====================================================================
-- 1. 큐 설정 테이블 생성
-- =====================================================================
DO $$
BEGIN
  RAISE NOTICE 'Creating queue_settings table...';
END$$;

CREATE TABLE IF NOT EXISTS queue_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 설정 PK
  queue_name VARCHAR(100) NOT NULL UNIQUE,                   -- 큐 이름 (예: 'recording')
  max_concurrency INTEGER NOT NULL DEFAULT 1,                -- 최대 동시 작업 수
  retry_attempts INTEGER NOT NULL DEFAULT 3,                 -- 재시도 횟수
  retry_delay_ms INTEGER NOT NULL DEFAULT 2000,              -- 재시도 지연 시간(ms)
  remove_on_complete INTEGER NOT NULL DEFAULT 100,           -- 완료된 작업 보관 개수
  remove_on_fail INTEGER NOT NULL DEFAULT 50,                -- 실패한 작업 보관 개수
  is_active BOOLEAN NOT NULL DEFAULT true,                   -- 활성화 여부
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE queue_settings IS 'BullMQ 큐별 설정 관리';

-- 트리거 및 인덱스 생성
CREATE TRIGGER trg_queue_settings_update
BEFORE UPDATE ON queue_settings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_queue_settings_queue_name ON queue_settings(queue_name);
CREATE INDEX IF NOT EXISTS idx_queue_settings_deleted ON queue_settings(deleted_at);

-- 기본 큐 설정 삽입
INSERT INTO queue_settings (queue_name, max_concurrency, retry_attempts, retry_delay_ms, remove_on_complete, remove_on_fail)
VALUES ('recording', 5, 3, 2000, 100, 50)
ON CONFLICT (queue_name) DO NOTHING;

DO $$
BEGIN
  RAISE NOTICE 'queue_settings table created successfully';
END$$;

-- =====================================================================
-- 2. 작업 메타데이터 테이블 생성
-- =====================================================================
DO $$
BEGIN
  RAISE NOTICE 'Creating job_metadata table...';
END$$;

CREATE TABLE IF NOT EXISTS job_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 메타데이터 PK
  job_id VARCHAR(100) NOT NULL UNIQUE,                       -- BullMQ Job ID
  reservation_id UUID NOT NULL,                              -- 예약 FK
  queue_name VARCHAR(100) NOT NULL,                          -- 큐 이름
  job_type VARCHAR(50) NOT NULL DEFAULT 'recording',         -- 작업 타입
  priority INTEGER NOT NULL DEFAULT 0,                       -- 우선순위 (높을수록 우선)
  delay_ms INTEGER NOT NULL DEFAULT 0,                       -- 지연 시간(ms)
  job_data JSONB NOT NULL DEFAULT '{}',                      -- 작업 데이터
  progress INTEGER NOT NULL DEFAULT 0,                       -- 진행률 (0-100)
  result_data JSONB,                                          -- 결과 데이터
  error_data JSONB,                                           -- 오류 데이터
  started_at TIMESTAMPTZ,                                    -- 시작 시각
  completed_at TIMESTAMPTZ,                                   -- 완료 시각
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE job_metadata IS 'BullMQ 작업 메타데이터 및 확장 정보';

-- 트리거 및 인덱스 생성
CREATE TRIGGER trg_job_metadata_update
BEFORE UPDATE ON job_metadata
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- FK 제약조건
ALTER TABLE job_metadata
ADD CONSTRAINT fk_job_metadata_reservation_id
FOREIGN KEY (reservation_id) REFERENCES recording_reservations(id) ON DELETE CASCADE;

-- 인덱스 최적화
CREATE INDEX IF NOT EXISTS idx_job_metadata_job_id ON job_metadata(job_id);
CREATE INDEX IF NOT EXISTS idx_job_metadata_reservation_id ON job_metadata(reservation_id);
CREATE INDEX IF NOT EXISTS idx_job_metadata_queue_name ON job_metadata(queue_name);
CREATE INDEX IF NOT EXISTS idx_job_metadata_job_type ON job_metadata(job_type);
CREATE INDEX IF NOT EXISTS idx_job_metadata_priority ON job_metadata(priority DESC);
CREATE INDEX IF NOT EXISTS idx_job_metadata_deleted ON job_metadata(deleted_at);

DO $$
BEGIN
  RAISE NOTICE 'job_metadata table created successfully';
END$$;

-- =====================================================================
-- 3. 큐 통계 테이블 생성
-- =====================================================================
DO $$
BEGIN
  RAISE NOTICE 'Creating queue_statistics table...';
END$$;

CREATE TABLE IF NOT EXISTS queue_statistics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),             -- 통계 PK
  queue_name VARCHAR(100) NOT NULL,                          -- 큐 이름
  date DATE NOT NULL DEFAULT CURRENT_DATE,                   -- 통계 날짜
  total_jobs INTEGER NOT NULL DEFAULT 0,                     -- 총 작업 수
  completed_jobs INTEGER NOT NULL DEFAULT 0,                  -- 완료된 작업 수
  failed_jobs INTEGER NOT NULL DEFAULT 0,                    -- 실패한 작업 수
  cancelled_jobs INTEGER NOT NULL DEFAULT 0,                  -- 취소된 작업 수
  avg_processing_time_ms INTEGER NOT NULL DEFAULT 0,          -- 평균 처리 시간(ms)
  max_processing_time_ms INTEGER NOT NULL DEFAULT 0,          -- 최대 처리 시간(ms)
  min_processing_time_ms INTEGER NOT NULL DEFAULT 0,          -- 최소 처리 시간(ms)
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(queue_name, date)
);

COMMENT ON TABLE queue_statistics IS '큐별 일일 통계 (성능 모니터링)';

-- 트리거 및 인덱스 생성
CREATE TRIGGER trg_queue_statistics_update
BEFORE UPDATE ON queue_statistics
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_queue_statistics_queue_date ON queue_statistics(queue_name, date DESC);
CREATE INDEX IF NOT EXISTS idx_queue_statistics_date ON queue_statistics(date DESC);

DO $$
BEGIN
  RAISE NOTICE 'queue_statistics table created successfully';
END$$;

-- =====================================================================
-- 4. 작업 진행률 업데이트 함수 생성
-- =====================================================================
DO $$
BEGIN
  RAISE NOTICE 'Creating update_job_progress function...';
END$$;

CREATE OR REPLACE FUNCTION update_job_progress()
RETURNS TRIGGER AS $$
BEGIN
  -- 작업 메타데이터의 진행률 업데이트
  IF NEW.job_id IS NOT NULL THEN
    UPDATE job_metadata 
    SET progress = CASE 
      WHEN NEW.status = 'waiting' THEN 0
      WHEN NEW.status = 'queued' THEN 10
      WHEN NEW.status = 'processing' THEN 50
      WHEN NEW.status = 'completed' THEN 100
      WHEN NEW.status = 'failed' THEN 0
      WHEN NEW.status = 'cancelled' THEN 0
      ELSE progress
    END,
    started_at = CASE 
      WHEN NEW.status = 'processing' AND OLD.status != 'processing' THEN CURRENT_TIMESTAMP
      ELSE started_at
    END,
    completed_at = CASE 
      WHEN NEW.status IN ('completed', 'failed', 'cancelled') AND OLD.status NOT IN ('completed', 'failed', 'cancelled') THEN CURRENT_TIMESTAMP
      ELSE completed_at
    END
    WHERE job_id = NEW.job_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거 생성
DROP TRIGGER IF EXISTS trg_update_job_progress ON recording_reservations;
CREATE TRIGGER trg_update_job_progress
AFTER UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION update_job_progress();

DO $$
BEGIN
  RAISE NOTICE 'update_job_progress function created successfully';
END$$;

-- =====================================================================
-- 5. 통계 집계 함수 생성
-- =====================================================================
DO $$
BEGIN
  RAISE NOTICE 'Creating update_daily_queue_statistics function...';
END$$;

CREATE OR REPLACE FUNCTION update_daily_queue_statistics()
RETURNS TRIGGER AS $$
DECLARE
  stat_date DATE := CURRENT_DATE;
BEGIN
  -- 해당 큐의 오늘 통계 업데이트
  INSERT INTO queue_statistics (
    queue_name, date, total_jobs, completed_jobs, failed_jobs, cancelled_jobs
  )
  VALUES (
    'recording', stat_date, 1, 
    CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
    CASE WHEN NEW.status = 'failed' THEN 1 ELSE 0 END,
    CASE WHEN NEW.status = 'cancelled' THEN 1 ELSE 0 END
  )
  ON CONFLICT (queue_name, date) 
  DO UPDATE SET
    total_jobs = queue_statistics.total_jobs + 1,
    completed_jobs = queue_statistics.completed_jobs + 
      CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
    failed_jobs = queue_statistics.failed_jobs + 
      CASE WHEN NEW.status = 'failed' THEN 1 ELSE 0 END,
    cancelled_jobs = queue_statistics.cancelled_jobs + 
      CASE WHEN NEW.status = 'cancelled' THEN 1 ELSE 0 END,
    updated_at = CURRENT_TIMESTAMP;
    
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거 생성
DROP TRIGGER IF EXISTS trg_update_daily_stats ON recording_reservations;
CREATE TRIGGER trg_update_daily_stats
AFTER UPDATE ON recording_reservations
FOR EACH ROW
EXECUTE FUNCTION update_daily_queue_statistics();

DO $$
BEGIN
  RAISE NOTICE 'update_daily_queue_statistics function created successfully';
END$$;

-- =====================================================================
-- 6. 기존 데이터 마이그레이션 (선택사항)
-- =====================================================================
DO $$
BEGIN
  RAISE NOTICE 'Starting data migration for existing reservations...';
END$$;

-- 기존 예약 데이터가 있다면 job_metadata 생성
INSERT INTO job_metadata (
  job_id, 
  reservation_id, 
  queue_name, 
  job_type, 
  progress,
  started_at,
  completed_at
)
SELECT 
  COALESCE(job_id, 'legacy-' || id::text) as job_id,
  id as reservation_id,
  'recording' as queue_name,
  'recording' as job_type,
  CASE 
    WHEN status = 'waiting' THEN 0
    WHEN status = 'queued' THEN 10
    WHEN status = 'processing' THEN 50
    WHEN status = 'completed' THEN 100
    WHEN status = 'failed' THEN 0
    WHEN status = 'cancelled' THEN 0
    ELSE 0
  END as progress,
  CASE WHEN status = 'processing' THEN created_at ELSE NULL END as started_at,
  CASE WHEN status IN ('completed', 'failed', 'cancelled') THEN updated_at ELSE NULL END as completed_at
FROM recording_reservations 
WHERE deleted_at IS NULL
ON CONFLICT (job_id) DO NOTHING;

DO $$
BEGIN
  RAISE NOTICE 'Data migration completed';
END$$;

-- =====================================================================
-- 7. 마이그레이션 완료 검증
-- =====================================================================
DO $$
DECLARE
  queue_settings_count INTEGER;
  job_metadata_count INTEGER;
  queue_statistics_count INTEGER;
BEGIN
  -- 테이블 존재 확인
  SELECT COUNT(*) INTO queue_settings_count FROM queue_settings;
  SELECT COUNT(*) INTO job_metadata_count FROM job_metadata;
  SELECT COUNT(*) INTO queue_statistics_count FROM queue_statistics;
  
  RAISE NOTICE 'Migration verification:';
  RAISE NOTICE '- queue_settings records: %', queue_settings_count;
  RAISE NOTICE '- job_metadata records: %', job_metadata_count;
  RAISE NOTICE '- queue_statistics records: %', queue_statistics_count;
  
  -- 함수 존재 확인
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_job_progress') THEN
    RAISE NOTICE '- update_job_progress function: EXISTS';
  ELSE
    RAISE NOTICE '- update_job_progress function: MISSING';
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_daily_queue_statistics') THEN
    RAISE NOTICE '- update_daily_queue_statistics function: EXISTS';
  ELSE
    RAISE NOTICE '- update_daily_queue_statistics function: MISSING';
  END IF;
  
  RAISE NOTICE 'BullMQ Service Enhancement Migration Completed Successfully at %', NOW();
END$$;

-- =====================================================================
-- 마이그레이션 완료
-- =====================================================================
