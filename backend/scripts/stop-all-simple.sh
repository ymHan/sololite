#!/bin/bash
# 모든 서비스 중지 (간단한 방식 - PM2 없음)

echo "🛑 SoloLite API 서비스들을 중지합니다..."

# PID 파일이 있으면 해당 프로세스 종료
if [ -f ".pids/gateway.pid" ]; then
    GATEWAY_PID=$(cat .pids/gateway.pid)
    if ps -p $GATEWAY_PID > /dev/null 2>&1; then
        echo "🔧 API Gateway 중지 중... (PID: $GATEWAY_PID)"
        kill $GATEWAY_PID
        echo "✅ API Gateway 중지 완료"
    else
        echo "⚠️  API Gateway 프로세스를 찾을 수 없습니다"
    fi
    rm -f .pids/gateway.pid
fi

if [ -f ".pids/auth.pid" ]; then
    AUTH_PID=$(cat .pids/auth.pid)
    if ps -p $AUTH_PID > /dev/null 2>&1; then
        echo "🔐 Auth Service 중지 중... (PID: $AUTH_PID)"
        kill $AUTH_PID
        echo "✅ Auth Service 중지 완료"
    else
        echo "⚠️  Auth Service 프로세스를 찾을 수 없습니다"
    fi
    rm -f .pids/auth.pid
fi

if [ -f ".pids/partner.pid" ]; then
    PARTNER_PID=$(cat .pids/partner.pid)
    if ps -p $PARTNER_PID > /dev/null 2>&1; then
        echo "🤝 Partner Service 중지 중... (PID: $PARTNER_PID)"
        kill $PARTNER_PID
        echo "✅ Partner Service 중지 완료"
    else
        echo "⚠️  Partner Service 프로세스를 찾을 수 없습니다"
    fi
    rm -f .pids/partner.pid
fi

if [ -f ".pids/admin.pid" ]; then
    ADMIN_PID=$(cat .pids/admin.pid)
    if ps -p $ADMIN_PID > /dev/null 2>&1; then
        echo "👨‍💼 Admin Service 중지 중... (PID: $ADMIN_PID)"
        kill $ADMIN_PID
        echo "✅ Admin Service 중지 완료"
    else
        echo "⚠️  Admin Service 프로세스를 찾을 수 없습니다"
    fi
    rm -f .pids/admin.pid
fi

if [ -f ".pids/bullmq.pid" ]; then
    BULLMQ_PID=$(cat .pids/bullmq.pid)
    if ps -p $BULLMQ_PID > /dev/null 2>&1; then
        echo "📋 BullMQ Service 중지 중... (PID: $BULLMQ_PID)"
        kill $BULLMQ_PID
        echo "✅ BullMQ Service 중지 완료"
    else
        echo "⚠️  BullMQ Service 프로세스를 찾을 수 없습니다"
    fi
    rm -f .pids/bullmq.pid
fi

if [ -f ".pids/camera.pid" ]; then
    CAMERA_PID=$(cat .pids/camera.pid)
    if ps -p $CAMERA_PID > /dev/null 2>&1; then
        echo "📷 Camera Service 중지 중... (PID: $CAMERA_PID)"
        kill $CAMERA_PID
        echo "✅ Camera Service 중지 완료"
    else
        echo "⚠️  Camera Service 프로세스를 찾을 수 없습니다"
    fi
    rm -f .pids/camera.pid
fi

# 남은 Node.js 프로세스 정리
echo "🧹 남은 프로세스 정리 중..."
pkill -f "node.*dist/apps" 2>/dev/null || true

# PID 디렉토리 정리
if [ -d ".pids" ]; then
    rm -rf .pids
fi

echo "✅ 모든 서비스가 중지되었습니다!"
echo "💡 필요시 'pnpm run start:all'로 다시 시작할 수 있습니다."
