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

# 서비스 목록 (기존 .env 파일 패턴 기반)
SERVICES=(
    "api-admin-service:3001:50051:admin.v1:pochak_admin_service:admin_app"
    "api-auth-service:3002:50052:auth.v1:pochak_auth_service:auth_app"
    "api-basic-service:3003:50053:basic.v1:pochak_basic_service:basic_app"
    "api-camera-service:3004:50054:camera.v1:pochak_camera_service:camera_app"
    "api-fos-controller-service:3005:50055:fos_controller.v1:pochak_fos_controller_service:fos_controller_app"
    "api-fos-worker-service:3006:50056:fos_worker.v1:pochak_fos_worker_service:fos_worker_app"
    "api-media-service:3007:50057:media.v1:pochak_media_service:media_app"
    "api-partner-service:3008:50058:partner.v1:pochak_partner_service:partner_app"
    "api-queue-service:3009:50059:queue.v1:pochak_queue_service:queue_app"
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

# Database Configuration
DB_NAME=$db_name
DB_USER=$db_user
DB_PASS=12345

# gRPC Configuration
GRPC_URL=0.0.0.0:$grpc_url
GRPC_PACKAGE=$grpc_package
GRPC_PROTP_PATH=libs/proto/${grpc_package%.*}.proto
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