#!/bin/bash
# 개발용 모든 서비스 한번에 시작 (실제 실행)

echo "🚀 SoliLite API 서비스들을 개발 모드로 시작합니다..."
echo "📋 환경: ${NODE_ENV:-development}"
echo "💡 Hot Reload 활성화됨"
echo ""

# 각 서비스를 백그라운드에서 시작 (디버거 비활성화)
echo "🔧 API Gateway 시작 중..."
NODE_OPTIONS="--no-inspect" pnpm run start:gateway &
GATEWAY_PID=$!

echo "🔐 Auth Service 시작 중..."
NODE_OPTIONS="--no-inspect" pnpm run start:auth &
AUTH_PID=$!

echo "👤 Admin Service 시작 중..."
NODE_OPTIONS="--no-inspect" pnpm run start:admin &
ADMIN_PID=$!

echo "📷 Camera Service 시작 중..."
NODE_OPTIONS="--no-inspect" pnpm run start:camera &
CAMERA_PID=$!

echo "🤝 Partner Service 시작 중..."
NODE_OPTIONS="--no-inspect" pnpm run start:partner &
PARTNER_PID=$!

echo "📊 WZA Monitor 시작 중..."
NODE_OPTIONS="--no-inspect" pnpm run start:wza-monitor &
WZA_PID=$!

echo "⚡ BullMQ Service 시작 중..."
NODE_OPTIONS="--no-inspect" pnpm run start:bullmq &
BULLMQ_PID=$!

echo "🎬 Media Router 시작 중..."
NODE_OPTIONS="--no-inspect" pnpm run start:media-router &
MEDIA_ROUTER_PID=$!

# 잠시 대기
sleep 3

echo ""
echo "✅ 모든 서비스가 개발 모드로 시작되었습니다!"
echo "📊 서비스 상태:"
echo "   - API Gateway: http://localhost:3000"
echo "   - Auth Service: http://localhost:3001"
echo "   - Admin Service: http://localhost:3002"
echo "   - Camera Service: http://localhost:3003"
echo "   - Partner Service: http://localhost:3004"
echo "   - WZA Monitor: http://localhost:3005"
echo "   - BullMQ Service: http://localhost:3006"
echo "   - Media Router: http://localhost:3007"
echo ""
echo "🛑 중지: pnpm run stop:dev-all"
echo "📋 로그: 각 서비스별로 터미널에서 확인"
echo "💡 코드 변경 시 자동으로 재시작됩니다!"
echo ""
echo "🔧 실행 중인 프로세스:"
echo "   Gateway PID: $GATEWAY_PID"
echo "   Auth PID: $AUTH_PID"
echo "   Admin PID: $ADMIN_PID"
echo "   Camera PID: $CAMERA_PID"
echo "   Partner PID: $PARTNER_PID"
echo "   WZA PID: $WZA_PID"
echo "   BullMQ PID: $BULLMQ_PID"
echo "   Media Router PID: $MEDIA_ROUTER_PID"
