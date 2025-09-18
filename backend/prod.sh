#!/bin/bash
# 편의 스크립트 - 프로덕션 환경 시작 (PM2)

export NODE_ENV=production
echo "🚀 Starting SoliLite in Production mode with PM2..."
./scripts/start-all.sh
