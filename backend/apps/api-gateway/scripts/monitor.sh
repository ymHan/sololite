#!/bin/bash

# SoliLite API Gateway 모니터링 스크립트

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 로그 함수
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_debug() {
    echo -e "${BLUE}[DEBUG]${NC} $1"
}

# API Gateway 상태 확인
check_gateway_status() {
    log_info "API Gateway 상태 확인..."
    
    if curl -f http://localhost:3000/health > /dev/null 2>&1; then
        log_info "✅ API Gateway: 정상"
        return 0
    else
        log_error "❌ API Gateway: 비정상"
        return 1
    fi
}

# 서비스 상태 확인
check_services_status() {
    log_info "백엔드 서비스 상태 확인..."
    
    # API Partner 서비스 확인
    if curl -f http://localhost:3001/health > /dev/null 2>&1; then
        log_info "✅ API Partner: 정상"
    else
        log_warn "⚠️  API Partner: 비정상"
    fi
    
    # API BullMQ 서비스 확인
    if curl -f http://localhost:3002/health > /dev/null 2>&1; then
        log_info "✅ API BullMQ: 정상"
    else
        log_warn "⚠️  API BullMQ: 비정상"
    fi
}

# 시스템 리소스 확인
check_system_resources() {
    log_info "시스템 리소스 확인..."
    
    # 메모리 사용량
    MEMORY_USAGE=$(free | grep Mem | awk '{printf "%.1f", $3/$2 * 100.0}')
    if (( $(echo "$MEMORY_USAGE > 80" | bc -l) )); then
        log_warn "⚠️  메모리 사용량: ${MEMORY_USAGE}% (높음)"
    else
        log_info "✅ 메모리 사용량: ${MEMORY_USAGE}%"
    fi
    
    # CPU 사용량
    CPU_USAGE=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | awk -F'%' '{print $1}')
    if (( $(echo "$CPU_USAGE > 80" | bc -l) )); then
        log_warn "⚠️  CPU 사용량: ${CPU_USAGE}% (높음)"
    else
        log_info "✅ CPU 사용량: ${CPU_USAGE}%"
    fi
    
    # 디스크 사용량
    DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
    if [ $DISK_USAGE -gt 80 ]; then
        log_warn "⚠️  디스크 사용량: ${DISK_USAGE}% (높음)"
    else
        log_info "✅ 디스크 사용량: ${DISK_USAGE}%"
    fi
}

# PM2 프로세스 확인
check_pm2_processes() {
    log_info "PM2 프로세스 확인..."
    
    if command -v pm2 > /dev/null 2>&1; then
        pm2 list
    else
        log_warn "PM2가 설치되지 않았습니다."
    fi
}

# 로그 확인
check_logs() {
    log_info "최근 로그 확인..."
    
    if [ -f "/opt/sololite/logs/api-gateway-error.log" ]; then
        ERROR_COUNT=$(tail -100 /opt/sololite/logs/api-gateway-error.log | grep -c "ERROR" || echo "0")
        if [ $ERROR_COUNT -gt 0 ]; then
            log_warn "⚠️  최근 100줄에 ${ERROR_COUNT}개의 에러가 있습니다."
        else
            log_info "✅ 최근 로그에 에러가 없습니다."
        fi
    fi
}

# 네트워크 연결 확인
check_network() {
    log_info "네트워크 연결 확인..."
    
    # 로컬 포트 확인
    if netstat -tlnp | grep :3000 > /dev/null; then
        log_info "✅ 포트 3000: 리스닝 중"
    else
        log_error "❌ 포트 3000: 리스닝하지 않음"
    fi
}

# 메인 함수
main() {
    echo "=========================================="
    echo "SoliLite API Gateway 모니터링"
    echo "시간: $(date)"
    echo "=========================================="
    
    check_gateway_status
    check_services_status
    check_system_resources
    check_network
    check_pm2_processes
    check_logs
    
    echo "=========================================="
    echo "모니터링 완료"
    echo "=========================================="
}

# 스크립트 실행
main "$@"
