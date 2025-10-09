# 🚀 Hogak Arena 프로덕션 배포 가이드

## 📋 개요

이 문서는 Hogak Arena 프로젝트를 실제 프로덕션 서버 `sl-v20-gateway-prd-01.api.aisportstv.co.kr`에 배포하는 방법을 설명합니다.

## 🎯 배포 환경 정보

### 서버 정보
- **API 서버**: `sl-v20-gateway-prd-01.api.aisportstv.co.kr`
- **API 도메인**: `api.aisportstv.co.kr`
- **SSL 인증서**: Let's Encrypt 와일드카드 (*.aisportstv.co.kr)

### 아키텍처
```
┌─────────────────────────────────────────────────────────┐
│  API Server: sl-v20-gateway-prd-01.api.aisportstv.co.kr │
│  ├── Hogak Arena Backend Services                       │
│  ├── Nginx SSL Proxy                                    │
│  ├── /etc/ssl/aisportstv.co.kr/                         │
│  └── Auto Monitoring System                             │
└─────────────────┬───────────────────────────────────────┘
                  │ HTTPS
                  ▼
┌─────────────────────────────────────┐
│  Client                             │
│  ├── api.aisportstv.co.kr           │
│  └── External CMS Services          │
└─────────────────────────────────────┘
```

---

## 🔧 1단계: 서버 접속 및 환경 설정

### SSH 접속

```bash
# API 서버 접속
ssh hogak@sl-v20-gateway-prd-01.api.aisportstv.co.kr

# 또는 SSH 키 사용
ssh -i ~/.ssh/hogak_prod_key hogak@sl-v20-gateway-prd-01.api.aisportstv.co.kr
```

### 시스템 정보 확인

```bash
# 시스템 정보 확인
uname -a
cat /etc/os-release
free -h
df -h

# 네트워크 정보 확인
ip addr show
ss -tlnp | grep -E ':(3000|3001|443|80)'
```

### 필수 소프트웨어 확인

```bash
# Node.js 버전 확인
node --version
npm --version

# pnpm 설치 (필요시)
npm install -g pnpm

# PostgreSQL 클라이언트 확인
psql --version

# Redis 클라이언트 확인
redis-cli --version

# Nginx 확인
nginx -v
```

---

## 📦 2단계: 프로젝트 배포

### 소스 코드 배포

```bash
# 프로젝트 디렉토리 생성
sudo mkdir -p /opt/hogak_arena
sudo chown hogak:hogak /opt/hogak_arena

# 소스 코드 복사 (로컬에서)
rsync -avz --exclude node_modules --exclude .git \
    /home/onyxsard/workspace/sololite/ \
    hogak@sl-v20-gateway-prd-01.api.aisportstv.co.kr:/opt/hogak_arena/

# 또는 Git을 통한 배포
cd /opt/hogak_arena
git clone https://github.com/HOGAKCORP/hogak_arena.git .
```

### 의존성 설치 및 빌드

```bash
cd /opt/hogak_arena/backend

# 의존성 설치
pnpm install

# 프로덕션 빌드
pnpm run build:all

# 빌드 결과 확인
ls -la dist/
```

---

## 🔐 3단계: SSL 인증서 설정

### 기존 SSL 인증서 확인

```bash
# SSL 인증서 상태 확인
./scripts/check-existing-ssl-cert.sh

# 인증서 파일 구조 확인
ls -la /etc/ssl/aisportstv.co.kr/
```

### Nginx SSL 설정

```bash
# Nginx SSL 설정 생성
./scripts/ssl-certificate-manager.sh nginx

# Nginx 설정 테스트
sudo nginx -t

# Nginx 재시작
sudo systemctl reload nginx
```

### SSL 연결 테스트

```bash
# API 서버 SSL 테스트
curl -I https://api.aisportstv.co.kr/health

# CMS 서버 SSL 테스트  
# CMS 서버는 별도 관리

# SSL Labs 등급 확인 (웹 브라우저)
# https://www.ssllabs.com/ssltest/analyze.html?d=api.aisportstv.co.kr
```

---

## 🌐 4단계: Nginx 설정 최적화

### 프로덕션 Nginx 설정

```nginx
# /etc/nginx/sites-available/sololite-api-prod
upstream sololite_api {
    server 127.0.0.1:3000;
    server 127.0.0.1:3001 backup;
    keepalive 32;
}

# HTTP to HTTPS 리다이렉트
server {
    listen 80;
    listen [::]:80;
    server_name api.aisportstv.co.kr;
    
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# API Gateway HTTPS
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name api.aisportstv.co.kr;
    
    # SSL 설정
    ssl_certificate /etc/ssl/aisportstv.co.kr/fullchain.pem;
    ssl_certificate_key /etc/ssl/aisportstv.co.kr/privkey.pem;
    
    # 보안 헤더
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header X-Frame-Options DENY always;
    add_header X-Content-Type-Options nosniff always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # API 프록시
    location / {
        proxy_pass http://sololite_api;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 성능 최적화
        proxy_buffering on;
        proxy_buffer_size 4k;
        proxy_buffers 8 4k;
        proxy_busy_buffers_size 8k;
    }
    
    # 헬스체크
    location /health {
        proxy_pass http://sololite_api/health;
        access_log off;
    }
}

# CMS는 별도 서버에서 관리됨
```

---

## 🚀 5단계: 서비스 시작

### 환경변수 설정

```bash
# 프로덕션 환경변수 파일 생성
cd /opt/hogak_arena/backend
cp .env.local .env.production

# 환경변수 수정 (실제 값으로 변경)
nano .env.production
```

### 주요 환경변수 설정

```bash
# 데이터베이스 설정
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=sololite
DB_PASSWORD=secure_password

# Redis 설정
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=secure_redis_password

# JWT 설정
JWT_SECRET=your-super-secure-jwt-secret-for-production
JWT_REFRESH_SECRET=your-super-secure-refresh-secret

# CORS 설정
CORS_ORIGINS=https://api.aisportstv.co.kr

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
AUTH_RATE_LIMIT_MAX_REQUESTS=5
```

### 서비스 시작

```bash
# 프로덕션 모드로 서비스 시작
./scripts/service-manager.sh start prod

# 서비스 상태 확인
./scripts/service-manager.sh status

# 로그 확인
./scripts/service-manager.sh logs
```

---

## 📊 6단계: 모니터링 설정

### SSL 모니터링

```bash
# SSL 자동 모니터링 설정
./scripts/ansible-ssl-monitor.sh alerts

# 인증서 상태 확인
./scripts/check-existing-ssl-cert.sh
```

### 시스템 모니터링

```bash
# 시스템 리소스 모니터링
htop
iotop
netstat -tlnp

# 디스크 사용량 모니터링
df -h
du -sh /opt/sololite/logs/

# 로그 모니터링
tail -f /opt/sololite/backend/logs/combined.log
```

### 헬스체크 설정

```bash
# API 헬스체크
curl -f https://api.aisportstv.co.kr/health || echo "API 서버 문제"

# CMS 헬스체크
# CMS 서버는 별도 관리

# 데이터베이스 연결 확인
psql -h localhost -U sololite -d auth_service -c "SELECT 1;"

# Redis 연결 확인
redis-cli ping
```

---

## 🛡️ 7단계: 보안 설정

### 방화벽 설정

```bash
# UFW 방화벽 설정
sudo ufw enable
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw allow from 192.168.1.0/24 to any port 3000:3002  # 내부 네트워크

# 방화벽 상태 확인
sudo ufw status
```

### 파일 권한 설정

```bash
# 프로젝트 파일 권한
sudo chown -R sololite:sololite /opt/sololite
chmod 755 /opt/sololite/backend/scripts/*.sh

# SSL 인증서 권한
sudo chmod 644 /etc/ssl/aisportstv.co.kr/fullchain.pem
sudo chmod 600 /etc/ssl/aisportstv.co.kr/privkey.pem
sudo chown root:root /etc/ssl/aisportstv.co.kr/*
```

### 로그 보안

```bash
# 로그 파일 권한 설정
chmod 640 /opt/sololite/backend/logs/*.log
sudo chown sololite:adm /opt/sololite/backend/logs/*.log

# 로그 로테이션 설정
sudo tee /etc/logrotate.d/sololite << 'EOF'
/opt/sololite/backend/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 640 sololite adm
    postrotate
        systemctl reload nginx
    endscript
}
EOF
```

---

## 🔄 8단계: 자동 시작 설정

### 시스템 서비스 등록

```bash
# systemd 서비스 파일 생성
sudo tee /etc/systemd/system/sololite.service << 'EOF'
[Unit]
Description=SoloLite Backend Services
After=network.target postgresql.service redis.service

[Service]
Type=forking
User=sololite
Group=sololite
WorkingDirectory=/opt/sololite/backend
ExecStart=/opt/sololite/backend/scripts/service-manager.sh start prod
ExecStop=/opt/sololite/backend/scripts/service-manager.sh stop prod
ExecReload=/opt/sololite/backend/scripts/service-manager.sh restart prod
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# 서비스 활성화
sudo systemctl daemon-reload
sudo systemctl enable sololite
sudo systemctl start sololite
sudo systemctl status sololite
```

### Crontab 설정

```bash
# 자동 모니터링 작업 추가
(crontab -l 2>/dev/null; echo "# SoloLite 자동 모니터링") | crontab -
(crontab -l 2>/dev/null; echo "0 */6 * * * /opt/sololite/backend/scripts/check-existing-ssl-cert.sh") | crontab -
(crontab -l 2>/dev/null; echo "0 2 * * * /opt/sololite/scripts/ssl-auto-monitor.sh") | crontab -
(crontab -l 2>/dev/null; echo "0 3 * * 0 /opt/sololite/backend/scripts/ansible-ssl-monitor.sh sync") | crontab -
```

---

## 📋 9단계: 배포 검증

### 기능 테스트

```bash
# API 엔드포인트 테스트
curl -X GET https://api.aisportstv.co.kr/health
curl -X GET https://api.aisportstv.co.kr/api/v1/version

# CMS 접속 테스트
# CMS 서버는 별도 관리

# SSL 연결 테스트
openssl s_client -connect api.aisportstv.co.kr:443 -servername api.aisportstv.co.kr

# 보안 헤더 확인
curl -I https://api.aisportstv.co.kr/ | grep -E "(Strict-Transport-Security|X-Frame-Options|X-Content-Type-Options)"
```

### 성능 테스트

```bash
# 부하 테스트 (Apache Bench)
ab -n 1000 -c 10 https://api.aisportstv.co.kr/health

# 메모리 사용량 확인
ps aux | grep node | grep -v grep

# CPU 사용량 확인
top -p $(pgrep -f "node.*dist/apps")
```

---

## 🚨 10단계: 문제 해결

### 일반적인 문제들

#### 서비스가 시작되지 않는 경우

```bash
# 로그 확인
./scripts/service-manager.sh logs
tail -f /opt/sololite/backend/logs/error.log

# 포트 충돌 확인
sudo netstat -tlnp | grep -E ':(3000|3001|3002)'

# 프로세스 정리
pkill -f "node.*dist/apps"
```

#### SSL 연결 문제

```bash
# SSL 인증서 확인
./scripts/check-existing-ssl-cert.sh

# Nginx 설정 확인
sudo nginx -t
sudo systemctl status nginx

# 방화벽 확인
sudo ufw status
```

#### 데이터베이스 연결 문제

```bash
# PostgreSQL 상태 확인
sudo systemctl status postgresql

# 연결 테스트
psql -h localhost -U sololite -d auth_service -c "SELECT 1;"

# Redis 연결 테스트
redis-cli ping
```

---

## 📞 운영 체크리스트

### 일일 점검

- [ ] 서비스 상태 확인: `./scripts/service-manager.sh status`
- [ ] 헬스체크 실행: `curl -f https://api.aisportstv.co.kr/health`
- [ ] SSL 인증서 상태: `./scripts/check-existing-ssl-cert.sh`
- [ ] 로그 파일 크기 확인: `du -sh /opt/sololite/backend/logs/`

### 주간 점검

- [ ] 시스템 리소스 사용량 확인
- [ ] 보안 업데이트 적용
- [ ] 백업 상태 확인
- [ ] 성능 지표 검토

### 월간 점검

- [ ] 전체 시스템 보안 검토
- [ ] 로그 분석 및 정리
- [ ] 용량 계획 검토
- [ ] 재해 복구 테스트

---

## 🎯 최종 확인

### 성공적인 배포 확인 방법

1. **서비스 상태**: 모든 서비스가 정상 실행 중
2. **SSL 연결**: HTTPS 연결 성공, A+ 등급
3. **API 응답**: 모든 엔드포인트 정상 응답
4. **CMS 접속**: 관리자 패널 정상 접속
5. **모니터링**: 자동 모니터링 시스템 동작

### 예상 결과

- ✅ `https://api.aisportstv.co.kr` - API 서버 정상 동작
- ✅ CMS 서버는 별도 관리됨
- ✅ SSL Labs A+ 등급 달성
- ✅ 모든 보안 헤더 정상 응답
- ✅ 자동 모니터링 및 알림 시스템 동작

---

## 📞 지원 및 문의

- **문서**: `/opt/sololite/backend/docs/`
- **로그**: `/opt/sololite/backend/logs/`
- **설정**: `/opt/sololite/backend/scripts/`
- **모니터링**: `/var/log/ssl-monitor.log`

**SoloLite 프로덕션 배포가 성공적으로 완료되었습니다!** 🚀
