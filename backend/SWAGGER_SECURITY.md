# Swagger 문서 보안 설정 가이드

## 🔐 기본 인증 정보

### 개발 환경 (기본값)
- **사용자명**: `admin`
- **비밀번호**: `swagger123!@#`
- **접속 경로**: 
  - http://localhost:3000/api/v1/docs (권장)
  - http://localhost:3000/api/docs (레거시)

### 프로덕션 환경
- Swagger UI는 **기본적으로 비활성화**됩니다
- 활성화하려면 환경 변수 설정 필요

## ⚙️ 환경 변수 설정

### .env 파일에 추가

```bash
# Swagger 문서 설정
SWAGGER_ENABLED=true              # Swagger UI 활성화 여부 (기본값: development에서만 true)
SWAGGER_USER=admin                # Basic Auth 사용자명
SWAGGER_PASSWORD=your-secure-pwd  # Basic Auth 비밀번호 (강력한 비밀번호 사용 권장)

# Rate Limit 설정
DISABLE_RATE_LIMIT=false          # Rate limiting 비활성화 (개발 시 true 가능)
RATE_LIMIT_MAX_REQUESTS=10000     # 개발: 10000, 프로덕션: 100
AUTH_RATE_LIMIT_MAX_REQUESTS=1000 # 개발: 1000, 프로덕션: 5
```

## 🎯 보안 수준별 설정

### 1. 개발 환경 - 보안 약화
```bash
# .env.development
SWAGGER_ENABLED=true
SWAGGER_USER=dev
SWAGGER_PASSWORD=dev123
DISABLE_RATE_LIMIT=true
```

### 2. 스테이징 환경 - 중간 보안
```bash
# .env.staging
SWAGGER_ENABLED=true
SWAGGER_USER=staging_admin
SWAGGER_PASSWORD=StrongP@ssw0rd!2024
DISABLE_RATE_LIMIT=false
RATE_LIMIT_MAX_REQUESTS=1000
```

### 3. 프로덕션 환경 - 최대 보안
```bash
# .env.production
SWAGGER_ENABLED=false              # Swagger 완전 비활성화
# 또는 필요 시:
# SWAGGER_ENABLED=true
# SWAGGER_USER=prod_admin_only
# SWAGGER_PASSWORD=VeryStr0ng!P@ssw0rd#2024$SecureKey
RATE_LIMIT_MAX_REQUESTS=100
AUTH_RATE_LIMIT_MAX_REQUESTS=5
```

## 📊 접속 방법

### 브라우저에서 접속
1. http://localhost:3000/api/v1/docs 접속
2. Basic Authentication 팝업 표시
3. 사용자명/비밀번호 입력
4. Swagger UI 접근

### curl 명령어로 테스트
```bash
# Basic Auth 포함
curl -u admin:swagger123!@# http://localhost:3000/api/v1/docs

# 또는 Base64 인코딩
curl -H "Authorization: Basic YWRtaW46c3dhZ2dlcjEyMyFAIw==" http://localhost:3000/api/v1/docs
```

## 🔒 보안 강화 팁

### 비밀번호 강도 권장사항
- 최소 12자 이상
- 대소문자, 숫자, 특수문자 조합
- 예: `Sw@gg3r!Doc$2024#Secure`

### IP 화이트리스트 추가 (선택사항)
main.ts에서 추가 제약 조건 설정 가능:

```typescript
const swaggerAuthMiddleware = basicAuth({
  users: { [swaggerUser]: swaggerPassword },
  challenge: true,
  realm: 'SoloLite API Documentation',
  authorizer: (username, password, req) => {
    // IP 화이트리스트
    const allowedIPs = ['127.0.0.1', '::1', '192.168.1.0/24'];
    const clientIP = req.ip;
    
    // IP 체크 + Basic Auth
    return basicAuth.safeCompare(username, swaggerUser) &&
           basicAuth.safeCompare(password, swaggerPassword);
  },
});
```

## 📝 로그 출력

서버 시작 시 다음과 같은 로그가 출력됩니다:

```
🚀 API Gateway is running on port 3000
📚 Swagger UI (v1) available at http://localhost:3000/api/v1/docs
📚 Swagger UI (legacy) available at http://localhost:3000/api/docs
🔐 Swagger credentials: admin / swagger123!@#
✅ Rate limiting enabled: 10000 requests per 15 minutes
```

프로덕션에서 Swagger가 비활성화되면:
```
📚 Swagger UI is disabled in production environment
```

## 🚨 주의사항

1. **프로덕션에서는 Swagger를 비활성화하는 것을 권장합니다**
2. Swagger를 공개 환경에 노출하면 보안 위험이 있습니다
3. 필요 시 VPN이나 내부망에서만 접근 가능하도록 설정하세요
4. 비밀번호는 절대 코드에 하드코딩하지 마세요 (환경 변수 사용)

