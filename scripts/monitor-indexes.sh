#!/bin/bash

# ============================================================================
# SoloLite Backend 인덱스 성능 모니터링 스크립트
# 작성일: 2025년 1월 1일
# 목적: 생성된 인덱스의 사용률 및 성능 모니터링
# ============================================================================

set -e

# 색상 코드 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 로그 함수
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 데이터베이스 연결 정보
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-sololite}
DB_USER=${DB_USER:-postgres}

echo "============================================================================"
echo "🔍 SoloLite Backend 인덱스 성능 모니터링"
echo "============================================================================"
echo ""

# 1. 인덱스 사용률 통계
log_info "1. 인덱스 사용률 통계"
echo "============================================================================"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" << EOF
SELECT 
  schemaname as "스키마",
  tablename as "테이블",
  indexname as "인덱스명",
  idx_scan as "스캔횟수",
  idx_tup_read as "읽은튜플",
  idx_tup_fetch as "가져온튜플",
  CASE 
    WHEN idx_scan = 0 THEN '🔴 미사용'
    WHEN idx_scan < 10 THEN '🟡 저사용'
    WHEN idx_scan < 100 THEN '🟢 보통'
    ELSE '🔥 고사용'
  END as "사용상태"
FROM pg_stat_user_indexes 
WHERE schemaname IN ('auth', 'camera', 'files', 'bullmq_service', 'wza_monitor_service')
  AND indexname LIKE 'idx_%'
ORDER BY idx_scan DESC;
EOF
echo ""

# 2. 인덱스 크기 통계
log_info "2. 인덱스 크기 통계"
echo "============================================================================"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" << EOF
SELECT 
  schemaname as "스키마",
  tablename as "테이블",
  indexname as "인덱스명",
  pg_size_pretty(pg_relation_size(indexrelid)) as "인덱스크기",
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) as "테이블크기",
  ROUND(
    (pg_relation_size(indexrelid)::numeric / pg_relation_size(schemaname||'.'||tablename)) * 100, 
    2
  ) as "인덱스비율%"
FROM pg_stat_user_indexes 
WHERE schemaname IN ('auth', 'camera', 'files', 'bullmq_service', 'wza_monitor_service')
  AND indexname LIKE 'idx_%'
ORDER BY pg_relation_size(indexrelid) DESC;
EOF
echo ""

# 3. 미사용 인덱스 식별
log_info "3. 미사용 인덱스 식별"
echo "============================================================================"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" << EOF
SELECT 
  schemaname as "스키마",
  tablename as "테이블",
  indexname as "미사용인덱스",
  pg_size_pretty(pg_relation_size(indexrelid)) as "크기"
FROM pg_stat_user_indexes 
WHERE idx_scan = 0 
  AND schemaname IN ('auth', 'camera', 'files', 'bullmq_service', 'wza_monitor_service')
  AND indexname LIKE 'idx_%'
ORDER BY pg_relation_size(indexrelid) DESC;
EOF
echo ""

# 4. 테이블별 인덱스 요약
log_info "4. 테이블별 인덱스 요약"
echo "============================================================================"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" << EOF
SELECT 
  schemaname||'.'||tablename as "테이블",
  COUNT(*) as "인덱스수",
  pg_size_pretty(SUM(pg_relation_size(indexrelid))) as "총인덱스크기",
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) as "테이블크기",
  SUM(idx_scan) as "총스캔횟수"
FROM pg_stat_user_indexes 
WHERE schemaname IN ('auth', 'camera', 'files', 'bullmq_service', 'wza_monitor_service')
  AND indexname LIKE 'idx_%'
GROUP BY schemaname, tablename
ORDER BY SUM(pg_relation_size(indexrelid)) DESC;
EOF
echo ""

# 5. 슬로우 쿼리 식별 (실행 중인 쿼리)
log_info "5. 현재 실행 중인 긴 쿼리"
echo "============================================================================"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" << EOF
SELECT 
  pid as "프로세스ID",
  now() - pg_stat_activity.query_start AS "실행시간",
  state as "상태",
  LEFT(query, 100) as "쿼리미리보기"
FROM pg_stat_activity 
WHERE (now() - pg_stat_activity.query_start) > interval '5 seconds'
  AND state != 'idle'
ORDER BY query_start;
EOF
echo ""

# 6. 인덱스 효과성 분석
log_info "6. 인덱스 효과성 분석"
echo "============================================================================"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" << EOF
SELECT 
  schemaname||'.'||tablename as "테이블",
  indexname as "인덱스명",
  idx_scan as "스캔횟수",
  idx_tup_read as "읽은튜플",
  idx_tup_fetch as "가져온튜플",
  CASE 
    WHEN idx_scan = 0 THEN 0
    ELSE ROUND((idx_tup_fetch::numeric / idx_tup_read) * 100, 2)
  END as "효율성%"
FROM pg_stat_user_indexes 
WHERE schemaname IN ('auth', 'camera', 'files', 'bullmq_service', 'wza_monitor_service')
  AND indexname LIKE 'idx_%'
  AND idx_scan > 0
ORDER BY (idx_tup_fetch::numeric / idx_tup_read) DESC;
EOF
echo ""

# 7. PostGIS 인덱스 특별 분석
log_info "7. PostGIS 인덱스 특별 분석"
echo "============================================================================"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" << EOF
SELECT 
  schemaname as "스키마",
  tablename as "테이블",
  indexname as "PostGIS인덱스",
  pg_size_pretty(pg_relation_size(indexrelid)) as "크기",
  idx_scan as "사용횟수"
FROM pg_stat_user_indexes 
WHERE schemaname IN ('auth', 'camera', 'files', 'bullmq_service', 'wza_monitor_service')
  AND indexname LIKE '%location%'
ORDER BY idx_scan DESC;
EOF
echo ""

# 8. 권장사항 출력
log_info "8. 권장사항"
echo "============================================================================"
echo "✅ 정기 모니터링 권장사항:"
echo "   - 주 1회 이 스크립트 실행하여 인덱스 사용률 확인"
echo "   - 미사용 인덱스는 1개월 후 제거 검토"
echo "   - 인덱스 크기가 테이블 크기의 50% 이상이면 최적화 검토"
echo ""
echo "🔧 성능 최적화 팁:"
echo "   - idx_scan이 높은 인덱스는 잘 활용되고 있음"
echo "   - 효율성이 80% 이상인 인덱스는 우수"
echo "   - PostGIS 인덱스는 공간 쿼리 성능 향상에 핵심"
echo ""
echo "📊 추가 모니터링:"
echo "   - pg_stat_statements 확장으로 쿼리 성능 분석"
echo "   - EXPLAIN ANALYZE로 실행 계획 분석"
echo "   - 정기적인 VACUUM ANALYZE 실행"
echo ""

log_success "인덱스 모니터링 완료!"
