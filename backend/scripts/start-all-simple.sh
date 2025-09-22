#!/bin/bash
# 모든 서비스 시작 (간단한 방식 - PM2 없음)

echo "🚀 SoliLite API 서비스들을 시작합니다..."
echo "📋 환경: ${NODE_ENV:-development}"

# 기존 프로세스 정리 함수
cleanup_existing_processes() {
    echo "🧹 기존 프로세스 정리 중..."
    
    # PID 파일이 있으면 해당 프로세스 종료
    if [ -f ".pids/gateway.pid" ]; then
        GATEWAY_PID=$(cat .pids/gateway.pid)
        if kill -0 $GATEWAY_PID 2>/dev/null; then
            echo "   - Gateway 프로세스 종료 중... (PID: $GATEWAY_PID)"
            kill -TERM $GATEWAY_PID 2>/dev/null || kill -9 $GATEWAY_PID 2>/dev/null
        fi
        rm -f .pids/gateway.pid
    fi
    
    if [ -f ".pids/auth.pid" ]; then
        AUTH_PID=$(cat .pids/auth.pid)
        if kill -0 $AUTH_PID 2>/dev/null; then
            echo "   - Auth 프로세스 종료 중... (PID: $AUTH_PID)"
            kill -TERM $AUTH_PID 2>/dev/null || kill -9 $AUTH_PID 2>/dev/null
        fi
        rm -f .pids/auth.pid
    fi
    
    if [ -f ".pids/partner.pid" ]; then
        PARTNER_PID=$(cat .pids/partner.pid)
        if kill -0 $PARTNER_PID 2>/dev/null; then
            echo "   - Partner 프로세스 종료 중... (PID: $PARTNER_PID)"
            kill -TERM $PARTNER_PID 2>/dev/null || kill -9 $PARTNER_PID 2>/dev/null
        fi
        rm -f .pids/partner.pid
    fi
    
    if [ -f ".pids/admin.pid" ]; then
        ADMIN_PID=$(cat .pids/admin.pid)
        if kill -0 $ADMIN_PID 2>/dev/null; then
            echo "   - Admin 프로세스 종료 중... (PID: $ADMIN_PID)"
            kill -TERM $ADMIN_PID 2>/dev/null || kill -9 $ADMIN_PID 2>/dev/null
        fi
        rm -f .pids/admin.pid
    fi

    if [ -f ".pids/bullmq.pid" ]; then
        BULLMQ_PID=$(cat .pids/bullmq.pid)
        if kill -0 $BULLMQ_PID 2>/dev/null; then
            echo "   - BullMQ 프로세스 종료 중... (PID: $BULLMQ_PID)"
            kill -TERM $BULLMQ_PID 2>/dev/null || kill -9 $BULLMQ_PID 2>/dev/null
        fi
        rm -f .pids/bullmq.pid
    fi

    if [ -f ".pids/camera.pid" ]; then
        CAMERA_PID=$(cat .pids/camera.pid)
        if kill -0 $CAMERA_PID 2>/dev/null; then
            echo "   - Camera 프로세스 종료 중... (PID: $CAMERA_PID)"
            kill -TERM $CAMERA_PID 2>/dev/null || kill -9 $CAMERA_PID 2>/dev/null
        fi
        rm -f .pids/camera.pid
    fi
    
    # 포트별로 실행 중인 프로세스 확인 및 종료
    for port in 3000 3001 3002 3003 3004 3005 3006 50051 50052 50053 50054 50055 50056; do
        PID=$(lsof -ti:$port 2>/dev/null)
        if [ ! -z "$PID" ]; then
            echo "   - 포트 $port 사용 프로세스 종료 중... (PID: $PID)"
            kill -TERM $PID 2>/dev/null || kill -9 $PID 2>/dev/null
        fi
    done
    
    echo "✅ 기존 프로세스 정리 완료"
    echo ""
}

# 기존 프로세스 정리 실행
cleanup_existing_processes

# 빌드가 필요한지 확인
if [ ! -f "dist/apps/api-gateway/main.js" ] || [ ! -f "dist/apps/api-auth/main.js" ] || [ ! -f "dist/apps/api-partner/main.js" ] || [ ! -f "dist/apps/api-admin/main.js" ] || [ ! -f "dist/apps/api-bullmq/main.js" ] || [ ! -f "dist/apps/api-camera/main.js" ] || [ ! -f "dist/apps/api-wza-monitor/main.js" ]; then
    echo "🔨 빌드가 필요합니다. 빌드 중..."
    pnpm run build:all
fi

# 환경 변수 파일 로드
if [ -f ".env.local" ]; then
    echo "📋 환경 변수 로드 중... (.env.local)"
    export $(cat .env.local | grep -v '^#' | xargs)
elif [ -f ".env" ]; then
    echo "📋 환경 변수 로드 중... (.env)"
    export $(cat .env | grep -v '^#' | xargs)
fi

# PID 파일 디렉토리 생성
mkdir -p .pids

echo ""
echo "🔧 API Gateway 시작 중..."
NODE_OPTIONS="--no-inspect" GATEWAY_PORT=3000 node dist/apps/api-gateway/main.js &
echo $! > .pids/gateway.pid

echo "🔐 Auth Service 시작 중..."
NODE_OPTIONS="--no-inspect" AUTH_PORT=3001 node dist/apps/api-auth/main.js &
echo $! > .pids/auth.pid

echo "🤝 Partner Service 시작 중..."
NODE_OPTIONS="--no-inspect" PARTNER_SERVICE_PORT=50054 PARTNER_HTTP_PORT=3004 node dist/apps/api-partner/main.js &
echo $! > .pids/partner.pid

echo "👨‍💼 Admin Service 시작 중..."
NODE_OPTIONS="--no-inspect" ADMIN_SERVICE_PORT=50053 ADMIN_HTTP_PORT=3003 node dist/apps/api-admin/main.js &
echo $! > .pids/admin.pid

echo "📋 BullMQ Service 시작 중..."
NODE_OPTIONS="--no-inspect" BULLMQ_SERVICE_PORT=50055 BULLMQ_HTTP_PORT=3005 node dist/apps/api-bullmq/main.js &
echo $! > .pids/bullmq.pid

echo "📷 Camera Service 시작 중..."
NODE_OPTIONS="--no-inspect" CAMERA_SERVICE_PORT=50056 CAMERA_HTTP_PORT=3006 node dist/apps/api-camera/main.js &
echo $! > .pids/camera.pid

echo "📊 WZA Monitor Service 시작 중..."
NODE_OPTIONS="--no-inspect" WZA_MONITOR_SERVICE_PORT=50057 WZA_MONITOR_HTTP_PORT=3007 node dist/apps/api-wza-monitor/main.js &
echo $! > .pids/wza-monitor.pid

echo ""
echo "✅ 모든 서비스들이 시작되었습니다!"
echo "📊 서비스 상태:"
echo "   - API Gateway: http://localhost:3000"
echo "   - Auth Service: http://localhost:3001 (gRPC: 50051)"
echo "   - Partner Service: gRPC (50054) + HTTP (3004)"
echo "   - Admin Service: gRPC (50053) + HTTP (3003)"
echo "   - BullMQ Service: gRPC (50055) + HTTP (3005)"
echo "   - Camera Service: gRPC (50056) + HTTP (3006)"
echo "   - WZA Monitor Service: gRPC (50057) + HTTP (3007)"
echo ""
echo "🛑 중지: pnpm run stop:all"
echo "📋 로그: 각 서비스의 콘솔 출력 확인"
echo ""
echo "💡 PID 파일 위치: .pids/"
echo "   - Gateway PID: $(cat .pids/gateway.pid 2>/dev/null || echo 'N/A')"
echo "   - Auth PID: $(cat .pids/auth.pid 2>/dev/null || echo 'N/A')"
echo "   - Partner PID: $(cat .pids/partner.pid 2>/dev/null || echo 'N/A')"
echo "   - Admin PID: $(cat .pids/admin.pid 2>/dev/null || echo 'N/A')"
echo "   - BullMQ PID: $(cat .pids/bullmq.pid 2>/dev/null || echo 'N/A')"
echo "   - Camera PID: $(cat .pids/camera.pid 2>/dev/null || echo 'N/A')"
echo "   - WZA Monitor PID: $(cat .pids/wza-monitor.pid 2>/dev/null || echo 'N/A')"
