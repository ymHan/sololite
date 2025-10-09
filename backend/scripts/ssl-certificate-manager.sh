#!/bin/bash

# 🔐 SoloLite SSL 인증서 관리 스크립트
# 
# 기능:
# - SSL 인증서 생성 및 갱신
# - Let's Encrypt 자동 인증서 발급
# - 인증서 상태 모니터링
# - 백업 및 복구

set -euo pipefail

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 설정
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SSL_DIR="/etc/ssl/aisportstv.co.kr"
SSL_PRIVATE_DIR="/etc/ssl/aisportstv.co.kr"
DOMAINS=("api.aisportstv.co.kr" "cms.aisportstv.co.kr")
EMAIL="admin@aisportstv.co.kr"
CERT_SOURCE_SERVER="sl-v40-ansible-prd-01.op.aisportstv.co.kr"

# 로그 함수
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# SSL 디렉토리 생성
create_ssl_directories() {
    log_info "SSL 디렉토리 생성 중..."
    
    sudo mkdir -p "$SSL_DIR"
    sudo mkdir -p "$SSL_PRIVATE_DIR"
    sudo chmod 755 "$SSL_DIR"
    sudo chmod 700 "$SSL_PRIVATE_DIR"
    
    log_success "SSL 디렉토리 생성 완료"
}

# 자체 서명 인증서 생성 (개발용)
generate_self_signed_cert() {
    local domain=$1
    log_info "$domain 자체 서명 인증서 생성 중..."
    
    # 개인 키 생성
    sudo openssl genrsa -out "$SSL_PRIVATE_DIR/$domain.key" 4096
    
    # CSR 생성
    sudo openssl req -new -key "$SSL_PRIVATE_DIR/$domain.key" \
        -out "$SSL_DIR/$domain.csr" \
        -subj "/C=KR/ST=Seoul/L=Seoul/O=SoloLite/OU=IT/CN=$domain"
    
    # 자체 서명 인증서 생성
    sudo openssl x509 -req -days 365 \
        -in "$SSL_DIR/$domain.csr" \
        -signkey "$SSL_PRIVATE_DIR/$domain.key" \
        -out "$SSL_DIR/$domain.crt"
    
    # 권한 설정
    sudo chmod 600 "$SSL_PRIVATE_DIR/$domain.key"
    sudo chmod 644 "$SSL_DIR/$domain.crt"
    
    log_success "$domain 자체 서명 인증서 생성 완료"
}

# Let's Encrypt 인증서 발급
generate_letsencrypt_cert() {
    log_info "Let's Encrypt 인증서 발급 중..."
    
    # Certbot 설치 확인
    if ! command -v certbot &> /dev/null; then
        log_info "Certbot 설치 중..."
        sudo apt update
        sudo apt install -y certbot python3-certbot-nginx
    fi
    
    # 도메인 목록 생성
    local domain_args=""
    for domain in "${DOMAINS[@]}"; do
        domain_args="$domain_args -d $domain"
    done
    
    # 인증서 발급
    sudo certbot --nginx $domain_args --email "$EMAIL" --agree-tos --non-interactive
    
    log_success "Let's Encrypt 인증서 발급 완료"
}

# 인증서 상태 확인
check_certificate_status() {
    log_info "인증서 상태 확인 중..."
    
    for domain in "${DOMAINS[@]}"; do
        echo "📋 $domain 인증서 상태:"
        
        if [ -f "$SSL_DIR/$domain.crt" ]; then
            # 인증서 정보 출력
            echo "  📄 인증서 파일: $SSL_DIR/$domain.crt"
            
            # 발급자 정보
            local issuer=$(sudo openssl x509 -in "$SSL_DIR/$domain.crt" -issuer -noout | sed 's/issuer=//')
            echo "  🏢 발급자: $issuer"
            
            # 유효 기간
            local not_before=$(sudo openssl x509 -in "$SSL_DIR/$domain.crt" -startdate -noout | sed 's/notBefore=//')
            local not_after=$(sudo openssl x509 -in "$SSL_DIR/$domain.crt" -enddate -noout | sed 's/notAfter=//')
            echo "  📅 유효 기간: $not_before ~ $not_after"
            
            # 만료일 계산
            local expiry_date=$(sudo openssl x509 -in "$SSL_DIR/$domain.crt" -enddate -noout | cut -d= -f2)
            local expiry_epoch=$(date -d "$expiry_date" +%s)
            local current_epoch=$(date +%s)
            local days_remaining=$(( (expiry_epoch - current_epoch) / 86400 ))
            
            if [ $days_remaining -gt 30 ]; then
                log_success "  ✅ 만료일: $expiry_date ($days_remaining일 남음)"
            elif [ $days_remaining -gt 0 ]; then
                log_warning "  ⚠️ 만료일: $expiry_date ($days_remaining일 남음) - 갱신 필요"
            else
                log_error "  🔴 인증서 만료됨: $expiry_date"
            fi
            
            # SSL 연결 테스트
            echo "  🔗 SSL 연결 테스트:"
            if timeout 10 openssl s_client -connect "$domain:443" -servername "$domain" </dev/null 2>/dev/null | grep -q "Verify return code: 0"; then
                log_success "    ✅ SSL 연결 성공"
            else
                log_error "    🔴 SSL 연결 실패"
            fi
        else
            log_error "  🔴 인증서 파일 없음: $SSL_DIR/$domain.crt"
        fi
        echo
    done
}

# 인증서 갱신
renew_certificates() {
    log_info "인증서 갱신 중..."
    
    if command -v certbot &> /dev/null; then
        sudo certbot renew --quiet
        sudo systemctl reload nginx
        log_success "인증서 갱신 완료"
    else
        log_error "Certbot이 설치되지 않았습니다"
        exit 1
    fi
}

# 인증서 백업
backup_certificates() {
    local backup_dir="$PROJECT_ROOT/backups/ssl/$(date +%Y%m%d_%H%M%S)"
    
    log_info "인증서 백업 중... ($backup_dir)"
    
    mkdir -p "$backup_dir"
    
    for domain in "${DOMAINS[@]}"; do
        if [ -f "$SSL_DIR/$domain.crt" ]; then
            sudo cp "$SSL_DIR/$domain.crt" "$backup_dir/"
            sudo cp "$SSL_PRIVATE_DIR/$domain.key" "$backup_dir/"
            log_success "$domain 인증서 백업 완료"
        fi
    done
    
    # 권한 설정
    sudo chown -R $(whoami):$(whoami) "$backup_dir"
    chmod 600 "$backup_dir"/*.key
    chmod 644 "$backup_dir"/*.crt
    
    log_success "인증서 백업 완료: $backup_dir"
}

# SSL 보안 테스트
test_ssl_security() {
    log_info "SSL 보안 테스트 실행 중..."
    
    for domain in "${DOMAINS[@]}"; do
        echo "🔍 $domain 보안 테스트:"
        
        # SSL Labs API 테스트 (실제 도메인인 경우)
        if [[ "$domain" != *.local ]]; then
            log_info "  SSL Labs 등급 확인 중..."
            local grade=$(curl -s "https://api.ssllabs.com/api/v3/analyze?host=$domain&publish=off&startNew=on&all=done" | jq -r '.endpoints[0].grade // "N/A"')
            echo "  📊 SSL Labs 등급: $grade"
        fi
        
        # 보안 헤더 확인
        log_info "  보안 헤더 확인 중..."
        local headers=$(curl -sI "https://$domain" 2>/dev/null || echo "")
        
        if echo "$headers" | grep -q "Strict-Transport-Security"; then
            log_success "    ✅ HSTS 헤더 존재"
        else
            log_error "    🔴 HSTS 헤더 누락"
        fi
        
        if echo "$headers" | grep -q "Content-Security-Policy"; then
            log_success "    ✅ CSP 헤더 존재"
        else
            log_error "    🔴 CSP 헤더 누락"
        fi
        
        echo
    done
}

# Nginx SSL 설정 생성
generate_nginx_ssl_config() {
    local config_file="/etc/nginx/sites-available/sololite-ssl"
    
    log_info "Nginx SSL 설정 생성 중..."
    
    sudo tee "$config_file" > /dev/null << 'EOF'
# SoloLite HTTPS 프록시 설정

# SSL 설정 최적화
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-SHA384;
ssl_prefer_server_ciphers off;
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 10m;
ssl_session_tickets off;

# 보안 헤더
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
add_header X-Frame-Options DENY always;
add_header X-Content-Type-Options nosniff always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;

# HTTP to HTTPS 리다이렉트
server {
    listen 80;
    listen [::]:80;
    server_name api.aisportstv.co.kr cms.aisportstv.co.kr;
    
    # Let's Encrypt ACME Challenge
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }
    
    # 모든 HTTP 트래픽을 HTTPS로 리다이렉트
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# API Gateway HTTPS 설정
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name api.aisportstv.co.kr;
    
    # SSL 인증서 설정 (Let's Encrypt fullchain)
    ssl_certificate /etc/ssl/aisportstv.co.kr/fullchain.pem;
    ssl_certificate_key /etc/ssl/aisportstv.co.kr/privkey.pem;
    
    # 업스트림 서버 설정
    upstream sololite_api {
        server 127.0.0.1:3000;
        server 127.0.0.1:3001 backup;
        keepalive 32;
    }
    
    # API 프록시 설정
    location / {
        proxy_pass http://sololite_api;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 타임아웃 설정
        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
    }
    
    # 헬스체크 엔드포인트
    location /health {
        proxy_pass http://sololite_api/health;
        access_log off;
    }
}

# CMS Panel HTTPS 설정
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name cms.aisportstv.co.kr;
    
    # SSL 인증서 설정 (Let's Encrypt fullchain)
    ssl_certificate /etc/ssl/aisportstv.co.kr/fullchain.pem;
    ssl_certificate_key /etc/ssl/aisportstv.co.kr/privkey.pem;
    
    # 업스트림 서버 설정
    upstream sololite_cms {
        server 127.0.0.1:3002;
        keepalive 16;
    }
    
    # CMS 프록시 설정
    location / {
        proxy_pass http://sololite_cms;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

    # 사이트 활성화
    sudo ln -sf "$config_file" /etc/nginx/sites-enabled/
    
    # Nginx 설정 테스트
    if sudo nginx -t; then
        sudo systemctl reload nginx
        log_success "Nginx SSL 설정 적용 완료"
    else
        log_error "Nginx 설정 오류"
        exit 1
    fi
}

# 도움말 출력
show_help() {
    echo "🔐 SoloLite SSL 인증서 관리 스크립트"
    echo "===================================="
    echo
    echo "사용법: $0 [옵션]"
    echo
    echo "옵션:"
    echo "  setup           초기 SSL 설정 (디렉토리 생성, 자체 서명 인증서)"
    echo "  letsencrypt     Let's Encrypt 인증서 발급"
    echo "  status          인증서 상태 확인"
    echo "  renew           인증서 갱신"
    echo "  backup          인증서 백업"
    echo "  test            SSL 보안 테스트"
    echo "  nginx           Nginx SSL 설정 생성"
    echo "  help            이 도움말 표시"
    echo
    echo "예시:"
    echo "  $0 setup        # 개발용 자체 서명 인증서 설정"
    echo "  $0 letsencrypt  # 프로덕션용 Let's Encrypt 인증서 발급"
    echo "  $0 status       # 인증서 상태 확인"
    echo "  $0 renew        # 인증서 갱신"
}

# 메인 함수
main() {
    case "${1:-help}" in
        "setup")
            create_ssl_directories
            for domain in "${DOMAINS[@]}"; do
                generate_self_signed_cert "$domain"
            done
            generate_nginx_ssl_config
            log_success "SSL 설정 완료"
            ;;
        "letsencrypt")
            create_ssl_directories
            generate_letsencrypt_cert
            log_success "Let's Encrypt 인증서 발급 완료"
            ;;
        "status")
            check_certificate_status
            ;;
        "renew")
            renew_certificates
            ;;
        "backup")
            backup_certificates
            ;;
        "test")
            test_ssl_security
            ;;
        "nginx")
            generate_nginx_ssl_config
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# 스크립트 실행
main "$@"
