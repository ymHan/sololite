# SoloLite 보안 환경변수 설정 가이드

## 📋 개요

이 문서는 SoloLite 프로젝트의 보안 환경변수 설정 방법을 설명합니다.

## 🔧 환경변수 파일 설정

### 1. 환경변수 파일 복사

```bash
# 보안 설정 예제 파일을 실제 환경변수 파일로 복사
cp env.security.example .env.local
```

### 2. 환경변수 파일 수정

`.env.local` 파일을 열어서 다음 값들을 실제 환경에 맞게 수정하세요:

```bash
# CORS 설정 - 허용할 도메인 목록
CORS_ORIGINS=http://localhost:3000,https://api.sololite.local,https://admin.sololite.local

# Rate Limiting 설정
RATE_LIMIT_WINDOW_MS=900000          # 15분 (밀리초)
RATE_LIMIT_MAX_REQUESTS=100          # 일반 API 최대 요청 수
AUTH_RATE_LIMIT_MAX_REQUESTS=5       # 인증 API 최대 요청 수

# 보안 헤더 설정
HELMET_CSP_ENABLED=true              # Content Security Policy 활성화
HELMET_HSTS_MAX_AGE=31536000         # HSTS 최대 나이 (1년)
HELMET_HSTS_INCLUDE_SUBDOMAINS=true  # 서브도메인 포함
HELMET_HSTS_PRELOAD=true             # HSTS 프리로드

# JWT 보안 설정 (중요: 프로덕션에서 반드시 변경!)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
```

## 🚀 서비스 시작

환경변수가 설정된 후 서비스를 시작하세요:

```bash
# 개발 모드
./scripts/service-manager.sh start dev

# 프로덕션 모드
./scripts/service-manager.sh start prod
```

## 🔒 보안 기능 확인

### 1. Rate Limiting 테스트

```bash
# 일반 API Rate Limiting 테스트
for i in {1..105}; do
  curl -I http://localhost:3000/health
  sleep 0.1
done

# 인증 API Rate Limiting 테스트
for i in {1..6}; do
  curl -X POST http://localhost:3000/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"wrongpassword"}'
  sleep 0.1
done
```

### 2. 보안 헤더 확인

```bash
# 보안 헤더 확인
curl -I http://localhost:3000/health

# 예상 헤더들:
# X-Content-Type-Options: nosniff
# X-Frame-Options: DENY
# X-XSS-Protection: 1; mode=block
# Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
```

### 3. CORS 정책 확인

```bash
# 허용된 도메인에서의 요청
curl -H "Origin: http://localhost:3000" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: X-Requested-With" \
     -X OPTIONS \
     http://localhost:3000/health

# 차단된 도메인에서의 요청
curl -H "Origin: http://malicious-site.com" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: X-Requested-With" \
     -X OPTIONS \
     http://localhost:3000/health
```

## ⚠️ 중요 사항

### 1. 프로덕션 환경 설정

프로덕션 환경에서는 다음 값들을 반드시 변경하세요:

- `JWT_SECRET`: 강력한 랜덤 문자열 (최소 32자)
- `JWT_REFRESH_SECRET`: 다른 강력한 랜덤 문자열 (최소 32자)
- `SESSION_SECRET`: 세션 암호화용 키
- `ENCRYPTION_KEY`: 데이터 암호화용 키 (32자)
- `REDIS_PASSWORD`: Redis 비밀번호
- `CORS_ORIGINS`: 실제 도메인으로 변경

### 2. 보안 키 생성

```bash
# JWT Secret 생성
openssl rand -base64 32

# 세션 Secret 생성
openssl rand -base64 32

# 암호화 키 생성 (32자)
openssl rand -hex 16
```

### 3. 환경별 설정

- **개발 환경**: `.env.local` 사용
- **스테이징 환경**: `.env.staging` 생성
- **프로덕션 환경**: `.env.production` 생성

## 📊 모니터링

### 1. Rate Limiting 모니터링

Rate Limiting이 작동하면 다음 헤더가 응답에 포함됩니다:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

### 2. 보안 이벤트 로깅

보안 관련 이벤트는 로그에 기록됩니다:

- Rate Limiting 차단
- CORS 정책 위반
- 인증 실패
- 보안 헤더 설정

## 🔧 문제 해결

### 1. Rate Limiting이 너무 엄격한 경우

`.env.local`에서 다음 값들을 조정하세요:

```bash
RATE_LIMIT_MAX_REQUESTS=200          # 일반 API 제한 완화
AUTH_RATE_LIMIT_MAX_REQUESTS=10      # 인증 API 제한 완화
```

### 2. CORS 오류가 발생하는 경우

`.env.local`에서 `CORS_ORIGINS`에 필요한 도메인을 추가하세요:

```bash
CORS_ORIGINS=http://localhost:3000,https://yourdomain.com,https://api.yourdomain.com
```

### 3. 보안 헤더가 적용되지 않는 경우

`.env.local`에서 다음 설정을 확인하세요:

```bash
HELMET_CSP_ENABLED=true
HELMET_HSTS_MAX_AGE=31536000
```

## 📚 추가 정보

- [Helmet.js 공식 문서](https://helmetjs.github.io/)
- [Express Rate Limit 공식 문서](https://github.com/nfriedly/express-rate-limit)
- [CORS 설정 가이드](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
