# 🔐 SoloLite 기존 SSL 인증서 활용 가이드

## 📋 개요

이 문서는 서버에 이미 설치된 `/etc/ssl/aisportstv.co.kr/` 경로의 와일드카드 SSL 인증서를 SoloLite 프로젝트에 활용하는 방법을 설명합니다.

## 🎯 현재 상황

- **기존 인증서 위치**: `/etc/ssl/aisportstv.co.kr/`
- **인증서 타입**: 와일드카드 인증서 (*.aisportstv.co.kr)
- **도메인**: api.aisportstv.co.kr, cms.aisportstv.co.kr

---

## 📊 기존 SSL 인증서 확인

### 인증서 상태 확인 스크립트 실행

```bash
# 기존 SSL 인증서 상태 확인
./scripts/check-existing-ssl-cert.sh
```

이 스크립트는 다음을 확인합니다:
- 인증서 파일 존재 여부
- 인증서 만료일 및 유효성
- 와일드카드 도메인 지원 확인
- SSL 연결 테스트
- 보안 헤더 검증

---

## 🌐 Nginx SSL 설정 (기존 인증서 활용)

### Nginx SSL 설정 파일 생성

```nginx
# /etc/nginx/sites-available/sololite-ssl
# SoloLite HTTPS 프록시 설정 (기존 와일드카드 인증서 활용)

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
    server_name api.aisportstv.co.kr admin.aisportstv.co.kr;
    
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
    
    # 기존 와일드카드 인증서 사용
    ssl_certificate /etc/ssl/aisportstv.co.kr/aisportstv.co.kr.crt;
    ssl_certificate_key /etc/ssl/aisportstv.co.kr/aisportstv.co.kr.key;
    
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

# Admin Panel HTTPS 설정
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name admin.aisportstv.co.kr;
    
    # 기존 와일드카드 인증서 사용
    ssl_certificate /etc/ssl/aisportstv.co.kr/aisportstv.co.kr.crt;
    ssl_certificate_key /etc/ssl/aisportstv.co.kr/aisportstv.co.kr.key;
    
    # 업스트림 서버 설정
    upstream sololite_admin {
        server 127.0.0.1:3002;
        keepalive 16;
    }
    
    # Admin 프록시 설정
    location / {
        proxy_pass http://sololite_admin;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 🔧 SSL 설정 적용 방법

### 1단계: 인증서 상태 확인

```bash
# 기존 SSL 인증서 상태 확인
./scripts/check-existing-ssl-cert.sh
```

### 2단계: Nginx 설정 적용

```bash
# Nginx SSL 설정 생성
./scripts/ssl-certificate-manager.sh nginx

# Nginx 설정 테스트
sudo nginx -t

# Nginx 재시작
sudo systemctl reload nginx
```

### 3단계: SSL 연결 테스트

```bash
# SSL 연결 테스트
curl -I https://api.aisportstv.co.kr/health
curl -I https://admin.aisportstv.co.kr/

# SSL Labs 등급 확인 (웹 브라우저에서)
# https://www.ssllabs.com/ssltest/analyze.html?d=api.aisportstv.co.kr
```

---

## 🔍 인증서 파일 구조 확인

### 실제 인증서 파일 구조 (Let's Encrypt)

```
/etc/ssl/aisportstv.co.kr/
├── fullchain.pem             # Let's Encrypt 전체 인증서 체인
├── privkey.pem               # 개인 키
├── cert.pem                  # 도메인 인증서 (선택사항)
└── chain.pem                 # 중간 인증서 (선택사항)
```

### 파일 권한 확인

```bash
# 인증서 파일 권한 확인
ls -la /etc/ssl/aisportstv.co.kr/

# 권한 수정 (필요시)
sudo chmod 644 /etc/ssl/aisportstv.co.kr/fullchain.pem
sudo chmod 600 /etc/ssl/aisportstv.co.kr/privkey.pem
```

---

## 🛡️ 보안 설정 검증

### SSL 연결 테스트

```bash
# OpenSSL을 통한 SSL 연결 테스트
openssl s_client -connect api.aisportstv.co.kr:443 -servername api.aisportstv.co.kr

# 인증서 정보 확인
openssl x509 -in /etc/ssl/aisportstv.co.kr/fullchain.pem -text -noout
```

### 보안 헤더 검증

```bash
# 보안 헤더 확인
curl -I https://api.aisportstv.co.kr/

# HSTS 헤더 확인
curl -I https://api.aisportstv.co.kr/ | grep -i "strict-transport-security"

# CSP 헤더 확인
curl -I https://api.aisportstv.co.kr/ | grep -i "content-security-policy"
```

---

## 📊 모니터링 및 유지보수

### 인증서 만료일 모니터링

```bash
# 인증서 만료일 확인
openssl x509 -in /etc/ssl/aisportstv.co.kr/fullchain.pem -enddate -noout

# 자동 모니터링 스크립트 (cron 설정)
# 0 9 * * 1 /opt/sololite/backend/scripts/check-existing-ssl-cert.sh
```

### 정기적인 보안 검증

```bash
# 주간 보안 검증
./scripts/check-existing-ssl-cert.sh

# SSL Labs 등급 확인
# https://www.ssllabs.com/ssltest/analyze.html?d=api.aisportstv.co.kr
```

---

## 🚨 문제 해결

### 일반적인 문제들

#### 1. 인증서 파일을 찾을 수 없는 경우

```bash
# 인증서 파일 위치 확인
sudo find /etc/ssl -name "*.crt" -type f
sudo find /etc/ssl -name "*.key" -type f

# 파일 이름 확인
ls -la /etc/ssl/aisportstv.co.kr/
```

#### 2. 권한 문제

```bash
# 파일 권한 수정
sudo chown root:root /etc/ssl/aisportstv.co.kr/*
sudo chmod 644 /etc/ssl/aisportstv.co.kr/*.crt
sudo chmod 600 /etc/ssl/aisportstv.co.kr/*.key
```

#### 3. Nginx 설정 오류

```bash
# Nginx 설정 테스트
sudo nginx -t

# Nginx 로그 확인
sudo tail -f /var/log/nginx/error.log
```

#### 4. SSL 연결 실패

```bash
# 포트 확인
sudo netstat -tlnp | grep :443

# 방화벽 확인
sudo ufw status
```

---

## 📋 체크리스트

### 배포 전 확인사항

- [ ] 기존 SSL 인증서 파일 존재 확인
- [ ] 인증서 만료일 확인 (30일 이상 남음)
- [ ] 와일드카드 도메인 지원 확인
- [ ] Nginx 설정 파일 생성
- [ ] SSL 연결 테스트 통과
- [ ] 보안 헤더 응답 확인

### 배포 후 확인사항

- [ ] HTTPS 접속 정상 동작
- [ ] HTTP에서 HTTPS 리다이렉트 동작
- [ ] SSL Labs 등급 A+ 달성
- [ ] 모든 보안 헤더 응답
- [ ] 모니터링 시스템 설정

---

## 🎯 최종 확인

### 성공적인 SSL 설정 확인 방법

1. **브라우저 테스트**: `https://api.aisportstv.co.kr/health`
2. **SSL Labs 테스트**: A+ 등급 달성
3. **보안 헤더 확인**: 모든 필수 헤더 응답
4. **자동 리다이렉트**: HTTP → HTTPS 자동 전환

### 예상 결과

- ✅ HTTPS 연결 성공
- ✅ 보안 경고 없음
- ✅ A+ SSL Labs 등급
- ✅ 완전한 보안 헤더 응답

---

## 📞 지원 및 문의

- **문서**: `/opt/sololite/backend/docs/EXISTING-SSL-SETUP-GUIDE.md`
- **스크립트**: `/opt/sololite/backend/scripts/check-existing-ssl-cert.sh`
- **설정**: `/etc/nginx/sites-available/sololite-ssl`

**기존 SSL 인증서를 활용하여 SoloLite의 HTTPS 보안을 완벽하게 설정하세요!** 🚀
