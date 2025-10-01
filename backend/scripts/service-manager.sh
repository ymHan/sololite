#!/bin/bash
# SoloLite 서비스 관리 스크립트
# 사용법: ./service-manager.sh [start|stop|restart|status] [dev|prod]

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 함수 정의
show_usage() {
    echo -e "${BLUE}SoloLite 서비스 관리 스크립트${NC}"
    echo ""
    echo "사용법: $0 [명령] [모드]"
    echo ""
    echo "명령:"
    echo "  start     - 서비스 시작"
    echo "  stop      - 서비스 중지"
    echo "  restart   - 서비스 재시작"
    echo "  status    - 서비스 상태 확인"
    echo "  health    - 서비스 헬스체크"
    echo "  logs      - 서비스 로그 확인"
    echo ""
    echo "모드:"
    echo "  dev       - 개발 모드 (Hot Reload, nx serve)"
    echo "  prod      - 프로덕션 모드 (PID 파일 관리)"
    echo ""
    echo "예시:"
    echo "  $0 start dev      # 개발 모드로 시작"
    echo "  $0 stop prod      # 프로덕션 모드로 중지"
    echo "  $0 restart dev    # 개발 모드로 재시작"
    echo "  $0 status         # 서비스 상태 확인"
    echo "  $0 health         # 서비스 헬스체크"
    echo "  $0 logs gateway   # 게이트웨이 로그 확인"
}

# PID 파일 디렉토리 생성
create_pid_dir() {
    if [ ! -d ".pids" ]; then
        mkdir -p .pids
        echo -e "${YELLOW}📁 PID 디렉토리 생성: .pids${NC}"
    fi
}

# 로그 디렉토리 생성
create_log_dir() {
    if [ ! -d "logs" ]; then
        mkdir -p logs
        echo -e "${YELLOW}📁 로그 디렉토리 생성: logs${NC}"
    fi
}

# 서비스 헬스체크 함수
check_service_health() {
    local service=$1
    local port=$2
    
    if [ -z "$port" ]; then
        echo -e "${RED}❌ 포트 정보가 없습니다${NC}"
        return 1
    fi
    
    # HTTP 헬스체크
    if curl -s -f "http://localhost:$port/health" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ $service: 정상 (포트 $port)${NC}"
        return 0
    else
        echo -e "${RED}❌ $service: 비정상 (포트 $port)${NC}"
        return 1
    fi
}

# 전체 서비스 헬스체크
show_health() {
    echo -e "${BLUE}🏥 SoloLite 서비스 헬스체크${NC}"
    echo ""
    
    local services=("gateway:3000" "admin:3001" "auth:3002" "bullmq:3003" "camera:3004" "media-router:3005" "partner:3006" "wza-monitor:3007")
    local healthy_count=0
    local total_count=${#services[@]}
    
    for service_info in "${services[@]}"; do
        IFS=':' read -r service port <<< "$service_info"
        if check_service_health "$service" "$port"; then
            ((healthy_count++))
        fi
    done
    
    echo ""
    echo -e "${BLUE}📊 헬스체크 결과: $healthy_count/$total_count 서비스 정상${NC}"
    
    if [ $healthy_count -eq $total_count ]; then
        echo -e "${GREEN}🎉 모든 서비스가 정상 작동 중입니다!${NC}"
        return 0
    else
        echo -e "${YELLOW}⚠️ 일부 서비스에 문제가 있습니다. 로그를 확인하세요.${NC}"
        return 1
    fi
}

# 서비스 로그 확인 함수
show_logs() {
    local service=$1
    
    if [ -z "$service" ]; then
        echo -e "${YELLOW}사용 가능한 서비스:${NC}"
        echo "  gateway, auth, admin, camera, partner, wza-monitor, bullmq, media-router"
        echo ""
        echo "사용법: $0 logs [서비스명]"
        echo "예시: $0 logs gateway"
        return 1
    fi
    
    local log_file="logs/$service.log"
    
    if [ ! -f "$log_file" ]; then
        echo -e "${RED}❌ 로그 파일을 찾을 수 없습니다: $log_file${NC}"
        return 1
    fi
    
    echo -e "${BLUE}📄 $service 서비스 로그 (최근 50줄)${NC}"
    echo -e "${YELLOW}로그 파일: $log_file${NC}"
    echo ""
    tail -n 50 "$log_file"
}

# 기존 프로세스 정리
cleanup_processes() {
    echo -e "${YELLOW}🧹 기존 프로세스 정리 중...${NC}"
    
    # PID 파일 방식 정리
    for service in gateway auth admin camera partner wza-monitor bullmq media-router; do
        if [ -f ".pids/${service}.pid" ]; then
            PID=$(cat .pids/${service}.pid)
            if kill -0 $PID 2>/dev/null; then
                echo -e "   - ${service} 프로세스 종료 중... (PID: $PID)"
                kill -TERM $PID 2>/dev/null || kill -9 $PID 2>/dev/null
            fi
            rm -f .pids/${service}.pid
        fi
    done
    
    # nx 프로세스 정리
    pkill -f "nx serve api-" 2>/dev/null && echo -e "   - nx 프로세스 정리 완료" || true
    
    # 기타 node 프로세스 정리
    pkill -f "node.*dist/apps" 2>/dev/null || true
}

# 개발 모드 시작
start_dev() {
    # 개발 환경 설정 명시
    export NODE_ENV=development
    
    echo -e "${GREEN}🚀 SoloLite API 서비스들을 개발 모드로 시작합니다...${NC}"
    echo -e "${BLUE}📋 환경: ${NODE_ENV}${NC}"
    echo -e "${YELLOW}💡 Hot Reload 활성화됨${NC}"
    echo ""
    
    # 기존 프로세스 정리
    cleanup_processes
    sleep 2
    
    # 환경 변수 로드
    if [ -f ".env.local" ]; then
        set -a
        source .env.local
        set +a
        echo -e "${GREEN}✅ .env.local 로드 완료${NC}"
    fi
    
    # 각 서비스를 빌드된 파일로 직접 실행 (오름차순 정렬)
    declare -A SERVICE_PORTS=(
        ["gateway"]="3000"
        ["admin"]="3001:50051"
        ["auth"]="3002:50052"
        ["bullmq"]="3003:50053"
        ["camera"]="3004:50054"
        ["media-router"]="3005:50055"
        ["partner"]="3006:50056"
        ["wza-monitor"]="3007:50057"
    )
    
    for service in "${!SERVICE_PORTS[@]}"; do
        IFS=':' read -r http_port grpc_port <<< "${SERVICE_PORTS[$service]}"
        
        if [ -z "$grpc_port" ]; then
            echo -e "${BLUE}🔧 API ${service^} Service 시작 중... (HTTP 포트: $http_port)${NC}"
        else
            echo -e "${BLUE}🔧 API ${service^} Service 시작 중... (HTTP: $http_port, gRPC: $grpc_port)${NC}"
        fi
        
        # 빌드된 파일 존재 확인
        if [ ! -f "dist/apps/api-$service/main.js" ]; then
            echo -e "${YELLOW}   ⚠️  빌드 파일이 없습니다. 빌드를 먼저 실행하세요: pnpm build:all${NC}"
            continue
        fi
        
        # 서비스별 환경 변수 설정 및 실행
        case $service in
            gateway)
                GATEWAY_PORT=$http_port node dist/apps/api-$service/main.js > logs/${service}-dev.log 2>&1 &
                ;;
            auth)
                AUTH_HTTP_PORT=$http_port AUTH_SERVICE_PORT=$grpc_port node dist/apps/api-$service/main.js > logs/${service}-dev.log 2>&1 &
                ;;
            admin)
                ADMIN_HTTP_PORT=$http_port ADMIN_SERVICE_PORT=$grpc_port node dist/apps/api-$service/main.js > logs/${service}-dev.log 2>&1 &
                ;;
            camera)
                CAMERA_HTTP_PORT=$http_port CAMERA_SERVICE_PORT=$grpc_port node dist/apps/api-$service/main.js > logs/${service}-dev.log 2>&1 &
                ;;
            partner)
                PARTNER_HTTP_PORT=$http_port PARTNER_SERVICE_PORT=$grpc_port node dist/apps/api-$service/main.js > logs/${service}-dev.log 2>&1 &
                ;;
            wza-monitor)
                WZA_MONITOR_HTTP_PORT=$http_port WZA_MONITOR_SERVICE_PORT=$grpc_port node dist/apps/api-$service/main.js > logs/${service}-dev.log 2>&1 &
                ;;
            bullmq)
                BULLMQ_HTTP_PORT=$http_port BULLMQ_SERVICE_PORT=$grpc_port node dist/apps/api-$service/main.js > logs/${service}-dev.log 2>&1 &
                ;;
            media-router)
                MEDIA_ROUTER_HTTP_PORT=$http_port MEDIA_ROUTER_SERVICE_PORT=$grpc_port node dist/apps/api-$service/main.js > logs/${service}-dev.log 2>&1 &
                ;;
        esac
        
        PID=$!
        if [ ! -z "$PID" ]; then
            echo "$PID" > .pids/${service}.pid
        fi
        
        sleep 2
    done
    
    echo ""
    echo -e "${GREEN}✅ 모든 개발 서비스가 시작되었습니다!${NC}"
    echo -e "${BLUE}📊 상태 확인: $0 status${NC}"
    echo -e "${BLUE}🛑 중지: $0 stop dev${NC}"
    echo -e "${BLUE}📋 로그 확인: tail -f logs/*-dev.log${NC}"
}

# 프로덕션 모드 시작
start_prod() {
    echo -e "${GREEN}🚀 SoloLite API 서비스들을 프로덕션 모드로 시작합니다...${NC}"
    echo -e "${BLUE}📋 환경: ${NODE_ENV:-production}${NC}"
    
    # 환경변수 로드
    if [ -f ".env.local" ]; then
        echo -e "${YELLOW}📄 환경변수 로드: .env.local${NC}"
        set -a
        source .env.local
        set +a
    fi
    
    create_pid_dir
    create_log_dir
    
    # 기존 프로세스 정리
    cleanup_processes
    sleep 2
    
    # 각 서비스를 백그라운드에서 시작하고 PID 저장 (오름차순 정렬)
    services=("gateway:3000" "admin:3001" "auth:3002" "bullmq:3003" "camera:3004" "media-router:3005" "partner:3006" "wza-monitor:3007")
    
    for service_info in "${services[@]}"; do
        IFS=':' read -r service port <<< "$service_info"
        echo -e "${BLUE}🔧 API ${service^} Service 시작 중... (포트: $port)${NC}"
        
        case $service in
            gateway) env $(grep -v '^#' .env.local | xargs) node dist/apps/api-gateway/main.js > logs/gateway.log 2>&1 & echo $! > .pids/gateway.pid ;;
            auth) env $(grep -v '^#' .env.local | xargs) node dist/apps/api-auth/main.js > logs/auth.log 2>&1 & echo $! > .pids/auth.pid ;;
            admin) env $(grep -v '^#' .env.local | xargs) node dist/apps/api-admin/main.js > logs/admin.log 2>&1 & echo $! > .pids/admin.pid ;;
            camera) env $(grep -v '^#' .env.local | xargs) node dist/apps/api-camera/main.js > logs/camera.log 2>&1 & echo $! > .pids/camera.pid ;;
            partner) env $(grep -v '^#' .env.local | xargs) node dist/apps/api-partner/main.js > logs/partner.log 2>&1 & echo $! > .pids/partner.pid ;;
            wza-monitor) env $(grep -v '^#' .env.local | xargs) node dist/apps/api-wza-monitor/main.js > logs/wza-monitor.log 2>&1 & echo $! > .pids/wza-monitor.pid ;;
            bullmq) env $(grep -v '^#' .env.local | xargs) node dist/apps/api-bullmq/main.js > logs/bullmq.log 2>&1 & echo $! > .pids/bullmq.pid ;;
            media-router) env $(grep -v '^#' .env.local | xargs) node dist/apps/api-media-router/main.js > logs/media-router.log 2>&1 & echo $! > .pids/media-router.pid ;;
        esac
        
        sleep 3
    done
    
    echo ""
    echo -e "${GREEN}✅ 모든 프로덕션 서비스가 시작되었습니다!${NC}"
    echo -e "${BLUE}📊 상태 확인: $0 status${NC}"
    echo -e "${BLUE}🛑 중지: $0 stop prod${NC}"
    echo -e "${BLUE}📋 로그 확인: tail -f logs/*.log${NC}"
}

# 개발 모드 중지
stop_dev() {
    echo -e "${RED}🛑 SoloLite API 서비스들을 중지합니다...${NC}"
    
    # nx 프로세스 중지
    echo -e "${YELLOW}🧹 nx 프로세스 중지 중...${NC}"
    pkill -f "nx serve api-" 2>/dev/null && echo -e "${GREEN}✅ nx 프로세스 중지 완료${NC}" || echo -e "${YELLOW}⚠️  실행 중인 nx 프로세스가 없습니다${NC}"
    
    # 추가 정리
    echo -e "${YELLOW}🧹 남은 프로세스 정리 중...${NC}"
    pkill -f "node.*dist/apps" 2>/dev/null || true
    
    echo -e "${GREEN}✅ 모든 개발 서비스가 중지되었습니다!${NC}"
}

# 프로덕션 모드 중지
stop_prod() {
    echo -e "${RED}🛑 SoloLite API 서비스들을 중지합니다...${NC}"
    
    # PID 파일 방식으로 중지
    services=("gateway" "auth" "admin" "camera" "partner" "wza-monitor" "bullmq" "media-router")
    
    for service in "${services[@]}"; do
        if [ -f ".pids/${service}.pid" ]; then
            PID=$(cat .pids/${service}.pid)
            if ps -p $PID > /dev/null 2>&1; then
                echo -e "${BLUE}🔧 API ${service^} Service 중지 중... (PID: $PID)${NC}"
                kill -TERM $PID 2>/dev/null || kill -9 $PID 2>/dev/null
                echo -e "${GREEN}✅ API ${service^} Service 중지 완료${NC}"
            else
                echo -e "${YELLOW}⚠️  API ${service^} Service 프로세스를 찾을 수 없습니다${NC}"
            fi
            rm -f .pids/${service}.pid
        fi
    done
    
    echo -e "${GREEN}✅ 모든 프로덕션 서비스가 중지되었습니다!${NC}"
}

# 상태 확인
show_status() {
    echo -e "${BLUE}📊 SoloLite 서비스 상태${NC}"
    echo ""
    
    # PID 파일 방식 상태 확인
    echo -e "${YELLOW}📁 프로덕션 모드 (PID 파일):${NC}"
    services=("gateway" "auth" "admin" "camera" "partner" "wza-monitor" "bullmq" "media-router")
    
    for service in "${services[@]}"; do
        if [ -f ".pids/${service}.pid" ]; then
            PID=$(cat .pids/${service}.pid)
            if ps -p $PID > /dev/null 2>&1; then
                echo -e "  ✅ ${service}: 실행 중 (PID: $PID)"
            else
                echo -e "  ❌ ${service}: 중지됨 (PID 파일만 존재)"
            fi
        else
            echo -e "  ⚪ ${service}: 중지됨"
        fi
    done
    
    echo ""
    
    # 개발 모드 (nx) 상태 확인
    echo -e "${YELLOW}🔧 개발 모드 (nx):${NC}"
    if pgrep -f "nx serve api-" > /dev/null; then
        echo -e "  ✅ nx 프로세스 실행 중"
        pgrep -f "nx serve api-" | while read pid; do
            echo -e "    - PID: $pid"
        done
    else
        echo -e "  ⚪ nx 프로세스 없음"
    fi
    
    echo ""
    
    # 포트 사용 현황
    echo -e "${YELLOW}🌐 포트 사용 현황:${NC}"
    ports=(3000 3001 3002 3003 3004 3005 3006 3007)
    for port in "${ports[@]}"; do
        if lsof -i :$port > /dev/null 2>&1; then
            echo -e "  ✅ 포트 $port: 사용 중"
        else
            echo -e "  ⚪ 포트 $port: 사용 안함"
        fi
    done
    
    echo ""
    
    # 로그 파일 현황
    if [ -d "logs" ]; then
        echo -e "${YELLOW}📋 로그 파일 현황:${NC}"
        ls -la logs/*.log 2>/dev/null | while read line; do
            echo -e "  📄 $line"
        done || echo -e "  ⚪ 로그 파일 없음"
    fi
}

# 메인 로직
case "${1:-}" in
    start)
        case "${2:-dev}" in
            dev) start_dev ;;
            prod) start_prod ;;
            *) echo -e "${RED}❌ 잘못된 모드입니다. dev|prod 중 선택하세요${NC}"; exit 1 ;;
        esac
        ;;
    stop)
        case "${2:-dev}" in
            dev) stop_dev ;;
            prod) stop_prod ;;
            *) echo -e "${RED}❌ 잘못된 모드입니다. dev|prod 중 선택하세요${NC}"; exit 1 ;;
        esac
        ;;
    restart)
        case "${2:-dev}" in
            dev) stop_dev && sleep 3 && start_dev ;;
            prod) stop_prod && sleep 3 && start_prod ;;
            *) echo -e "${RED}❌ 잘못된 모드입니다. dev|prod 중 선택하세요${NC}"; exit 1 ;;
        esac
        ;;
    status)
        show_status
        ;;
    health)
        show_health
        ;;
    logs)
        show_logs "$2"
        ;;
    *)
        show_usage
        exit 1
        ;;
esac