#!/bin/bash

# AISportsTV API Gateway Nginx 설정 스크립트

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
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

log_debug() {
    echo -e "${BLUE}[DEBUG]${NC} $1"
}

DOMAIN="api.aisportstv.co.kr"
NGINX_CONFIG_DIR="/etc/nginx/sites-available"
NGINX_ENABLED_DIR="/etc/nginx/sites-enabled"

log_info "AISportsTV API Gateway Nginx 설정 시작..."

# 1. Nginx 설치 확인
if ! command -v nginx > /dev/null 2>&1; then
    log_info "Nginx 설치 중..."
    sudo apt update
    sudo apt install -y nginx
else
    log_info "✅ Nginx가 이미 설치되어 있습니다."
fi

# 2. Let's Encrypt Certbot 설치
if ! command -v certbot > /dev/null 2>&1; then
    log_info "Certbot 설치 중..."
    sudo apt install -y certbot python3-certbot-nginx
else
    log_info "✅ Certbot이 이미 설치되어 있습니다."
fi

# 3. 웹 루트 디렉토리 생성
log_info "웹 루트 디렉토리 생성..."
sudo mkdir -p /var/www/html

# 4. Nginx 설정 파일 복사
log_info "Nginx 설정 파일 설치..."
sudo cp nginx/api-gateway.conf $NGINX_CONFIG_DIR/api-gateway

# 5. 기본 Nginx 사이트 비활성화
if [ -f "$NGINX_ENABLED_DIR/default" ]; then
    log_info "기본 Nginx 사이트 비활성화..."
    sudo rm -f $NGINX_ENABLED_DIR/default
fi

# 6. API Gateway 사이트 활성화
log_info "API Gateway 사이트 활성화..."
sudo ln -sf $NGINX_CONFIG_DIR/api-gateway $NGINX_ENABLED_DIR/api-gateway

# 7. Nginx 설정 테스트
log_info "Nginx 설정 테스트..."
if sudo nginx -t; then
    log_info "✅ Nginx 설정이 올바릅니다."
else
    log_error "❌ Nginx 설정에 오류가 있습니다."
    exit 1
fi

# 8. Nginx 재시작
log_info "Nginx 재시작..."
sudo systemctl restart nginx
sudo systemctl enable nginx

# 9. 방화벽 설정
log_info "방화벽 설정..."
if command -v ufw > /dev/null 2>&1; then
    sudo ufw allow 'Nginx Full'
    sudo ufw allow OpenSSH
    log_info "✅ 방화벽 규칙이 설정되었습니다."
fi

# 10. SSL 인증서 발급
log_info "SSL 인증서 발급 중..."
if sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email admin@aisportstv.co.kr; then
    log_info "✅ SSL 인증서가 성공적으로 발급되었습니다."
else
    log_warn "⚠️  SSL 인증서 발급에 실패했습니다. 수동으로 발급해주세요:"
    log_warn "sudo certbot --nginx -d $DOMAIN"
fi

# 11. Certbot 자동 갱신 설정
log_info "Certbot 자동 갱신 설정..."
if sudo crontab -l 2>/dev/null | grep -q certbot; then
    log_info "✅ Certbot 자동 갱신이 이미 설정되어 있습니다."
else
    (sudo crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet") | sudo crontab -
    log_info "✅ Certbot 자동 갱신이 설정되었습니다."
fi

# 12. 최종 테스트
log_info "최종 연결 테스트..."
sleep 5

if curl -f -k https://$DOMAIN/health > /dev/null 2>&1; then
    log_info "✅ HTTPS 연결이 성공적으로 작동합니다!"
    log_info "API Gateway URL: https://$DOMAIN"
    log_info "Swagger 문서: https://$DOMAIN/api/docs"
    log_info "헬스체크: https://$DOMAIN/health"
else
    log_warn "⚠️  HTTPS 연결 테스트에 실패했습니다."
    log_warn "API Gateway가 실행 중인지 확인해주세요."
    log_warn "로컬 테스트: curl -f http://localhost:3000/health"
fi

log_info "Nginx 설정 완료!"

# 사용법 안내
echo ""
echo "=========================================="
echo "설정 완료! 다음 단계를 수행하세요:"
echo "=========================================="
echo "1. API Gateway 실행:"
echo "   cd /opt/sololite/backend/apps/api-gateway"
echo "   sudo pm2 start ecosystem.config.js --env production"
echo ""
echo "2. 상태 확인:"
echo "   sudo systemctl status nginx"
echo "   sudo pm2 status"
echo ""
echo "3. 로그 확인:"
echo "   sudo tail -f /var/log/nginx/api-gateway-access.log"
echo "   sudo pm2 logs api-gateway"
echo ""
echo "4. SSL 인증서 갱신 (필요시):"
echo "   sudo certbot renew"
echo "=========================================="
