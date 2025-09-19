#!/bin/bash

# =====================================================================
# BullMQ Service Enhancement Migration Runner
# Solo Lite - BullMQ 서비스 확장 마이그레이션 실행 스크립트
# =====================================================================

set -e  # 오류 발생 시 스크립트 종료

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

# 환경 변수 설정 (기본값)
DB_HOST=${DATABASE_HOST:-localhost}
DB_PORT=${DATABASE_PORT:-5432}
DB_NAME=${DATABASE_NAME:-sololite}
DB_USER=${DATABASE_USERNAME:-sololite}
DB_PASSWORD=${DATABASE_PASSWORD:-password}

# 스크립트 디렉토리 찾기
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MIGRATION_FILE="$SCRIPT_DIR/migrate-bullmq-enhancements.sql"

# 도움말 출력
show_help() {
    echo "BullMQ Service Enhancement Migration Runner"
    echo ""
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  -h, --host HOST        Database host (default: localhost)"
    echo "  -p, --port PORT        Database port (default: 5432)"
    echo "  -d, --database NAME    Database name (default: sololite)"
    echo "  -u, --user USER        Database user (default: sololite)"
    echo "  -w, --password PASS    Database password (default: password)"
    echo "  --dry-run              Show SQL commands without executing"
    echo "  --backup               Create backup before migration"
    echo "  --help                 Show this help message"
    echo ""
    echo "Environment Variables:"
    echo "  DATABASE_HOST          Database host"
    echo "  DATABASE_PORT          Database port"
    echo "  DATABASE_NAME          Database name"
    echo "  DATABASE_USERNAME      Database username"
    echo "  DATABASE_PASSWORD      Database password"
    echo ""
    echo "Examples:"
    echo "  $0                                    # Use default settings"
    echo "  $0 -h db.example.com -d bullmq_service # Custom database"
    echo "  $0 --dry-run                          # Preview migration"
    echo "  $0 --backup                           # Backup before migration"
}

# 명령행 인수 파싱
DRY_RUN=false
CREATE_BACKUP=false

while [[ $# -gt 0 ]]; do
    case $1 in
        -h|--host)
            DB_HOST="$2"
            shift 2
            ;;
        -p|--port)
            DB_PORT="$2"
            shift 2
            ;;
        -d|--database)
            DB_NAME="$2"
            shift 2
            ;;
        -u|--user)
            DB_USER="$2"
            shift 2
            ;;
        -w|--password)
            DB_PASSWORD="$2"
            shift 2
            ;;
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        --backup)
            CREATE_BACKUP=true
            shift
            ;;
        --help)
            show_help
            exit 0
            ;;
        *)
            log_error "Unknown option: $1"
            show_help
            exit 1
            ;;
    esac
done

# 마이그레이션 파일 존재 확인
if [[ ! -f "$MIGRATION_FILE" ]]; then
    log_error "Migration file not found: $MIGRATION_FILE"
    exit 1
fi

# 데이터베이스 연결 테스트
test_connection() {
    log_info "Testing database connection..."
    
    if command -v psql >/dev/null 2>&1; then
        PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" >/dev/null 2>&1
        if [[ $? -eq 0 ]]; then
            log_success "Database connection successful"
        else
            log_error "Database connection failed"
            exit 1
        fi
    else
        log_warning "psql command not found. Skipping connection test."
    fi
}

# 백업 생성
create_backup() {
    local backup_file="backup_bullmq_$(date +%Y%m%d_%H%M%S).sql"
    log_info "Creating database backup: $backup_file"
    
    if command -v pg_dump >/dev/null 2>&1; then
        PGPASSWORD="$DB_PASSWORD" pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" > "$backup_file"
        if [[ $? -eq 0 ]]; then
            log_success "Backup created successfully: $backup_file"
        else
            log_error "Backup creation failed"
            exit 1
        fi
    else
        log_warning "pg_dump command not found. Skipping backup creation."
    fi
}

# 마이그레이션 실행
run_migration() {
    log_info "Starting BullMQ Service Enhancement Migration..."
    log_info "Database: $DB_HOST:$DB_PORT/$DB_NAME"
    log_info "User: $DB_USER"
    
    if [[ "$DRY_RUN" == "true" ]]; then
        log_warning "DRY RUN MODE - No changes will be made"
        echo ""
        echo "Migration SQL Preview:"
        echo "====================="
        cat "$MIGRATION_FILE"
        echo ""
        log_info "Dry run completed"
    else
        log_info "Executing migration..."
        
        if command -v psql >/dev/null 2>&1; then
            PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$MIGRATION_FILE"
            if [[ $? -eq 0 ]]; then
                log_success "Migration completed successfully!"
            else
                log_error "Migration failed!"
                exit 1
            fi
        else
            log_error "psql command not found. Cannot execute migration."
            exit 1
        fi
    fi
}

# 롤백 스크립트 생성
create_rollback_script() {
    local rollback_file="rollback_bullmq_$(date +%Y%m%d_%H%M%S).sql"
    
    cat > "$rollback_file" << 'EOF'
-- BullMQ Service Enhancement Rollback Script
-- 이 스크립트는 마이그레이션을 롤백합니다.

-- 트리거 제거
DROP TRIGGER IF EXISTS trg_update_job_progress ON recording_reservations;
DROP TRIGGER IF EXISTS trg_update_daily_stats ON recording_reservations;

-- 함수 제거
DROP FUNCTION IF EXISTS update_job_progress();
DROP FUNCTION IF EXISTS update_daily_queue_statistics();

-- 테이블 제거 (데이터 손실 주의!)
DROP TABLE IF EXISTS queue_statistics CASCADE;
DROP TABLE IF EXISTS job_metadata CASCADE;
DROP TABLE IF EXISTS queue_settings CASCADE;

-- 인덱스 제거
DROP INDEX IF EXISTS idx_queue_statistics_queue_date;
DROP INDEX IF EXISTS idx_queue_statistics_date;
DROP INDEX IF EXISTS idx_job_metadata_job_id;
DROP INDEX IF EXISTS idx_job_metadata_reservation_id;
DROP INDEX IF EXISTS idx_job_metadata_queue_name;
DROP INDEX IF EXISTS idx_job_metadata_job_type;
DROP INDEX IF EXISTS idx_job_metadata_priority;
DROP INDEX IF EXISTS idx_job_metadata_deleted;
DROP INDEX IF EXISTS idx_queue_settings_queue_name;
DROP INDEX IF EXISTS idx_queue_settings_deleted;

SELECT 'BullMQ Service Enhancement Rollback Completed' as status;
EOF

    log_info "Rollback script created: $rollback_file"
}

# 메인 실행
main() {
    echo "=========================================="
    echo "BullMQ Service Enhancement Migration"
    echo "=========================================="
    echo ""
    
    # 연결 테스트
    test_connection
    
    # 백업 생성 (요청된 경우)
    if [[ "$CREATE_BACKUP" == "true" ]]; then
        create_backup
    fi
    
    # 마이그레이션 실행
    run_migration
    
    # 롤백 스크립트 생성
    create_rollback_script
    
    echo ""
    log_success "Migration process completed!"
    echo ""
    echo "Next steps:"
    echo "1. Restart your BullMQ service"
    echo "2. Verify the new API endpoints are working"
    echo "3. Monitor the queue statistics"
    echo ""
}

# 스크립트 실행
main "$@"
