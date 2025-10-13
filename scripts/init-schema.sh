#!/bin/bash

# 데이터베이스 초기 스키마 생성 스크립트
# backend/sql/*.ddl.sql 파일들을 사용하여 스키마 생성

set -e

echo "🗄️  데이터베이스 초기 스키마 생성 스크립트"
echo "=========================================="
echo ""

# 스크립트 디렉토리 확인
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")"
SQL_DIR="$BACKEND_DIR/sql"

# SQL 파일 존재 확인
if [ ! -d "$SQL_DIR" ]; then
    echo "❌ SQL 디렉토리를 찾을 수 없습니다: $SQL_DIR"
    exit 1
fi

# .env.local 또는 .env.production 확인
ENV_FILE=""
if [ -f "$BACKEND_DIR/.env.local" ]; then
    ENV_FILE="$BACKEND_DIR/.env.local"
elif [ -f "$BACKEND_DIR/.env.production" ]; then
    ENV_FILE="$BACKEND_DIR/.env.production"
else
    echo "❌ 환경 설정 파일이 없습니다! (.env.local 또는 .env.production)"
    exit 1
fi

echo "📁 환경 파일: $ENV_FILE"
echo "📁 SQL 디렉토리: $SQL_DIR"
echo ""

# 환경 변수 로드
set -a
source "$ENV_FILE"
set +a

# 데이터베이스 연결 정보
DB_HOST="${DB_WRITE_HOST:-localhost}"
DB_PORT="${DB_WRITE_PORT:-5432}"
DB_USER="${DB_USERNAME:-postgres}"
DB_PASS="${DB_PASSWORD:-postgres}"

echo "🔌 데이터베이스 연결 정보:"
echo "   호스트: $DB_HOST:$DB_PORT"
echo "   사용자: $DB_USER"
echo ""

# 데이터베이스와 SQL 파일 매핑
declare -A DB_MAP
DB_MAP["auth_service"]="auth_service.ddl.sql"
DB_MAP["admin_service"]="admin_service.ddl.sql"
DB_MAP["bullmq_service"]="bullmq_service.ddl.sql"
DB_MAP["camera_service"]="camera_service.ddl.sql"
DB_MAP["file_upload_service"]="file_upload_service.ddl.sql"
DB_MAP["partner_service"]="partner_service.ddl.sql"
DB_MAP["saga_service"]="saga_service.ddl.sql"
DB_MAP["wza_service"]="wza_service.ddl.sql"

# SQL 파일 존재 확인
echo "📋 확인할 SQL 파일:"
ALL_FILES_EXIST=true
for db_name in "${!DB_MAP[@]}"; do
    sql_file="${DB_MAP[$db_name]}"
    if [ -f "$SQL_DIR/$sql_file" ]; then
        echo "   ✅ $sql_file"
    else
        echo "   ❌ $sql_file (파일 없음)"
        ALL_FILES_EXIST=false
    fi
done
echo ""

if [ "$ALL_FILES_EXIST" = false ]; then
    echo "❌ 일부 SQL 파일이 존재하지 않습니다."
    exit 1
fi

# 데이터베이스 연결 테스트
echo "🔍 데이터베이스 연결 테스트 중..."
if PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "SELECT 1" > /dev/null 2>&1; then
    echo "✅ 데이터베이스 연결 성공"
else
    echo "❌ 데이터베이스 연결 실패"
    echo "   연결 정보를 확인하세요: $DB_HOST:$DB_PORT (사용자: $DB_USER)"
    exit 1
fi
echo ""

# 경고 메시지
echo "⚠️  경고:"
echo "   이 스크립트는 기존 데이터베이스를 삭제하고 재생성합니다."
echo "   모든 데이터가 손실될 수 있습니다!"
echo ""
read -p "계속하시겠습니까? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ 취소되었습니다."
    exit 0
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🚀 스키마 생성 시작"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# 각 데이터베이스 생성 및 스키마 적용
SUCCESS_COUNT=0
FAIL_COUNT=0

for db_name in "${!DB_MAP[@]}"; do
    sql_file="${DB_MAP[$db_name]}"
    
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "📦 $db_name 처리 중..."
    echo ""
    
    # 기존 데이터베이스 삭제 (연결 종료)
    echo "   🗑️  기존 데이터베이스 삭제 중..."
    PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres > /dev/null 2>&1 <<EOF
SELECT pg_terminate_backend(pg_stat_activity.pid)
FROM pg_stat_activity
WHERE pg_stat_activity.datname = '$db_name'
  AND pid <> pg_backend_pid();
DROP DATABASE IF EXISTS $db_name;
EOF
    
    # 새 데이터베이스 생성
    echo "   🆕 데이터베이스 생성 중..."
    if PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE $db_name;" > /dev/null 2>&1; then
        echo "   ✅ 데이터베이스 생성 완료"
    else
        echo "   ❌ 데이터베이스 생성 실패"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        continue
    fi
    
    # SQL 스키마 적용
    echo "   📄 스키마 적용 중: $sql_file"
    if PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$db_name" -f "$SQL_DIR/$sql_file" > /tmp/${db_name}_init.log 2>&1; then
        echo "   ✅ 스키마 적용 완료"
        SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
    else
        echo "   ❌ 스키마 적용 실패"
        echo "   로그 확인: cat /tmp/${db_name}_init.log"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        
        # 에러 로그 일부 출력
        echo ""
        echo "   에러 내용 (처음 10줄):"
        head -10 /tmp/${db_name}_init.log | sed 's/^/   /'
        echo ""
    fi
    
    echo ""
done

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 스키마 생성 결과"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "   ✅ 성공: $SUCCESS_COUNT"
echo "   ❌ 실패: $FAIL_COUNT"
echo ""

if [ $FAIL_COUNT -eq 0 ]; then
    echo "🎉 모든 데이터베이스 스키마가 성공적으로 생성되었습니다!"
    echo ""
    echo "📝 다음 단계:"
    echo ""
    echo "1. 스키마 확인:"
    echo "   PGPASSWORD='$DB_PASS' psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d auth_service -c '\\dt auth.*'"
    echo ""
    echo "2. 데이터베이스 목록 확인:"
    echo "   PGPASSWORD='$DB_PASS' psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c '\\l'"
    echo ""
    echo "3. 서비스 시작:"
    echo "   pnpm start:dev"
    echo ""
else
    echo "⚠️  일부 데이터베이스 생성에 실패했습니다."
    echo "   로그 파일을 확인하세요: /tmp/*_init.log"
    echo ""
    exit 1
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
