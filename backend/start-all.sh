#!/bin/bash

# 모든 API 서비스를 한번에 시작하는 스크립트

# 환경 설정 확인
ENV=${1:-local}

# 환경 설정 스크립트 실행
if [ ! -f "apps/api-auth/.env" ]; then
    echo "🔧 환경 설정이 없습니다. 설정을 진행합니다..."
    ./setup-env.sh "$ENV"
fi

echo "🚀 모든 API 서비스를 시작합니다..."
echo "📋 환경: $ENV"

# 현재 디렉토리를 backend로 변경
cd "$(dirname "$0")"

# 포트 설정
GATEWAY_PORT=3000
AUTH_GRPC_PORT=50051
ADMIN_GRPC_PORT=50052
CAMERA_GRPC_PORT=50053
PARTNER_GRPC_PORT=50054
BULLMQ_GRPC_PORT=50055
BULLMQ_HTTP_PORT=3006
WZA_MONITOR_GRPC_PORT=50056
MEDIA_ROUTER_GRPC_PORT=50057

# 각 서비스를 백그라운드에서 실행
echo "📡 API Gateway 시작 중... (포트: $GATEWAY_PORT)"
GATEWAY_PORT=$GATEWAY_PORT npx nx serve api-gateway &

echo "🔐 API Auth 시작 중... (포트: $AUTH_PORT)"
AUTH_PORT=$AUTH_PORT npx nx serve api-auth &

echo "👤 API Admin 시작 중... (포트: $ADMIN_PORT)"
ADMIN_PORT=$ADMIN_PORT npx nx serve api-admin &

echo "📹 API Camera 시작 중... (포트: $CAMERA_PORT)"
CAMERA_PORT=$CAMERA_PORT npx nx serve api-camera &

echo "🤝 API Partner 시작 중... (포트: $PARTNER_PORT)"
PARTNER_PORT=$PARTNER_PORT npx nx serve api-partner &

echo "📊 API WZA Monitor 시작 중... (포트: $WZA_MONITOR_PORT)"
WZA_MONITOR_PORT=$WZA_MONITOR_PORT npx nx serve api-wza-monitor &

echo "⚡ API BullMQ 시작 중... (포트: $BULLMQ_PORT)"
BULLMQ_PORT=$BULLMQ_PORT npx nx serve api-bullmq &

echo "🎬 API Media Router 시작 중... (포트: $MEDIA_ROUTER_PORT)"
MEDIA_ROUTER_PORT=$MEDIA_ROUTER_PORT npx nx serve api-media-router &

echo ""
echo "✅ 모든 서비스가 시작되었습니다!"
echo ""
echo "📍 서비스 URL:"
echo "   🌐 API Gateway:    http://localhost:$GATEWAY_PORT"
echo "   📚 Swagger Docs:   http://localhost:$GATEWAY_PORT/docs"
echo "   🔐 API Auth:       http://localhost:$AUTH_PORT"
echo "   👤 API Admin:      http://localhost:$ADMIN_PORT"
echo "   📹 API Camera:     http://localhost:$CAMERA_PORT"
echo "   🤝 API Partner:    http://localhost:$PARTNER_PORT"
echo "   📊 WZA Monitor:    http://localhost:$WZA_MONITOR_PORT"
echo "   ⚡ BullMQ:         http://localhost:$BULLMQ_PORT"
echo "   🎬 Media Router:   http://localhost:$MEDIA_ROUTER_PORT"
echo ""
echo "🛑 모든 서비스를 중지하려면: ./stop-all.sh"
echo ""

# 프로세스 ID를 저장
echo $! > .pids/gateway.pid
echo $! > .pids/auth.pid
echo $! > .pids/admin.pid
echo $! > .pids/camera.pid
echo $! > .pids/partner.pid
echo $! > .pids/wza-monitor.pid
echo $! > .pids/bullmq.pid
echo $! > .pids/media-router.pid

wait
