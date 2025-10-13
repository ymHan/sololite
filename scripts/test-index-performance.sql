-- ============================================================================
-- SoloLite Backend 인덱스 성능 테스트 스크립트
-- 작성일: 2025년 1월 1일
-- 목적: 생성된 인덱스의 성능 효과 검증
-- ============================================================================

-- 테스트 전 설정
\timing on
SET enable_seqscan = off;  -- 순차 스캔 비활성화하여 인덱스 사용 강제

-- ============================================================================
-- 1. 위치 기반 쿼리 성능 테스트
-- ============================================================================

\echo '📍 위치 기반 쿼리 성능 테스트'
\echo '============================================================================'

-- 테스트 쿼리 1: 반경 검색 (PostGIS 인덱스 테스트)
\echo '테스트 1: 반경 검색 (100m 이내 디바이스 조회)'
EXPLAIN (ANALYZE, BUFFERS) 
SELECT id, partner_id, camera_key, latitude, longitude,
       ST_Distance(ST_Point(longitude, latitude), ST_Point(127.0276, 37.4979)) as distance
FROM camera.devices 
WHERE ST_DWithin(
  ST_Point(longitude, latitude), 
  ST_Point(127.0276, 37.4979), 
  100
) 
AND longitude IS NOT NULL AND latitude IS NOT NULL;

-- 테스트 쿼리 2: 파트너별 위치 검색
\echo ''
\echo '테스트 2: 파트너별 위치 검색'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, camera_key, latitude, longitude
FROM camera.devices 
WHERE partner_id = 'test-partner-1'
  AND longitude IS NOT NULL 
  AND latitude IS NOT NULL
  AND status = 'ACTIVE';

-- ============================================================================
-- 2. 텍스트 검색 성능 테스트
-- ============================================================================

\echo ''
\echo '🔍 텍스트 검색 성능 테스트'
\echo '============================================================================'

-- 테스트 쿼리 3: 파일 Full-text search
\echo '테스트 3: 파일 Full-text search (test 키워드)'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, original_name, description, file_type
FROM files.file_metadata 
WHERE to_tsvector('english', 
    COALESCE(original_name, '') || ' ' || 
    COALESCE(description, '') || ' ' ||
    COALESCE(stored_name, '')
) @@ plainto_tsquery('english', 'test');

-- 테스트 쿼리 4: 사용자 이메일 검색
\echo ''
\echo '테스트 4: 사용자 이메일 Full-text search'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email, status
FROM auth.users 
WHERE to_tsvector('english', email) @@ plainto_tsquery('english', 'test')
  AND deleted_at IS NULL;

-- ============================================================================
-- 3. 태그 검색 성능 테스트
-- ============================================================================

\echo ''
\echo '🏷️ 태그 검색 성능 테스트'
\echo '============================================================================'

-- 테스트 쿼리 5: 파일 태그 검색
\echo '테스트 5: 파일 태그 검색 (tag1 포함)'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, original_name, tags, file_type
FROM files.file_metadata 
WHERE 'tag1' = ANY(tags);

-- 테스트 쿼리 6: 디바이스 태그 검색
\echo ''
\echo '테스트 6: 디바이스 태그 검색'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, camera_key, tags, status
FROM camera.devices 
WHERE 'indoor' = ANY(tags)
  AND status = 'ACTIVE';

-- ============================================================================
-- 4. 복합 쿼리 성능 테스트
-- ============================================================================

\echo ''
\echo '🔗 복합 쿼리 성능 테스트'
\echo '============================================================================'

-- 테스트 쿼리 7: 예약 중복 검사
\echo '테스트 7: 예약 중복 검사 쿼리'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, channel_key, start_time, end_time, status
FROM bullmq_service.recording_reservations 
WHERE channel_key = 'test-channel'
  AND (start_time < '2024-12-31 12:00:00' AND end_time > '2024-12-31 10:00:00')
  AND status NOT IN ('CANCELLED', 'FAILED');

-- 테스트 쿼리 8: 사용자 세션 조회
\echo ''
\echo '테스트 8: 사용자 활성 세션 조회'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, user_id, expires_at, created_at
FROM auth.user_sessions 
WHERE user_id = 'test-user-id'
  AND expires_at > NOW()
  AND deleted_at IS NULL;

-- ============================================================================
-- 5. 시계열 데이터 성능 테스트
-- ============================================================================

\echo ''
\echo '📊 시계열 데이터 성능 테스트'
\echo '============================================================================'

-- 테스트 쿼리 9: 메트릭 시계열 조회
\echo '테스트 9: 서버별 최근 메트릭 조회'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, server_id, type, value, timestamp
FROM wza_monitor_service.metrics 
WHERE server_id = 'test-server-id'
  AND timestamp >= NOW() - INTERVAL '1 hour'
ORDER BY timestamp DESC
LIMIT 100;

-- 테스트 쿼리 10: 메트릭 타입별 조회
\echo ''
\echo '테스트 10: 메트릭 타입별 조회'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, server_id, type, AVG(value) as avg_value, MAX(timestamp) as latest
FROM wza_monitor_service.metrics 
WHERE type = 'CPU_USAGE'
  AND timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY id, server_id, type;

-- ============================================================================
-- 6. 파일 접근 로그 성능 테스트
-- ============================================================================

\echo ''
\echo '📁 파일 접근 로그 성능 테스트'
\echo '============================================================================'

-- 테스트 쿼리 11: 사용자별 파일 접근 이력
\echo '테스트 11: 사용자별 파일 접근 이력'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, user_id, file_id, action, created_at
FROM files.file_access_logs 
WHERE user_id = 'test-user-id'
ORDER BY created_at DESC
LIMIT 50;

-- ============================================================================
-- 7. 성능 비교 테스트 (인덱스 ON vs OFF)
-- ============================================================================

\echo ''
\echo '⚡ 성능 비교 테스트'
\echo '============================================================================'

-- 인덱스 사용 쿼리
\echo '인덱스 사용 쿼리 (enable_seqscan = off):'
SET enable_seqscan = off;
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email, status
FROM auth.users 
WHERE email ILIKE '%test%'
  AND deleted_at IS NULL;

-- 순차 스캔 쿼리 (비교용)
\echo ''
\echo '순차 스캔 쿼리 (enable_seqscan = on):'
SET enable_seqscan = on;
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email, status
FROM auth.users 
WHERE email ILIKE '%test%'
  AND deleted_at IS NULL;

-- ============================================================================
-- 8. 인덱스 사용 통계 확인
-- ============================================================================

\echo ''
\echo '📈 인덱스 사용 통계'
\echo '============================================================================'

-- 테스트 후 인덱스 사용 통계
SELECT 
  schemaname as "스키마",
  tablename as "테이블",
  indexname as "인덱스명",
  idx_scan as "스캔횟수",
  idx_tup_read as "읽은튜플",
  idx_tup_fetch as "가져온튜플"
FROM pg_stat_user_indexes 
WHERE schemaname IN ('auth', 'camera', 'files', 'bullmq_service', 'wza_monitor_service')
  AND indexname LIKE 'idx_%'
  AND idx_scan > 0
ORDER BY idx_scan DESC
LIMIT 10;

-- ============================================================================
-- 테스트 완료
-- ============================================================================

\echo ''
\echo '✅ 인덱스 성능 테스트 완료!'
\echo '============================================================================'
\echo '주요 확인 사항:'
\echo '1. Execution Time: 쿼리 실행 시간 (ms)'
\echo '2. Planning Time: 쿼리 계획 시간 (ms)'
\echo '3. Index Scan: 인덱스 스캔 사용 여부'
\echo '4. Buffer Hit Ratio: 버퍼 히트율 (100%에 가까울수록 좋음)'
\echo '5. Rows: 처리된 행 수'
\echo ''
\echo '성능 향상이 확인되면 인덱스가 올바르게 작동하고 있습니다!'
