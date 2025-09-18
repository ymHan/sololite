#!/bin/bash
# 편의 스크립트 - PM2로 서비스 시작
# Usage: ./start.sh [environment]

ENV=${1:-development}
export NODE_ENV=$ENV

echo "🚀 Starting SoliLite in $ENV mode with PM2..."
./scripts/start-all.sh
