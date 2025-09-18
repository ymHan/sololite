#!/bin/bash
# 모든 서비스 중지 (PM2 방식)

echo "🛑 SoliLite API 서비스들을 중지합니다..."

# PM2로 중지
pm2 stop all
pm2 delete all

echo "✅ 모든 서비스가 중지되었습니다!"
