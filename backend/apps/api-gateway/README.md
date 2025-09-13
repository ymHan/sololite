# SoliLite API Gateway

SoliLite 마이크로서비스 아키텍처의 API 게이트웨이입니다.

## 🚀 주요 기능

- **API 라우팅**: 모든 마이크로서비스로의 요청 라우팅
- **인증 및 인가**: JWT 및 API 키 기반 인증
- **Swagger 문서화**: 통합 API 문서 제공
- **헬스체크**: 서비스 상태 모니터링
- **로깅**: 요청/응답 로깅 및 메트릭 수집
- **프록시**: 백엔드 서비스로의 요청 프록시

## 📋 요구사항

- Node.js 18+
- pnpm

## 🛠️ 설치 및 실행

### 개발 환경

```bash
# 의존성 설치
pnpm install

# API Gateway 개발 서버 실행
pnpm serve api-gateway

# 또는 모든 서비스 동시 실행
pnpm dev

# 특정 서비스만 실행
pnpm serve api-partner  # 포트 3001
pnpm serve api-bullmq   # 포트 3002
```

## 🔧 환경 설정

### 개발 환경

```bash
# API Gateway 설정
PORT=3000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# JWT 설정
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=1h

# 서비스 URL 설정
API_PARTNER_URL=http://localhost:3001
API_BULLMQ_URL=http://localhost:3002

# 로깅 설정
LOG_LEVEL=info
```

### 온프레미스 프로덕션 환경 (api.aisportstv.co.kr)

```bash
# 기본 설정
NODE_ENV=production
PORT=3000

# CORS 설정 (AISportsTV 도메인)
ALLOWED_ORIGINS=https://aisportstv.co.kr,https://admin.aisportstv.co.kr,https://www.aisportstv.co.kr

# JWT 설정 (보안 강화)
JWT_SECRET=your-super-secure-production-jwt-secret-key-change-this
JWT_EXPIRES_IN=8h

# 백엔드 서비스 URL (내부 서비스)
API_PARTNER_URL=http://localhost:3001
API_BULLMQ_URL=http://localhost:3002

# 로깅 설정 (프로덕션)
LOG_LEVEL=warn
LOG_FILE_PATH=/opt/sololite/logs

# 보안 설정
API_KEY_SECRET=your-api-key-secret
ALLOWED_IPS=192.168.1.0/24,10.0.0.0/8
```

## 📚 API 문서

서버 실행 후 다음 URL에서 Swagger 문서를 확인할 수 있습니다:

- **Swagger UI**: 
  - 개발: http://localhost:3000/api/docs
  - 프로덕션: https://api.aisportstv.co.kr/api/docs
- **헬스체크**: 
  - 개발: http://localhost:3000/health
  - 프로덕션: https://api.aisportstv.co.kr/health

## 🔐 인증

### API 키 인증

모든 요청에는 `X-API-Key` 헤더가 필요합니다:

```bash
# 개발 환경
curl -H "X-API-Key: your-api-key" http://localhost:3000/api/partner/health

# 프로덕션 환경
curl -H "X-API-Key: your-api-key" https://api.aisportstv.co.kr/api/partner/health
```

### JWT 인증

특정 엔드포인트는 JWT 토큰이 필요합니다:

```bash
# 개발 환경
curl -H "Authorization: Bearer your-jwt-token" \
     -H "X-API-Key: your-api-key" \
     http://localhost:3000/gateway/services

# 프로덕션 환경
curl -H "Authorization: Bearer your-jwt-token" \
     -H "X-API-Key: your-api-key" \
     https://api.aisportstv.co.kr/gateway/services
```

## 🛣️ 라우팅 규칙

| 경로 | 대상 서비스 | 설명 |
|------|-------------|------|
| `/api/partner/*` | api-partner | 파트너 관련 API |
| `/api/queue/*` | api-bullmq | 큐 관리 API |
| `/gateway/*` | api-gateway | 게이트웨이 관리 API |
| `/health` | api-gateway | 헬스체크 |

## 📊 모니터링

### 헬스체크 엔드포인트

- `GET /health` - 기본 헬스체크
- `GET /health/detailed` - 상세 헬스체크
- `GET /health/services` - 서비스별 헬스체크
- `GET /health/metrics` - 시스템 메트릭

### 게이트웨이 관리

- `GET /gateway/status` - 게이트웨이 상태
- `GET /gateway/services` - 등록된 서비스 목록
- `GET /gateway/routes` - 라우팅 규칙
- `GET /gateway/metrics` - 게이트웨이 메트릭

## 🏢 온프레미스 배포

### 빌드

```bash
# 전체 프로젝트 빌드
pnpm build

# API Gateway만 빌드
pnpm build api-gateway
```

### 온프레미스 환경 설정

```bash
# 프로덕션 환경 변수 설정
export NODE_ENV=production
export PORT=3000
export JWT_SECRET=your-production-secret-key
export API_PARTNER_URL=http://internal-server:3001
export API_BULLMQ_URL=http://internal-server:3002
export ALLOWED_ORIGINS=http://internal-frontend:8080,https://internal-admin:8081
```

### 프로덕션 실행

```bash
# 빌드된 애플리케이션 실행
node dist/apps/api-gateway/main.js

# 또는 PM2로 실행 (권장)
pm2 start dist/apps/api-gateway/main.js --name api-gateway
pm2 startup
pm2 save
```

### 시스템 서비스 등록 (systemd)

```bash
# 서비스 파일 생성
sudo tee /etc/systemd/system/api-gateway.service > /dev/null <<EOF
[Unit]
Description=SoliLite API Gateway
After=network.target

[Service]
Type=simple
User=nodejs
WorkingDirectory=/opt/sololite/backend
ExecStart=/usr/bin/node dist/apps/api-gateway/main.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
EOF

# 서비스 활성화
sudo systemctl daemon-reload
sudo systemctl enable api-gateway
    sudo systemctl start api-gateway
```

### Nginx 리버스 프록시 설정 (api.aisportstv.co.kr)

```bash
# Nginx 설정 자동 설치
cd apps/api-gateway
sudo ./scripts/setup-nginx.sh

# 또는 수동 설정
sudo cp nginx/api-gateway.conf /etc/nginx/sites-available/api-gateway
sudo ln -s /etc/nginx/sites-available/api-gateway /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# SSL 인증서 발급 (Let's Encrypt)
sudo certbot --nginx -d api.aisportstv.co.kr
```

### 도메인 설정 확인

```bash
# DNS 설정 확인
nslookup api.aisportstv.co.kr

# SSL 인증서 확인
curl -I https://api.aisportstv.co.kr/health

# 연결 테스트
curl -H "X-API-Key: your-api-key" https://api.aisportstv.co.kr/health
```

## 🧪 테스트

```bash
# 단위 테스트
pnpm test api-gateway

# E2E 테스트
pnpm test:e2e api-gateway

# 커버리지
pnpm test:cov api-gateway
```

## 📝 로깅

게이트웨이는 구조화된 로깅을 제공합니다:

- **요청 로깅**: 모든 HTTP 요청/응답
- **에러 로깅**: 상세한 에러 정보
- **메트릭 로깅**: 성능 메트릭
- **헬스체크 로깅**: 서비스 상태 변경

## 🔧 개발

### 프로젝트 구조

```
src/
├── controllers/     # 컨트롤러
├── services/        # 서비스
├── modules/         # 모듈
├── guards/          # 인증 가드
├── interceptors/    # 인터셉터
├── environments/    # 환경 설정
└── assets/          # 정적 자원
```

### 새로운 서비스 추가

1. `services` 환경 변수에 새 서비스 URL 추가
2. `ProxyService`에서 라우팅 규칙 추가
3. `GatewayService`에서 서비스 등록

## 🚨 문제 해결

### 일반적인 문제

1. **포트 충돌**: `PORT` 환경 변수 확인
2. **CORS 오류**: `ALLOWED_ORIGINS` 설정 확인
3. **인증 실패**: API 키 및 JWT 설정 확인
4. **프록시 오류**: 백엔드 서비스 URL 확인

### 로그 확인

```bash
# 개발 환경
pnpm serve api-gateway

# Docker 환경
docker-compose logs -f api-gateway
```

## 📄 라이선스

MIT License
