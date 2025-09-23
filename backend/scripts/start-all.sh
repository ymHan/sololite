#!/bin/bash
# 모든 서비스 시작 (PM2 방식)

echo "🚀 SoloLite API 서비스들을 시작합니다..."
echo "📋 환경: ${NODE_ENV:-development}"

# PM2로 시작
pm2 start ecosystem.config.js --env ${NODE_ENV:-development}

echo "✅ 모든 서비스가 PM2로 시작되었습니다!"
echo "📊 상태 확인: pm2 status"
echo "📋 로그 확인: pm2 logs"
echo "🛑 중지: pm2 stop all"
