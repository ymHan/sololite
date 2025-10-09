# 🔐 SoloLite Ansible SSL 인증서 통합 가이드

## 📋 개요

이 문서는 `sl-v40-ansible-prd-01.op.aisportstv.co.kr`에서 Ansible을 통해 자동으로 생성되고 배포되는 SSL 인증서를 SoloLite 프로젝트에 통합하는 방법을 설명합니다.

## 🎯 아키텍처

```
┌─────────────────────────────────────┐
│  sl-v40-ansible-prd-01.op.aisportstv.co.kr │
│  (인증서 생성 및 배포 서버)                    │
│  ├── Ansible Playbook               │
│  ├── SSL 인증서 생성                 │
│  └── 자동 배포 시스템                 │
└─────────────────┬───────────────────┘
                  │ SSH/SCP
                  ▼
┌─────────────────────────────────────┐
│  SoloLite 프로덕션 서버              │
│  ├── /etc/ssl/aisportstv.co.kr/     │
│  ├── Nginx SSL 설정                 │
│  └── 자동 모니터링                  │
└─────────────────────────────────────┘
```

---

## 🔧 초기 설정

### 1단계: SSH 키 설정

```bash
# Ansible 서버용 SSH 키 생성
./scripts/ansible-ssl-monitor.sh ssh-key

# 공개 키를 Ansible 서버에 복사
ssh-copy-id -i ~/.ssh/ansible_id_rsa.pub ansible@sl-v40-ansible-prd-01.op.aisportstv.co.kr

# 또는 수동으로 공개 키 추가
cat ~/.ssh/ansible_id_rsa.pub
```

### 2단계: 연결 테스트

```bash
# Ansible 서버 연결 테스트
./scripts/ansible-ssl-monitor.sh connect
```

### 3단계: 원격 인증서 상태 확인

```bash
# Ansible 서버의 인증서 상태 확인
./scripts/ansible-ssl-monitor.sh remote-status
```

---

## 📊 인증서 관리 워크플로우

### 자동 배포 프로세스

1. **Ansible 서버에서 인증서 생성**
   - Let's Encrypt 또는 내부 CA를 통한 인증서 발급
   - 와일드카드 인증서 (*.aisportstv.co.kr) 생성

2. **자동 배포**
   - SCP/SSH를 통한 인증서 파일 전송
   - 대상 서버에 자동 배포

3. **SoloLite 서버에서 수신**
   - `/etc/ssl/aisportstv.co.kr/` 경로에 저장
   - Nginx 설정 자동 업데이트

### 수동 동기화 프로세스

```bash
# 1. 원격 인증서 상태 확인
./scripts/ansible-ssl-monitor.sh remote-status

# 2. 로컬과 원격 인증서 비교
./scripts/ansible-ssl-monitor.sh compare

# 3. 필요시 인증서 동기화
./scripts/ansible-ssl-monitor.sh sync

# 4. Nginx 재시작 확인
sudo systemctl status nginx
```

---

## 🔍 모니터링 및 알림

### 자동 모니터링 설정

```bash
# 인증서 만료 알림 설정
./scripts/ansible-ssl-monitor.sh alerts
```

이 명령어는 다음을 수행합니다:
- 인증서 만료일 확인
- 30일 이내 만료 시 경고
- 자동 모니터링 스크립트 생성
- Crontab에 일일 체크 작업 추가

### 모니터링 로그 확인

```bash
# SSL 모니터링 로그 확인
sudo tail -f /var/log/ssl-monitor.log

# Crontab 작업 확인
crontab -l | grep ssl
```

---

## 🛡️ 보안 설정

### SSH 키 보안

```bash
# SSH 키 권한 설정
chmod 600 ~/.ssh/ansible_id_rsa
chmod 644 ~/.ssh/ansible_id_rsa.pub

# SSH 설정 파일 수정
cat >> ~/.ssh/config << EOF
Host ansible-ssl
    HostName sl-v40-ansible-prd-01.op.aisportstv.co.kr
    User ansible
    IdentityFile ~/.ssh/ansible_id_rsa
    StrictHostKeyChecking no
EOF
```

### 인증서 파일 보안

```bash
# 인증서 파일 권한 설정
sudo chmod 644 /etc/ssl/aisportstv.co.kr/aisportstv.co.kr.crt
sudo chmod 600 /etc/ssl/aisportstv.co.kr/aisportstv.co.kr.key
sudo chown root:root /etc/ssl/aisportstv.co.kr/aisportstv.co.kr.*
```

---

## 🔧 Ansible 서버 연동

### Ansible 상태 확인

```bash
# Ansible 서버의 실행 상태 확인
./scripts/ansible-ssl-monitor.sh ansible-status
```

### 배포 스케줄 확인

```bash
# Ansible 서버의 배포 스케줄 확인
ssh -i ~/.ssh/ansible_id_rsa ansible@sl-v40-ansible-prd-01.op.aisportstv.co.kr "
    echo '=== Crontab 작업 ==='
    crontab -l | grep -i ssl || echo 'SSL 관련 cron 작업 없음'
    
    echo
    echo '=== 최근 배포 로그 ==='
    find /var/log -name '*ssl*' -o -name '*cert*' -o -name '*ansible*' | head -10
"
```

---

## 📋 운영 체크리스트

### 일일 점검

- [ ] 인증서 만료일 확인
- [ ] SSL 연결 상태 확인
- [ ] Ansible 서버 연결 상태 확인
- [ ] 모니터링 로그 검토

### 주간 점검

- [ ] 원격 인증서 상태 확인
- [ ] 로컬과 원격 인증서 비교
- [ ] 보안 헤더 응답 확인
- [ ] Ansible 배포 상태 확인

### 월간 점검

- [ ] 전체 SSL 설정 검토
- [ ] 보안 정책 업데이트
- [ ] 백업 시스템 검증
- [ ] 재해 복구 테스트

---

## 🚨 문제 해결

### 일반적인 문제들

#### 1. SSH 연결 실패

```bash
# SSH 연결 디버깅
ssh -v -i ~/.ssh/ansible_id_rsa ansible@sl-v40-ansible-prd-01.op.aisportstv.co.kr

# 네트워크 연결 확인
ping sl-v40-ansible-prd-01.op.aisportstv.co.kr

# SSH 키 권한 확인
ls -la ~/.ssh/ansible_id_rsa*
```

#### 2. 인증서 동기화 실패

```bash
# 원격 파일 존재 확인
ssh -i ~/.ssh/ansible_id_rsa ansible@sl-v40-ansible-prd-01.op.aisportstv.co.kr "
    ls -la /etc/ssl/aisportstv.co.kr/
"

# 로컬 디렉토리 권한 확인
ls -la /etc/ssl/aisportstv.co.kr/

# 수동 파일 복사
scp -i ~/.ssh/ansible_id_rsa ansible@sl-v40-ansible-prd-01.op.aisportstv.co.kr:/etc/ssl/aisportstv.co.kr/* /etc/ssl/aisportstv.co.kr/
```

#### 3. Nginx 설정 오류

```bash
# Nginx 설정 테스트
sudo nginx -t

# Nginx 로그 확인
sudo tail -f /var/log/nginx/error.log

# SSL 설정 확인
sudo nginx -T | grep -A 20 "ssl_certificate"
```

---

## 📊 성능 최적화

### SSH 연결 최적화

```bash
# SSH 설정 최적화
cat >> ~/.ssh/config << EOF
Host ansible-ssl
    HostName sl-v40-ansible-prd-01.op.aisportstv.co.kr
    User ansible
    IdentityFile ~/.ssh/ansible_id_rsa
    Compression yes
    ServerAliveInterval 60
    ServerAliveCountMax 3
    TCPKeepAlive yes
EOF
```

### 자동 동기화 설정

```bash
# 자동 동기화 스크립트 생성
sudo tee /opt/sololite/scripts/auto-sync-ssl.sh << 'EOF'
#!/bin/bash
# SSL 인증서 자동 동기화 스크립트

LOG_FILE="/var/log/ssl-auto-sync.log"
SSL_SCRIPT="/opt/sololite/backend/scripts/ansible-ssl-monitor.sh"

echo "$(date): SSL 자동 동기화 시작" >> $LOG_FILE

# 인증서 비교
if ! $SSL_SCRIPT compare >/dev/null 2>&1; then
    echo "$(date): 인증서 차이 발견, 동기화 시작" >> $LOG_FILE
    $SSL_SCRIPT sync >> $LOG_FILE 2>&1
    echo "$(date): 동기화 완료" >> $LOG_FILE
else
    echo "$(date): 인증서 동일, 동기화 불필요" >> $LOG_FILE
fi
EOF

sudo chmod +x /opt/sololite/scripts/auto-sync-ssl.sh

# Crontab에 자동 동기화 작업 추가 (매일 오전 2시)
(crontab -l 2>/dev/null; echo "0 2 * * * /opt/sololite/scripts/auto-sync-ssl.sh") | crontab -
```

---

## 🎯 최종 확인

### 성공적인 통합 확인 방법

1. **Ansible 서버 연결**: `./scripts/ansible-ssl-monitor.sh connect`
2. **인증서 동기화**: `./scripts/ansible-ssl-monitor.sh sync`
3. **SSL 연결 테스트**: `curl -I https://api.aisportstv.co.kr/health`
4. **모니터링 설정**: `./scripts/ansible-ssl-monitor.sh alerts`

### 예상 결과

- ✅ Ansible 서버 SSH 연결 성공
- ✅ 인증서 자동 동기화 동작
- ✅ HTTPS 연결 정상 동작
- ✅ 자동 모니터링 시스템 동작

---

## 📞 지원 및 문의

- **문서**: `/opt/sololite/backend/docs/ANSIBLE-SSL-INTEGRATION-GUIDE.md`
- **스크립트**: `/opt/sololite/backend/scripts/ansible-ssl-monitor.sh`
- **로그**: `/var/log/ssl-monitor.log`, `/var/log/ssl-auto-sync.log`
- **설정**: `~/.ssh/config`, `/etc/crontab`

**Ansible 기반 SSL 인증서 관리 시스템과 SoloLite가 완벽하게 통합되었습니다!** 🚀
