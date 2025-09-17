#!/bin/bash

# 모든 API 서비스를 중지하는 스크립트

echo "🛑 모든 API 서비스를 중지합니다..."

# 현재 디렉토리를 backend로 변경
cd "$(dirname "$0")"

# Nx 서비스들을 모두 중지
echo "📡 API Gateway 중지 중..."
pkill -f "nx serve api-gateway"

echo "🔐 API Auth 중지 중..."
pkill -f "nx serve api-auth"

echo "👤 API Admin 중지 중..."
pkill -f "nx serve api-admin"

echo "📹 API Camera 중지 중..."
pkill -f "nx serve api-camera"

echo "🤝 API Partner 중지 중..."
pkill -f "nx serve api-partner"

echo "📊 API WZA Monitor 중지 중..."
pkill -f "nx serve api-wza-monitor"

echo "⚡ API BullMQ 중지 중..."
pkill -f "nx serve api-bullmq"

echo "🎬 API Media Router 중지 중..."
pkill -f "nx serve api-media-router"

# Node.js 프로세스도 중지
echo "🧹 남은 Node.js 프로세스 정리 중..."
pkill -f "node.*nx"

# PID 파일이 있다면 삭제
if [ -d ".pids" ]; then
    rm -rf .pids
fi

echo ""
echo "✅ 모든 서비스가 중지되었습니다!"
echo ""

# 포트 사용 확인
echo "🔍 포트 사용 상태 확인:"
netstat -tlnp | grep -E ":(3000|3001|3002|3003|3004|3005|3006|3007)" || echo "모든 포트가 해제되었습니다."
