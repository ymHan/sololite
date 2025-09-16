#!/bin/bash

# SoliLite API Gateway 온프레미스 배포 스크립트

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 로그 함수
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 배포 디렉토리 설정
DEPLOY_DIR="/opt/sololite"
BACKUP_DIR="/opt/sololite/backups"
LOG_DIR="/opt/sololite/logs"
SERVICE_NAME="api-gateway"

log_info "SoliLite API Gateway 배포 시작..."

# 1. 필요한 디렉토리 생성
log_info "배포 디렉토리 생성..."
sudo mkdir -p $DEPLOY_DIR
sudo mkdir -p $BACKUP_DIR
sudo mkdir -p $LOG_DIR

# 2. 백업 생성
if [ -d "$DEPLOY_DIR/backend" ]; then
    log_info "기존 배포 백업 생성..."
    BACKUP_NAME="backend-$(date +%Y%m%d-%H%M%S)"
    sudo cp -r $DEPLOY_DIR/backend $BACKUP_DIR/$BACKUP_NAME
    log_info "백업 완료: $BACKUP_DIR/$BACKUP_NAME"
fi

# 3. 새 코드 배포
log_info "새 코드 배포..."
sudo cp -r . $DEPLOY_DIR/backend

# 4. 의존성 설치
log_info "의존성 설치..."
cd $DEPLOY_DIR/backend
sudo npm install -g pnpm
sudo pnpm install --frozen-lockfile --prod

# 5. 빌드
log_info "애플리케이션 빌드..."
sudo pnpm build

# 6. 권한 설정
log_info "파일 권한 설정..."
sudo chown -R nodejs:nodejs $DEPLOY_DIR
sudo chmod +x $DEPLOY_DIR/backend/apps/api-gateway/dist/apps/api-gateway/main.js

# 7. 환경 변수 설정
log_info "환경 변수 설정..."
if [ ! -f "$DEPLOY_DIR/.env.production" ]; then
    log_warn "환경 변수 파일이 없습니다. .env.production 파일을 생성해주세요."
fi

# 8. PM2 설정
log_info "PM2 설정..."
cd $DEPLOY_DIR/backend/apps/api-gateway
sudo -u nodejs pm2 delete $SERVICE_NAME 2>/dev/null || true
sudo -u nodejs pm2 start ecosystem.config.js --env production
sudo -u nodejs pm2 save

# 9. systemd 서비스 설정 (선택사항)
if [ "$1" = "--systemd" ]; then
    log_info "systemd 서비스 설정..."
    sudo tee /etc/systemd/system/$SERVICE_NAME.service > /dev/null <<EOF
[Unit]
Description=SoliLite API Gateway
After=network.target

[Service]
Type=simple
User=nodejs
WorkingDirectory=$DEPLOY_DIR/backend/apps/api-gateway
ExecStart=/usr/bin/node dist/apps/api-gateway/main.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
EOF

    sudo systemctl daemon-reload
    sudo systemctl enable $SERVICE_NAME
    log_info "systemd 서비스 설정 완료"
fi

# 10. 헬스체크
log_info "헬스체크 수행..."
sleep 5

if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    log_info "✅ 배포 성공! API Gateway가 정상적으로 실행 중입니다."
    log_info "Swagger 문서: https://api.aisportstv.co.kr/api/docs"
    log_info "헬스체크: https://api.aisportstv.co.kr/health"
    log_info "로컬 헬스체크: http://localhost:3000/health"
else
    log_error "❌ 배포 실패! 헬스체크에 실패했습니다."
    log_error "로그 확인: sudo pm2 logs $SERVICE_NAME"
    exit 1
fi

log_info "배포 완료!"
