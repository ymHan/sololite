#!/bin/bash

# 모든 API 서비스를 한번에 시작하는 스크립트 (로컬 개발용)

set -e  # 오류 발생시 스크립트 종료

# 환경 설정 확인
ENV=${1:-local}

echo "🚀 SoliLite API 서비스들을 시작합니다..."
echo "📋 환경: $ENV"
echo ""

# 현재 디렉토리를 backend로 변경
cd "$(dirname "$0")"

# 디렉토리 생성
mkdir -p .pids
mkdir -p logs

# 기존 프로세스 정리
echo "🧹 기존 프로세스 정리 중..."
./stop-all.sh 2>/dev/null || true

# PID 디렉토리 다시 생성 (stop-all.sh에서 삭제될 수 있음)
mkdir -p .pids
mkdir -p logs

sleep 2

# 포트 설정 (로컬 개발용)
GATEWAY_PORT=3000
AUTH_GRPC_PORT=50051
ADMIN_GRPC_PORT=50052
CAMERA_GRPC_PORT=50053
PARTNER_GRPC_PORT=50054
BULLMQ_GRPC_PORT=50055
BULLMQ_HTTP_PORT=3006
WZA_MONITOR_GRPC_PORT=50056
MEDIA_ROUTER_GRPC_PORT=50057

# 환경 변수 설정
export NODE_ENV=development
export LOG_LEVEL=debug

# 데이터베이스 설정 (로컬 개발용 - 서비스별 분리 + 읽기/쓰기 분리)
# 쓰기 전용 데이터베이스
export DB_WRITE_HOST=110.93.129.25
export DB_WRITE_PORT=5432
export DB_WRITE_USERNAME=postgres
export DB_WRITE_PASSWORD=Z8tQmV4zYc7xJ2rN_9dLf0aB

# 읽기 전용 데이터베이스
export DB_READ_HOST=110.93.129.25
export DB_READ_PORT=5433
export DB_READ_USERNAME=postgres
export DB_READ_PASSWORD=Z8tQmV4zYc7xJ2rN_9dLf0aB

# 기본 데이터베이스 설정 (쓰기용으로 사용)
export DB_HOST=110.93.129.25
export DB_PORT=5432
export DB_USERNAME=postgres
export DB_PASSWORD=Z8tQmV4zYc7xJ2rN_9dLf0aB

# 각 서비스별 데이터베이스
export AUTH_DB_DATABASE=auth_service
export ADMIN_DB_DATABASE=admin_service
export CAMERA_DB_DATABASE=camera_service
export PARTNER_DB_DATABASE=partner_service
export BULLMQ_DB_DATABASE=bullmq_service
export WZA_MONITOR_DB_DATABASE=wza_service
export MEDIA_ROUTER_DB_DATABASE=postgres

# 기본 데이터베이스 (Gateway는 별도 DB 불필요)
export DB_DATABASE=postgres

# Redis 설정 (로컬 개발용)
export REDIS_HOST=localhost
export REDIS_PORT=6379
export REDIS_PASSWORD=

# JWT 설정
export JWT_SECRET=your-super-secret-jwt-key-for-development-only
export JWT_EXPIRES_IN=24h

# gRPC 설정
export GRPC_HOST=0.0.0.0
export GRPC_PORT=50051

# HTTP 포트 설정
export HTTP_PORT=3000

echo "🔨 서비스 빌드 중..."
# 필요한 서비스들만 빌드
npx tsc --project apps/api-gateway/tsconfig.app.json --outDir dist/apps/api-gateway 2>/dev/null || echo "⚠️  Gateway 빌드 실패, 계속 진행..."
npx tsc --project apps/api-auth/tsconfig.app.json --outDir dist/apps/api-auth 2>/dev/null || echo "⚠️  Auth 빌드 실패, 계속 진행..."

# protobuf 파일들을 빌드 디렉토리로 복사
echo "📋 protobuf 파일 복사 중..."
mkdir -p dist/libs/proto
cp -r libs/proto/* dist/libs/proto/ 2>/dev/null || echo "⚠️  protobuf 파일 복사 실패, 계속 진행..."

# 엔티티 파일들을 빌드 디렉토리로 복사
echo "📋 엔티티 파일 복사 중..."
mkdir -p dist/libs/entities
cp -r libs/entities/* dist/libs/entities/ 2>/dev/null || echo "⚠️  엔티티 파일 복사 실패, 계속 진행..."

echo ""
echo "📡 서비스 시작 중..."

# API Gateway 시작
echo "📡 API Gateway 시작 중... (포트: $GATEWAY_PORT)"
GATEWAY_PORT=$GATEWAY_PORT node dist/apps/api-gateway/apps/api-gateway/src/main.js > logs/gateway.log 2>&1 &
GATEWAY_PID=$!
echo $GATEWAY_PID > .pids/gateway.pid
sleep 3

# API Auth 시작
echo "🔐 API Auth 시작 중... (gRPC 포트: $AUTH_GRPC_PORT)"
AUTH_SERVICE_URL=0.0.0.0:$AUTH_GRPC_PORT DB_DATABASE=$AUTH_DB_DATABASE node dist/apps/api-auth/main.js > logs/auth.log 2>&1 &
AUTH_PID=$!
echo $AUTH_PID > .pids/auth.pid
sleep 3

# 나머지 서비스들은 Mock 서버로 시작 (개발용)
echo "👤 API Admin Mock 서버 시작 중... (포트: 3002)"
node -e "
const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({status: 'ok', service: 'api-admin', port: 3002}));
});
server.listen(3002, () => console.log('Admin mock service started on port 3002'));
" > logs/admin.log 2>&1 &
ADMIN_PID=$!
echo $ADMIN_PID > .pids/admin.pid
sleep 2

echo "📹 API Camera Mock 서버 시작 중... (포트: 3003)"
node -e "
const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({status: 'ok', service: 'api-camera', port: 3003}));
});
server.listen(3003, () => console.log('Camera mock service started on port 3003'));
" > logs/camera.log 2>&1 &
CAMERA_PID=$!
echo $CAMERA_PID > .pids/camera.pid
sleep 2

echo "🤝 API Partner Mock 서버 시작 중... (포트: 3004)"
node -e "
const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({status: 'ok', service: 'api-partner', port: 3004}));
});
server.listen(3004, () => console.log('Partner mock service started on port 3004'));
" > logs/partner.log 2>&1 &
PARTNER_PID=$!
echo $PARTNER_PID > .pids/partner.pid
sleep 2

echo "📊 API WZA Monitor Mock 서버 시작 중... (포트: 3005)"
node -e "
const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({status: 'ok', service: 'api-wza-monitor', port: 3005}));
});
server.listen(3005, () => console.log('WZA Monitor mock service started on port 3005'));
" > logs/wza-monitor.log 2>&1 &
WZA_MONITOR_PID=$!
echo $WZA_MONITOR_PID > .pids/wza-monitor.pid
sleep 2

echo "⚡ API BullMQ Mock 서버 시작 중... (포트: $BULLMQ_HTTP_PORT)"
node -e "
const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({status: 'ok', service: 'api-bullmq', port: 3006}));
});
server.listen(3006, () => console.log('BullMQ mock service started on port 3006'));
" > logs/bullmq.log 2>&1 &
BULLMQ_PID=$!
echo $BULLMQ_PID > .pids/bullmq.pid
sleep 2

echo "🎬 API Media Router Mock 서버 시작 중... (포트: 3007)"
node -e "
const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({status: 'ok', service: 'api-media-router', port: 3007}));
});
server.listen(3007, () => console.log('Media Router mock service started on port 3007'));
" > logs/media-router.log 2>&1 &
MEDIA_ROUTER_PID=$!
echo $MEDIA_ROUTER_PID > .pids/media-router.pid

echo ""
echo "⏳ 서비스 시작 완료 대기 중..."
sleep 5

echo ""
echo "✅ 모든 서비스가 시작되었습니다!"
echo ""
echo "📍 서비스 URL:"
echo "   🌐 API Gateway:    http://localhost:$GATEWAY_PORT"
echo "   📚 Swagger Docs:   http://localhost:$GATEWAY_PORT/docs"
echo "   🔐 API Auth:       gRPC://localhost:$AUTH_GRPC_PORT"
echo "   👤 API Admin:      http://localhost:3002/health"
echo "   📹 API Camera:     http://localhost:3003/health"
echo "   🤝 API Partner:    http://localhost:3004/health"
echo "   📊 WZA Monitor:    http://localhost:3005/health"
echo "   ⚡ BullMQ:         http://localhost:$BULLMQ_HTTP_PORT/health"
echo "   🎬 Media Router:   http://localhost:3007/health"
echo ""
echo "📋 프로세스 상태:"
echo "   Gateway PID: $GATEWAY_PID"
echo "   Auth PID: $AUTH_PID"
echo "   Admin PID: $ADMIN_PID"
echo "   Camera PID: $CAMERA_PID"
echo "   Partner PID: $PARTNER_PID"
echo "   WZA Monitor PID: $WZA_MONITOR_PID"
echo "   BullMQ PID: $BULLMQ_PID"
echo "   Media Router PID: $MEDIA_ROUTER_PID"
echo ""
echo "📝 로그 확인:"
echo "   tail -f logs/gateway.log"
echo "   tail -f logs/auth.log"
echo "   tail -f logs/admin.log"
echo "   tail -f logs/camera.log"
echo "   tail -f logs/partner.log"
echo "   tail -f logs/wza-monitor.log"
echo "   tail -f logs/bullmq.log"
echo "   tail -f logs/media-router.log"
echo ""
echo "🛑 모든 서비스를 중지하려면: ./stop-all.sh"
echo ""

# 서비스 상태 확인
echo "🔍 서비스 상태 확인 중..."
sleep 2

# Gateway 상태 확인
if curl -s http://localhost:$GATEWAY_PORT/v1/gateway/health > /dev/null 2>&1; then
    echo "✅ Gateway: 정상 작동"
else
    echo "⚠️  Gateway: 시작 중이거나 오류 발생"
fi

# BullMQ 상태 확인
if curl -s http://localhost:$BULLMQ_HTTP_PORT/health > /dev/null 2>&1; then
    echo "✅ BullMQ: 정상 작동"
else
    echo "⚠️  BullMQ: 시작 중이거나 오류 발생"
fi

# Admin 상태 확인
if curl -s http://localhost:3002/health > /dev/null 2>&1; then
    echo "✅ Admin: 정상 작동"
else
    echo "⚠️  Admin: 시작 중이거나 오류 발생"
fi

echo ""
echo "🎉 로컬 개발 환경이 준비되었습니다!"
echo "   브라우저에서 http://localhost:$GATEWAY_PORT/docs 를 열어 Swagger UI를 확인하세요."