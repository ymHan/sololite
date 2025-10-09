#!/bin/bash

# 🔐 Ansible SSL 인증서 모니터링 스크립트
# sl-v40-ansible-prd-01.op.aisportstv.co.kr에서 배포되는 인증서 관리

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
CERT_SOURCE_SERVER="sl-v40-ansible-prd-01.op.aisportstv.co.kr"
DOMAINS=("api.aisportstv.co.kr" "cms.aisportstv.co.kr")
ANSIBLE_USER="ansible"
ANSIBLE_SSH_KEY="/home/$(whoami)/.ssh/ansible_id_rsa"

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

# SSH 연결 테스트
test_ansible_connection() {
    log_info "Ansible 서버 연결 테스트 중..."
    
    if [ ! -f "$ANSIBLE_SSH_KEY" ]; then
        log_error "Ansible SSH 키가 없습니다: $ANSIBLE_SSH_KEY"
        log_info "SSH 키를 생성하거나 경로를 확인하세요"
        return 1
    fi
    
    # SSH 키 권한 확인
    chmod 600 "$ANSIBLE_SSH_KEY"
    
    # 연결 테스트
    if ssh -i "$ANSIBLE_SSH_KEY" -o ConnectTimeout=10 -o BatchMode=yes "$ANSIBLE_USER@$CERT_SOURCE_SERVER" "echo 'SSH 연결 성공'" 2>/dev/null; then
        log_success "Ansible 서버 SSH 연결 성공"
        return 0
    else
        log_error "Ansible 서버 SSH 연결 실패"
        log_info "다음을 확인하세요:"
        log_info "1. SSH 키 파일 존재: $ANSIBLE_SSH_KEY"
        log_info "2. Ansible 서버 접근 권한"
        log_info "3. 네트워크 연결 상태"
        return 1
    fi
}

# Ansible 서버에서 인증서 상태 확인
check_remote_certificate_status() {
    log_info "Ansible 서버의 인증서 상태 확인 중..."
    
    local remote_cert_info=$(ssh -i "$ANSIBLE_SSH_KEY" "$ANSIBLE_USER@$CERT_SOURCE_SERVER" "
        echo '=== 원격 인증서 상태 ==='
        if [ -f '/etc/ssl/aisportstv.co.kr/fullchain.pem' ]; then
            echo '인증서 파일 존재 (Let'\''s Encrypt fullchain.pem)'
            echo '발급자:'
            openssl x509 -in /etc/ssl/aisportstv.co.kr/fullchain.pem -issuer -noout | sed 's/issuer=//'
            echo '주체:'
            openssl x509 -in /etc/ssl/aisportstv.co.kr/fullchain.pem -subject -noout | sed 's/subject=//'
            echo '유효 기간:'
            openssl x509 -in /etc/ssl/aisportstv.co.kr/fullchain.pem -dates -noout
            echo 'SAN 도메인:'
            openssl x509 -in /etc/ssl/aisportstv.co.kr/fullchain.pem -text -noout | grep -A1 'Subject Alternative Name' | tail -1
        else
            echo '인증서 파일 없음'
        fi
    " 2>/dev/null)
    
    if [ $? -eq 0 ]; then
        echo "$remote_cert_info"
        log_success "원격 인증서 상태 확인 완료"
    else
        log_error "원격 인증서 상태 확인 실패"
    fi
}

# 로컬 인증서와 원격 인증서 비교
compare_certificates() {
    log_info "로컬과 원격 인증서 비교 중..."
    
    if [ ! -f "$SSL_DIR/fullchain.pem" ]; then
        log_warning "로컬 인증서 파일이 없습니다: $SSL_DIR/fullchain.pem"
        return 1
    fi
    
    # 원격 인증서 해시 가져오기
    local remote_hash=$(ssh -i "$ANSIBLE_SSH_KEY" "$ANSIBLE_USER@$CERT_SOURCE_SERVER" "openssl x509 -in /etc/ssl/aisportstv.co.kr/fullchain.pem -noout -hash 2>/dev/null" || echo "")
    
    # 로컬 인증서 해시 계산
    local local_hash=$(openssl x509 -in "$SSL_DIR/fullchain.pem" -noout -hash 2>/dev/null || echo "")
    
    if [ -z "$remote_hash" ]; then
        log_error "원격 인증서 해시를 가져올 수 없습니다"
        return 1
    fi
    
    if [ -z "$local_hash" ]; then
        log_error "로컬 인증서 해시를 계산할 수 없습니다"
        return 1
    fi
    
    echo "🔍 인증서 해시 비교:"
    echo "  원격: $remote_hash"
    echo "  로컬: $local_hash"
    
    if [ "$remote_hash" = "$local_hash" ]; then
        log_success "인증서가 동일합니다 (최신 상태)"
        return 0
    else
        log_warning "인증서가 다릅니다 (업데이트 필요)"
        return 1
    fi
}

# 인증서 동기화
sync_certificates() {
    log_info "인증서 동기화 중..."
    
    # 백업 디렉토리 생성
    local backup_dir="$PROJECT_ROOT/backups/ssl/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$backup_dir"
    
    # 기존 인증서 백업
    if [ -f "$SSL_DIR/fullchain.pem" ]; then
        sudo cp "$SSL_DIR/fullchain.pem" "$backup_dir/"
        sudo cp "$SSL_DIR/privkey.pem" "$backup_dir/"
        log_success "기존 인증서 백업 완료: $backup_dir"
    fi
    
    # 원격에서 인증서 다운로드
    log_info "원격 인증서 다운로드 중..."
    
    if scp -i "$ANSIBLE_SSH_KEY" "$ANSIBLE_USER@$CERT_SOURCE_SERVER:/etc/ssl/aisportstv.co.kr/fullchain.pem" "$SSL_DIR/" 2>/dev/null; then
        log_success "인증서 파일 다운로드 완료 (fullchain.pem)"
    else
        log_error "인증서 파일 다운로드 실패"
        return 1
    fi
    
    if scp -i "$ANSIBLE_SSH_KEY" "$ANSIBLE_USER@$CERT_SOURCE_SERVER:/etc/ssl/aisportstv.co.kr/privkey.pem" "$SSL_DIR/" 2>/dev/null; then
        log_success "개인 키 파일 다운로드 완료 (privkey.pem)"
    else
        log_error "개인 키 파일 다운로드 실패"
        return 1
    fi
    
    # 파일 권한 설정
    sudo chmod 644 "$SSL_DIR/fullchain.pem"
    sudo chmod 600 "$SSL_DIR/privkey.pem"
    sudo chown root:root "$SSL_DIR/fullchain.pem"
    sudo chown root:root "$SSL_DIR/privkey.pem"
    
    log_success "인증서 동기화 완료"
    
    # Nginx 재시작
    if sudo systemctl reload nginx; then
        log_success "Nginx 설정 다시 로드 완료"
    else
        log_error "Nginx 설정 다시 로드 실패"
    fi
}

# Ansible 플레이북 실행 상태 확인
check_ansible_status() {
    log_info "Ansible 실행 상태 확인 중..."
    
    local ansible_status=$(ssh -i "$ANSIBLE_SSH_KEY" "$ANSIBLE_USER@$CERT_SOURCE_SERVER" "
        echo '=== Ansible 상태 ==='
        if command -v ansible-playbook >/dev/null 2>&1; then
            echo 'Ansible 설치됨'
            ansible-playbook --version | head -1
        else
            echo 'Ansible 미설치'
        fi
        
        echo
        echo '=== 최근 실행 로그 ==='
        if [ -d '/var/log/ansible' ]; then
            ls -la /var/log/ansible/ | tail -5
        else
            echo 'Ansible 로그 디렉토리 없음'
        fi
        
        echo
        echo '=== 프로세스 상태 ==='
        ps aux | grep ansible | grep -v grep || echo '실행 중인 Ansible 프로세스 없음'
    " 2>/dev/null)
    
    if [ $? -eq 0 ]; then
        echo "$ansible_status"
        log_success "Ansible 상태 확인 완료"
    else
        log_error "Ansible 상태 확인 실패"
    fi
}

# 인증서 만료 알림 설정
setup_certificate_alerts() {
    log_info "인증서 만료 알림 설정 중..."
    
    # 인증서 만료일 확인
    local expiry_date=$(openssl x509 -in "$SSL_DIR/fullchain.pem" -enddate -noout | cut -d= -f2)
    local expiry_epoch=$(date -d "$expiry_date" +%s)
    local current_epoch=$(date +%s)
    local days_remaining=$(( (expiry_epoch - current_epoch) / 86400 ))
    
    echo "📅 인증서 만료 정보:"
    echo "  만료일: $expiry_date"
    echo "  남은 일수: $days_remaining일"
    
    if [ $days_remaining -le 30 ]; then
        log_warning "인증서 만료가 30일 이내입니다!"
        log_info "Ansible 서버에서 새 인증서 배포를 확인하세요"
        
        # 알림 이메일 전송 (선택사항)
        # echo "SSL 인증서 만료 경고: $days_remaining일 남음" | mail -s "SSL 인증서 만료 경고" admin@aisportstv.co.kr
    else
        log_success "인증서 만료까지 충분한 시간이 남았습니다"
    fi
    
    # 자동 모니터링 스크립트 생성
    local monitor_script="/opt/sololite/scripts/ssl-auto-monitor.sh"
    sudo tee "$monitor_script" > /dev/null << EOF
#!/bin/bash
# SSL 인증서 자동 모니터링 스크립트

SSL_DIR="/etc/ssl/aisportstv.co.kr"
ALERT_DAYS=30

if [ -f "\$SSL_DIR/fullchain.pem" ]; then
    expiry_date=\$(openssl x509 -in "\$SSL_DIR/fullchain.pem" -enddate -noout | cut -d= -f2)
    expiry_epoch=\$(date -d "\$expiry_date" +%s)
    current_epoch=\$(date +%s)
    days_remaining=\$(( (expiry_epoch - current_epoch) / 86400 ))
    
    if [ \$days_remaining -le \$ALERT_DAYS ]; then
        echo "\$(date): SSL 인증서 만료 경고 - \$days_remaining일 남음" >> /var/log/ssl-monitor.log
        # 추가 알림 로직 (이메일, 슬랙 등)
    fi
fi
EOF
    
    sudo chmod +x "$monitor_script"
    
    # Crontab에 모니터링 작업 추가
    (crontab -l 2>/dev/null; echo "0 9 * * * $monitor_script") | crontab -
    
    log_success "자동 모니터링 설정 완료"
}

# SSH 키 생성 도우미
generate_ssh_key() {
    log_info "Ansible 서버용 SSH 키 생성 중..."
    
    if [ ! -f "$ANSIBLE_SSH_KEY" ]; then
        ssh-keygen -t rsa -b 4096 -f "$ANSIBLE_SSH_KEY" -N "" -C "sololite-ansible-ssl"
        chmod 600 "$ANSIBLE_SSH_KEY"
        log_success "SSH 키 생성 완료: $ANSIBLE_SSH_KEY"
        
        echo "📋 다음 단계:"
        echo "1. 공개 키를 Ansible 서버에 복사하세요:"
        echo "   ssh-copy-id -i $ANSIBLE_SSH_KEY.pub $ANSIBLE_USER@$CERT_SOURCE_SERVER"
        echo "2. 또는 수동으로 공개 키를 추가하세요:"
        cat "$ANSIBLE_SSH_KEY.pub"
    else
        log_info "SSH 키가 이미 존재합니다: $ANSIBLE_SSH_KEY"
    fi
}

# 도움말 출력
show_help() {
    echo "🔐 SoloLite Ansible SSL 인증서 모니터링 스크립트"
    echo "==============================================="
    echo
    echo "사용법: $0 [옵션]"
    echo
    echo "옵션:"
    echo "  connect          Ansible 서버 연결 테스트"
    echo "  remote-status    원격 인증서 상태 확인"
    echo "  compare          로컬과 원격 인증서 비교"
    echo "  sync             인증서 동기화"
    echo "  ansible-status   Ansible 실행 상태 확인"
    echo "  alerts           인증서 만료 알림 설정"
    echo "  ssh-key          SSH 키 생성"
    echo "  help             이 도움말 표시"
    echo
    echo "예시:"
    echo "  $0 connect       # Ansible 서버 연결 테스트"
    echo "  $0 remote-status # 원격 인증서 상태 확인"
    echo "  $0 sync          # 인증서 동기화"
    echo "  $0 alerts        # 만료 알림 설정"
}

# 메인 함수
main() {
    case "${1:-help}" in
        "connect")
            test_ansible_connection
            ;;
        "remote-status")
            if test_ansible_connection; then
                check_remote_certificate_status
            fi
            ;;
        "compare")
            if test_ansible_connection; then
                compare_certificates
            fi
            ;;
        "sync")
            if test_ansible_connection; then
                sync_certificates
            fi
            ;;
        "ansible-status")
            if test_ansible_connection; then
                check_ansible_status
            fi
            ;;
        "alerts")
            setup_certificate_alerts
            ;;
        "ssh-key")
            generate_ssh_key
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# 스크립트 실행
main "$@"
