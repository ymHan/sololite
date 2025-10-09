#!/bin/bash

# 🔐 기존 SSL 인증서 확인 스크립트
# aisportstv.co.kr 와일드카드 인증서 상태 확인

set -euo pipefail

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 설정
SSL_DIR="/etc/ssl/aisportstv.co.kr"
CERT_FILE="$SSL_DIR/fullchain.pem"
KEY_FILE="$SSL_DIR/privkey.pem"
DOMAINS=("api.aisportstv.co.kr" "cms.aisportstv.co.kr")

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

# 인증서 파일 존재 확인
check_certificate_files() {
    log_info "SSL 인증서 파일 확인 중..."
    
    if [ -f "$CERT_FILE" ]; then
        log_success "인증서 파일 존재: $CERT_FILE"
        
        # 파일 권한 확인
        local cert_perms=$(ls -l "$CERT_FILE" | awk '{print $1}')
        echo "  📄 인증서 권한: $cert_perms"
        
        # 파일 크기 확인
        local cert_size=$(ls -lh "$CERT_FILE" | awk '{print $5}')
        echo "  📏 인증서 크기: $cert_size"
    else
        log_error "인증서 파일 없음: $CERT_FILE"
        return 1
    fi
    
    if [ -f "$KEY_FILE" ]; then
        log_success "개인 키 파일 존재: $KEY_FILE"
        
        # 파일 권한 확인
        local key_perms=$(ls -l "$KEY_FILE" | awk '{print $1}')
        echo "  🔑 키 권한: $key_perms"
        
        # 파일 크기 확인
        local key_size=$(ls -lh "$KEY_FILE" | awk '{print $5}')
        echo "  📏 키 크기: $key_size"
    else
        log_error "개인 키 파일 없음: $KEY_FILE"
        return 1
    fi
}

# 인증서 정보 분석
analyze_certificate() {
    log_info "인증서 정보 분석 중..."
    
    if [ ! -f "$CERT_FILE" ]; then
        log_error "인증서 파일이 없습니다"
        return 1
    fi
    
    echo "📋 인증서 상세 정보:"
    echo "===================="
    
    # 발급자 정보
    local issuer=$(sudo openssl x509 -in "$CERT_FILE" -issuer -noout | sed 's/issuer=//')
    echo "🏢 발급자: $issuer"
    
    # 주체 정보
    local subject=$(sudo openssl x509 -in "$CERT_FILE" -subject -noout | sed 's/subject=//')
    echo "📝 주체: $subject"
    
    # 유효 기간
    local not_before=$(sudo openssl x509 -in "$CERT_FILE" -startdate -noout | sed 's/notBefore=//')
    local not_after=$(sudo openssl x509 -in "$CERT_FILE" -enddate -noout | sed 's/notAfter=//')
    echo "📅 유효 기간: $not_before ~ $not_after"
    
    # SAN (Subject Alternative Names) 확인
    local sans=$(sudo openssl x509 -in "$CERT_FILE" -text -noout | grep -A1 "Subject Alternative Name" | tail -1 | sed 's/.*DNS://g' | tr ',' '\n' | sed 's/^ *//')
    echo "🌐 지원 도메인 (SAN):"
    echo "$sans" | while read -r san; do
        if [ -n "$san" ]; then
            echo "  - $san"
        fi
    done
    
    # 만료일 계산
    local expiry_date=$(sudo openssl x509 -in "$CERT_FILE" -enddate -noout | cut -d= -f2)
    local expiry_epoch=$(date -d "$expiry_date" +%s)
    local current_epoch=$(date +%s)
    local days_remaining=$(( (expiry_epoch - current_epoch) / 86400 ))
    
    echo "⏰ 만료 상태:"
    if [ $days_remaining -gt 30 ]; then
        log_success "  ✅ 만료일: $expiry_date ($days_remaining일 남음)"
    elif [ $days_remaining -gt 0 ]; then
        log_warning "  ⚠️ 만료일: $expiry_date ($days_remaining일 남음) - 갱신 필요"
    else
        log_error "  🔴 인증서 만료됨: $expiry_date"
    fi
    
    # 키 길이 확인
    local key_length=$(sudo openssl x509 -in "$CERT_FILE" -text -noout | grep "Public-Key:" | awk '{print $2}')
    echo "🔐 공개 키 길이: $key_length"
    
    # 서명 알고리즘
    local sig_alg=$(sudo openssl x509 -in "$CERT_FILE" -text -noout | grep "Signature Algorithm:" | head -1 | awk '{print $3}')
    echo "✍️ 서명 알고리즘: $sig_alg"
}

# 와일드카드 도메인 지원 확인
check_wildcard_support() {
    log_info "와일드카드 도메인 지원 확인 중..."
    
    if [ ! -f "$CERT_FILE" ]; then
        log_error "인증서 파일이 없습니다"
        return 1
    fi
    
    # SAN에서 와일드카드 확인
    local wildcard_found=false
    local sans=$(sudo openssl x509 -in "$CERT_FILE" -text -noout | grep -A1 "Subject Alternative Name" | tail -1)
    
    if echo "$sans" | grep -q "\*\.aisportstv\.co\.kr"; then
        log_success "와일드카드 인증서 확인: *.aisportstv.co.kr"
        wildcard_found=true
    else
        log_warning "와일드카드 인증서를 찾을 수 없습니다"
    fi
    
    # 각 도메인별 지원 확인
    echo "🌐 도메인 지원 확인:"
    for domain in "${DOMAINS[@]}"; do
        if echo "$sans" | grep -q "$domain\|\\*\.aisportstv\.co\.kr"; then
            log_success "  ✅ $domain 지원됨"
        else
            log_error "  🔴 $domain 지원되지 않음"
        fi
    done
}

# SSL 연결 테스트
test_ssl_connections() {
    log_info "SSL 연결 테스트 중..."
    
    for domain in "${DOMAINS[@]}"; do
        echo "🔗 $domain SSL 연결 테스트:"
        
        # SSL 연결 테스트 (타임아웃 10초)
        if timeout 10 openssl s_client -connect "$domain:443" -servername "$domain" </dev/null 2>/dev/null | grep -q "Verify return code: 0"; then
            log_success "  ✅ SSL 연결 성공"
            
            # 연결된 인증서 정보 확인
            local connected_cert_info=$(timeout 5 openssl s_client -connect "$domain:443" -servername "$domain" </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer 2>/dev/null || echo "정보 없음")
            echo "  📋 연결된 인증서: $connected_cert_info"
        else
            log_error "  🔴 SSL 연결 실패"
        fi
        echo
    done
}

# 보안 헤더 테스트
test_security_headers() {
    log_info "보안 헤더 테스트 중..."
    
    for domain in "${DOMAINS[@]}"; do
        echo "🛡️ $domain 보안 헤더 테스트:"
        
        # HTTPS 연결 테스트
        local headers=$(curl -sI "https://$domain" 2>/dev/null || echo "")
        
        if [ -n "$headers" ]; then
            # HSTS 헤더 확인
            if echo "$headers" | grep -q "Strict-Transport-Security"; then
                local hsts_value=$(echo "$headers" | grep "Strict-Transport-Security" | cut -d: -f2 | tr -d '\r')
                log_success "  ✅ HSTS: $hsts_value"
            else
                log_error "  🔴 HSTS 헤더 누락"
            fi
            
            # CSP 헤더 확인
            if echo "$headers" | grep -q "Content-Security-Policy"; then
                log_success "  ✅ CSP 헤더 존재"
            else
                log_warning "  ⚠️ CSP 헤더 누락"
            fi
            
            # X-Frame-Options 확인
            if echo "$headers" | grep -q "X-Frame-Options"; then
                local xfo_value=$(echo "$headers" | grep "X-Frame-Options" | cut -d: -f2 | tr -d '\r')
                log_success "  ✅ X-Frame-Options: $xfo_value"
            else
                log_warning "  ⚠️ X-Frame-Options 헤더 누락"
            fi
        else
            log_error "  🔴 HTTPS 연결 실패"
        fi
        echo
    done
}

# Nginx 설정 확인
check_nginx_config() {
    log_info "Nginx SSL 설정 확인 중..."
    
    # Nginx 설정 파일 확인
    local nginx_config="/etc/nginx/sites-available/sololite-ssl"
    
    if [ -f "$nginx_config" ]; then
        log_success "Nginx SSL 설정 파일 존재: $nginx_config"
        
        # SSL 인증서 경로 확인
        if grep -q "/etc/ssl/aisportstv.co.kr/fullchain.pem" "$nginx_config"; then
            log_success "  ✅ SSL 인증서 경로 올바름"
        else
            log_error "  🔴 SSL 인증서 경로 불일치"
        fi
        
        # SSL 키 경로 확인
        if grep -q "/etc/ssl/aisportstv.co.kr/privkey.pem" "$nginx_config"; then
            log_success "  ✅ SSL 키 경로 올바름"
        else
            log_error "  🔴 SSL 키 경로 불일치"
        fi
        
        # 도메인 설정 확인
        for domain in "${DOMAINS[@]}"; do
            if grep -q "$domain" "$nginx_config"; then
                log_success "  ✅ $domain 설정됨"
            else
                log_warning "  ⚠️ $domain 설정 누락"
            fi
        done
    else
        log_warning "Nginx SSL 설정 파일 없음: $nginx_config"
    fi
}

# 메인 함수
main() {
    echo "🔐 aisportstv.co.kr SSL 인증서 상태 확인"
    echo "========================================"
    echo
    
    # 1. 인증서 파일 확인
    check_certificate_files
    echo
    
    # 2. 인증서 정보 분석
    analyze_certificate
    echo
    
    # 3. 와일드카드 지원 확인
    check_wildcard_support
    echo
    
    # 4. SSL 연결 테스트
    test_ssl_connections
    
    # 5. 보안 헤더 테스트
    test_security_headers
    
    # 6. Nginx 설정 확인
    check_nginx_config
    
    echo "✅ SSL 인증서 확인 완료"
}

# 스크립트 실행
main "$@"
