#!/bin/bash

# 서비스별 .env 파일 생성 스크립트 (기존 패턴 기반)
# 사용법: ./gen-env.sh [서비스명]

set -e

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

# 루트 디렉토리로 이동
cd "$(dirname "$0")/.."

# 서비스 목록 (실제 존재하는 서비스만 포함)
SERVICES=(
    "api-gateway:3000:50050:gateway.v1:sololite_gateway_service:postgres"
    "api-bullmq:3001:50051:queue.v1:sololite_queue_service:postgres"
)

# .env 파일 템플릿 생성
create_env_template() {
    local service_name=$1
    local port=$2
    local grpc_url=$3
    local grpc_package=$4
    local db_name=$5
    local db_user=$6
    
    cat << EOF
# Service Configuration
SERVICE_NAME=$service_name
PORT=$port

# Database Configuration (HAProxy + PgBouncer + Patroni)
# HAProxy 엔드포인트 (쓰기 전용)
DB_WRITE_HOST=sl-v60-haproxy-prd-01.db.aisportstv.co.kr
DB_WRITE_PORT=5432

# HAProxy 엔드포인트 (읽기 전용)
DB_READ_HOST=sl-v60-haproxy-prd-02.db.aisportstv.co.kr
DB_READ_PORT=6432

# 데이터베이스 정보 (쓰기용)
DB_NAME=$db_name
DB_USER=$db_user
DB_PASS=Z8tQmV4zYc7xJ2rN_9dLf0aB

# 읽기 전용 복제본 연결 정보 (선택사항)
DB_READ_USER=replicator
DB_READ_PASS=k1Rz7Vd9mXy4p2qS-3nWf6gT

# PgBouncer 인증 사용자 정보
# 슈퍼 유저 (관리용)
PGBOUNCER_SUPER_USER=pgbouncer
PGBOUNCER_SUPER_PASS=PgB0unc3r!@#2025

# 애플리케이션 쓰기 사용자
PGBOUNCER_WRITE_USER=appuser
PGBOUNCER_WRITE_PASS=AppUs3r!@#2025

# 애플리케이션 읽기 사용자
PGBOUNCER_READ_USER=app_ro
PGBOUNCER_READ_PASS=AppR0!@#2025

# PgBouncer 연결 풀 설정
DB_POOL_MIN=2
DB_POOL_MAX=20
DB_POOL_ACQUIRE=30000
DB_POOL_IDLE=10000
DB_STATEMENT_TIMEOUT_MS=30000

# Patroni 클러스터 설정
DB_APPLICATION_NAME=$service_name
DB_CONNECT_TIMEOUT=10000
DB_KEEP_ALIVE=true
DB_LOGGING=true

# Redis Configuration
REDIS_HOST=sl-v60-redis-prd-01.db.aisportstv.co.kr
REDIS_PORT=6379
REDIS_PASSWORD=Tz7#rQ2w!eH9@Lm6^pY4uX8&kB1nJ5c

# gRPC Configuration
GRPC_URL=0.0.0.0:$grpc_url
GRPC_PACKAGE=$grpc_package
GRPC_PROTO_PATH=libs/proto/bullmq-service/bullmq.proto
EOF
}

# 서비스별 .env 파일 생성
create_service_env() {
    local service_info=$1
    IFS=':' read -r service_name port grpc_url grpc_package db_name db_user <<< "$service_info"
    
    local env_file="apps/$service_name/.env"
    
    log_info "Creating .env file for $service_name"
    echo "  - Port: $port"
    echo "  - gRPC URL: 0.0.0.0:$grpc_url"
    echo "  - gRPC Package: $grpc_package"
    echo "  - Database: $db_name"
    echo "  - DB User: $db_user"
    
    # 디렉토리 생성
    mkdir -p "apps/$service_name"
    
    # .env 파일 생성
    create_env_template "$service_name" "$port" "$grpc_url" "$grpc_package" "$db_name" "$db_user" > "$env_file"
    
    if [ -f "$env_file" ]; then
        log_success "Created $env_file"
    else
        log_error "Failed to create $env_file"
        return 1
    fi
}

# 메인 함수
main() {
    log_info "Starting service .env file creation based on existing patterns..."
    echo ""
    
    local success_count=0
    local total_count=${#SERVICES[@]}
    
    for service_info in "${SERVICES[@]}"; do
        if create_service_env "$service_info"; then
            ((success_count++))
        fi
        echo ""
    done
    
    echo "=========================================="
    if [ $success_count -eq $total_count ]; then
        log_success "All service .env files created successfully! ($success_count/$total_count)"
    else
        log_warning "Some service .env files failed to create ($success_count/$total_count)"
    fi
    echo "=========================================="
    
    echo ""
    log_info "Generated .env files follow the existing pattern:"
    echo "- Service Configuration (SERVICE_NAME, PORT)"
    echo "- Database Configuration (DB_NAME, DB_USER, DB_PASS)"
    echo "- gRPC Configuration (GRPC_URL, GRPC_PACKAGE, GRPC_PROTP_PATH)"
    echo ""
}

# 스크립트 실행
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi 