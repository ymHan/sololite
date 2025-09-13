#!/bin/bash

# =====================================================================
# create-service-databases.sh
# Solo Lite - MSA를 위한 서비스별 독립 데이터베이스 생성 스크립트
# =====================================================================

set -e  # 에러 발생 시 스크립트 중단

# 색상 정의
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

# 환경변수 로드
if [ -f .env ]; then
    source .env
    log_info "환경변수 로드 완료"
else
    log_error ".env 파일을 찾을 수 없습니다"
    exit 1
fi

# PostgreSQL 연결 정보
DB_HOST=${DB_WRITE_HOST:-localhost}
DB_PORT=${DB_WRITE_PORT:-5432}
DB_USER=${DB_USER:-postgres}
DB_PASS=${DB_PASS:-password}

# 서비스별 데이터베이스 목록
SERVICES=(
    "auth_db:api-auth-service"
    "bullmq_db:api-bullmq"
    "partner_db:api-partner"
    "media_db:api-media"
    "camera_db:api-camera"
    "wowza_db:api-wowza"
    "admin_db:api-admin"
)

# PostgreSQL 연결 테스트
test_db_connection() {
    log_info "PostgreSQL 연결 테스트 중..."
    
    if PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "SELECT 1;" > /dev/null 2>&1; then
        log_success "PostgreSQL 연결 성공"
        return 0
    else
        log_error "PostgreSQL 연결 실패"
        return 1
    fi
}

# 데이터베이스 생성
create_database() {
    local db_name=$1
    local service_name=$2
    
    log_info "데이터베이스 생성 중: $db_name ($service_name)"
    
    # 데이터베이스 존재 여부 확인
    if PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -lqt | cut -d \| -f 1 | grep -qw $db_name; then
        log_warning "데이터베이스 $db_name이 이미 존재합니다"
        return 0
    fi
    
    # 데이터베이스 생성
    if PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "CREATE DATABASE $db_name;" > /dev/null 2>&1; then
        log_success "데이터베이스 $db_name 생성 완료"
        return 0
    else
        log_error "데이터베이스 $db_name 생성 실패"
        return 1
    fi
}

# 서비스별 사용자 생성
create_service_user() {
    local db_name=$1
    local service_name=$2
    local service_user="${service_name}_user"
    local service_password="${service_name}_pass_$(date +%s)"
    
    log_info "서비스 사용자 생성 중: $service_user"
    
    # 사용자 생성
    PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "
        DO \$\$
        BEGIN
            IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$service_user') THEN
                CREATE ROLE $service_user WITH LOGIN PASSWORD '$service_password';
            END IF;
        END
        \$\$;
    " > /dev/null 2>&1
    
    # 데이터베이스 권한 부여
    PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $db_name -c "
        GRANT ALL PRIVILEGES ON DATABASE $db_name TO $service_user;
        GRANT ALL PRIVILEGES ON SCHEMA public TO $service_user;
        GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO $service_user;
        GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO $service_user;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO $service_user;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO $service_user;
    " > /dev/null 2>&1
    
    log_success "서비스 사용자 $service_user 생성 완료"
    
    # 환경변수 파일에 추가
    echo "" >> .env.services
    echo "# $service_name Database" >> .env.services
    echo "${service_name^^}_DB_NAME=$db_name" >> .env.services
    echo "${service_name^^}_DB_USER=$service_user" >> .env.services
    echo "${service_name^^}_DB_PASS=$service_password" >> .env.services
    echo "${service_name^^}_DB_HOST=$DB_HOST" >> .env.services
    echo "${service_name^^}_DB_PORT=$DB_PORT" >> .env.services
}

# 스키마 적용
apply_schema() {
    local db_name=$1
    local service_name=$2
    local schema_file="sql/${service_name}.sql"
    
    if [ -f "$schema_file" ]; then
        log_info "스키마 적용 중: $schema_file -> $db_name"
        
        if PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $db_name -f "$schema_file" > /dev/null 2>&1; then
            log_success "스키마 적용 완료: $db_name"
        else
            log_error "스키마 적용 실패: $db_name"
            return 1
        fi
    else
        log_warning "스키마 파일을 찾을 수 없습니다: $schema_file"
    fi
}

# 메인 실행 함수
main() {
    log_info "Solo Lite MSA 데이터베이스 생성 시작"
    echo "=========================================="
    
    # 연결 테스트
    if ! test_db_connection; then
        exit 1
    fi
    
    # 서비스별 데이터베이스 생성
    for service_info in "${SERVICES[@]}"; do
        IFS=':' read -r db_name service_name <<< "$service_info"
        
        echo ""
        log_info "처리 중: $service_name -> $db_name"
        echo "------------------------------------------"
        
        # 데이터베이스 생성
        if create_database "$db_name" "$service_name"; then
            # 서비스 사용자 생성
            create_service_user "$db_name" "$service_name"
            
            # 스키마 적용
            apply_schema "$db_name" "$service_name"
        fi
    done
    
    echo ""
    log_success "모든 서비스 데이터베이스 생성 완료!"
    echo "=========================================="
    
    # 생성된 환경변수 파일 정보
    if [ -f .env.services ]; then
        log_info "서비스별 환경변수가 .env.services 파일에 저장되었습니다"
        log_info "각 서비스의 .env 파일에 해당 변수들을 추가하세요"
    fi
    
    # 다음 단계 안내
    echo ""
    log_info "다음 단계:"
    echo "1. 각 서비스의 .env 파일에 DB 연결 정보 추가"
    echo "2. 서비스별 스키마 파일 검토 및 수정"
    echo "3. gRPC 서비스 간 통신 설정"
    echo "4. 통합 테스트 실행"
}

# 스크립트 실행
main "$@"
