# 환경 변수 설정 가이드

## 📋 Swagger API 문서 설정

### .env 파일에 추가할 환경 변수

```bash
# ===================================
# Swagger API 문서 설정
# ===================================
# Swagger UI 활성화 여부 (개발: true, 프로덕션: false 권장)
SWAGGER_ENABLED=true

# Swagger UI 인증 활성화 여부
SWAGGER_AUTH_ENABLED=true

# Swagger UI 로그인 정보
SWAGGER_USER=admin
SWAGGER_PASSWORD=swagger123!@#
```

### 기본값

환경 변수를 설정하지 않으면 다음 기본값이 사용됩니다:
- `SWAGGER_ENABLED`: `true`
- `SWAGGER_AUTH_ENABLED`: `true`
- `SWAGGER_USER`: `admin`
- `SWAGGER_PASSWORD`: `swagger123!@#`

기본값은 `apps/api-gateway/src/config/swagger.config.ts`에서 관리됩니다.

### 환경별 권장 설정

#### 개발 환경 (.env.development)
```bash
SWAGGER_ENABLED=true
SWAGGER_AUTH_ENABLED=false  # 편의성을 위해 인증 비활성화
SWAGGER_USER=dev
SWAGGER_PASSWORD=dev123
```

#### 스테이징 환경 (.env.staging)
```bash
SWAGGER_ENABLED=true
SWAGGER_AUTH_ENABLED=true
SWAGGER_USER=staging_admin
SWAGGER_PASSWORD=Str0ng!P@ssw0rd
```

#### 프로덕션 환경 (.env.production)
```bash
SWAGGER_ENABLED=false  # 보안을 위해 비활성화 권장
# SWAGGER_AUTH_ENABLED=true  # 활성화하는 경우에만
# SWAGGER_USER=prod_admin
# SWAGGER_PASSWORD=VeryStr0ng!Secur3P@ssw0rd#2025
```

## 📋 Rate Limiting 설정

```bash
# Rate limiting 비활성화 (개발 시에만 true)
DISABLE_RATE_LIMIT=false

# API Rate Limit (개발: 10000, 프로덕션: 100)
RATE_LIMIT_MAX_REQUESTS=10000

# 인증 API Rate Limit (개발: 1000, 프로덕션: 5)
AUTH_RATE_LIMIT_MAX_REQUESTS=1000

# Rate Limit 시간 창 (밀리초, 기본: 900000 = 15분)
RATE_LIMIT_WINDOW_MS=900000
```

## 📋 기타 Gateway 설정

```bash
# Gateway 포트
GATEWAY_PORT=3000

# CORS 설정
CORS_ORIGIN=http://localhost:3000
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
CORS_CREDENTIALS=true

# Helmet 보안 설정
HELMET_CSP_ENABLED=true
HELMET_HSTS_MAX_AGE=31536000
HELMET_HSTS_INCLUDE_SUBDOMAINS=true
HELMET_HSTS_PRELOAD=true
```

## 🔄 변경 사항 적용

환경 변수를 변경한 후에는 서비스를 재시작해야 합니다:

```bash
# Gateway 재시작
npx nx serve api-gateway
```

## 📚 추가 정보

- Swagger 설정 파일: `apps/api-gateway/src/config/swagger.config.ts`
- Swagger 보안 가이드: `backend/SWAGGER_SECURITY.md`

