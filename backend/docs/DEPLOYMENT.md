# SoloLite 프로덕션 배포 가이드

## 🚀 서버 정보
- **서버명**: sl-v20-gateway-prd-01
- **배포 경로**: /opt/sololite
- **서비스 사용자**: sololite
- **도메인**: api.aisportstv.co.kr

## 📋 사전 요구사항

### 1. 서버 환경
- Ubuntu 20.04 LTS 이상
- Node.js 18.x 이상
- pnpm 8.x 이상
- PostgreSQL 13.x 이상
- Nginx 1.18 이상

### 2. 네트워크 설정
- **공인 IP**: 110.93.129.25 (로컬 개발용)
- **내부 IP**: 192.168.1.123 (프로덕션용)

### 3. 데이터베이스
- **호스트**: 192.168.1.123
- **포트**: 5432 (Primary), 5433 (Replica)
- **사용자**: postgres
- **데이터베이스**: 
  - auth_service
  - admin_service
  - camera_service
  - partner_service
  - bullmq_service
  - wza_monitor_service
  - media_router_service
  - gateway_service

## 🔧 배포 단계

### 1단계: 자동 배포 실행
```bash
# 로컬에서 실행
cd /home/onyxsard/workspace/sololite/backend
./deploy-production.sh
```

### 2단계: 서버 접속 및 설정
```bash
# 서버 접속
ssh onyxsard@sl-v20-gateway-prd-01

# 서비스 디렉토리 이동
cd /opt/sololite

# 서비스 사용자 확인
sudo useradd -r -s /bin/false sololite

# 소유권 설정
sudo chown -R sololite:sololite /opt/sololite
```

### 3단계: systemd 서비스 설치 및 시작
```bash
# 서비스 시작
sudo ./production-start.sh

# 서비스 상태 확인
sudo systemctl status sololite-api-*
```

### 4단계: Nginx 설정
```bash
# Nginx 설정 파일 복사
sudo cp nginx/sololite.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/sololite.conf /etc/nginx/sites-enabled/

# Nginx 설정 테스트
sudo nginx -t

# Nginx 재시작
sudo systemctl restart nginx
```

### 5단계: SSL 인증서 설정
```bash
# Let's Encrypt 인증서 발급 (권장)
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.aisportstv.co.kr -d bullmq.aisportstv.co.kr

# 또는 기존 인증서 사용
# sudo cp your-cert.crt /etc/ssl/certs/aisportstv.co.kr.crt
# sudo cp your-key.key /etc/ssl/private/aisportstv.co.kr.key
```

## 📊 서비스 포트 구성

| 서비스 | 포트 | 프로토콜 | 용도 |
|--------|------|----------|------|
| API Gateway | 3000 | HTTP | 외부 API 진입점 |
| Auth Service | 50051 | gRPC | 인증 서비스 |
| Admin Service | 50052 | gRPC | 관리자 서비스 |
| Camera Service | 50053 | gRPC | 카메라 서비스 |
| Partner Service | 50054 | gRPC | 파트너 서비스 |
| BullMQ Service | 50055/3006 | gRPC/HTTP | 큐 관리 서비스 |
| WZA Monitor | 50056 | gRPC | Wowza 모니터링 |
| Media Router | 50057 | gRPC | 미디어 라우팅 |

## 🔍 모니터링 및 로그

### 서비스 상태 확인
```bash
# 모든 서비스 상태
sudo systemctl status sololite-api-*

# 특정 서비스 상태
sudo systemctl status sololite-api-gateway

# 서비스 재시작
sudo systemctl restart sololite-api-gateway
```

### 로그 확인
```bash
# 실시간 로그 확인
sudo journalctl -u sololite-api-gateway -f

# 최근 로그 확인
sudo journalctl -u sololite-api-* --since "1 hour ago"

# Nginx 로그
sudo tail -f /var/log/nginx/sololite_access.log
sudo tail -f /var/log/nginx/sololite_error.log
```

### 포트 사용 상태 확인
```bash
# 포트 사용 상태
sudo netstat -tlnp | grep -E ':(3000|5005[1-7])'

# 프로세스 확인
ps aux | grep node | grep sololite
```

## 🌐 API 엔드포인트

### 주요 엔드포인트
- **API Gateway**: https://api.aisportstv.co.kr
- **Swagger 문서**: https://api.aisportstv.co.kr/docs
- **헬스 체크**: https://api.aisportstv.co.kr/v1/gateway/health
- **BullMQ 관리**: https://bullmq.aisportstv.co.kr (선택사항)

### API 경로 구조
- `/v1/auth/*` - 인증 관련 API
- `/v1/admin/*` - 관리자 관련 API
- `/v1/camera/*` - 카메라 관련 API
- `/v1/partner/*` - 파트너 관련 API
- `/v1/wza-monitor/*` - Wowza 모니터링 API

## 🚨 문제 해결

### 서비스 시작 실패
1. 로그 확인: `sudo journalctl -u sololite-api-gateway -n 50`
2. 포트 충돌 확인: `sudo netstat -tlnp | grep :3000`
3. 권한 확인: `ls -la /opt/sololite`
4. 환경변수 확인: `sudo systemctl show sololite-api-gateway`

### 데이터베이스 연결 실패
1. DB 서버 연결 확인: `telnet 192.168.1.123 5432`
2. 방화벽 확인: `sudo ufw status`
3. PostgreSQL 상태 확인: `sudo systemctl status postgresql`

### Nginx 오류
1. 설정 파일 문법 확인: `sudo nginx -t`
2. Nginx 로그 확인: `sudo tail -f /var/log/nginx/error.log`
3. 포트 바인딩 확인: `sudo netstat -tlnp | grep :80`

## 📞 지원

문제가 발생하면 다음 정보와 함께 문의하세요:
- 서비스 로그: `sudo journalctl -u sololite-api-* --since "1 hour ago"`
- 시스템 상태: `sudo systemctl status sololite-api-*`
- 포트 상태: `sudo netstat -tlnp | grep -E ':(3000|5005[1-7])'`
- Nginx 로그: `sudo tail -20 /var/log/nginx/error.log`
