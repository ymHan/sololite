# Partner Service - 파트너 관리 서비스

## 🎯 **개요**

이 서비스는 파트너사들의 정보를 관리하고 API 키를 발급/관리하는 서비스입니다. **인증/인가는 별도의 Authentication Service에서 처리**됩니다.

## 🏗️ **아키텍처**

```
┌─────────────────┐    ┌─────────────────────┐    ┌─────────────────┐
│   Client App    │    │  Authentication     │    │   Partner       │
│                 │    │     Service         │    │   Service       │
│                 │───▶│  (api-auth-service) │───▶│(api-partner-   │
│                 │    │                     │    │   service)      │
│                 │    │ • 인증코드 검증      │    │                 │
│                 │    │ • JWT 토큰 발급     │    │ • 파트너 CRUD   │
│                 │    │ • 권한 관리         │    │ • API 키 관리   │
└─────────────────┘    └─────────────────────┘    └─────────────────┘
```

## 📋 **API 엔드포인트**

### **Public 엔드포인트**
- `GET /api/partners/health` - 서비스 헬스 체크

### **관리자 전용 엔드포인트**
- `POST /api/partners` - 새로운 파트너 생성
- `GET /api/partners` - 모든 파트너 목록 조회
- `GET /api/partners/:id` - 특정 파트너 정보 조회
- `PUT /api/partners/:id` - 파트너 정보 업데이트
- `DELETE /api/partners/:id` - 파트너 삭제
- `POST /api/partners/:id/api-keys` - 파트너용 API 키 발급
- `GET /api/partners/:id/api-keys` - 파트너의 API 키 목록 조회
- `POST /api/partners/api-keys/:keyId/revoke` - API 키 폐기

## 🔐 **인증 방식**

파트너 인증은 **Authentication Service**에서 처리됩니다:

### **1. 인증코드로 로그인**
```bash
curl -X POST https://auth.example.com/api/auth/partner/login \
     -H "Content-Type: application/json" \
     -d '{"authCode": "YOUR_AUTH_CODE"}'
```

### **2. JWT 토큰으로 API 호출**
```bash
curl -H "Authorization: Bearer JWT_TOKEN" \
     https://api.example.com/protected-endpoint
```

### **3. 인증코드로 직접 API 호출**
```bash
curl -H "X-Partner-Auth-Code: YOUR_AUTH_CODE" \
     https://api.example.com/protected-endpoint
```

## 🚀 **사용 예시**

### **1. 파트너 생성**
```bash
curl -X POST https://partner.example.com/api/partners \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Example Partner",
       "contactEmail": "partner@example.com",
       "type": "enterprise"
     }'
```

### **2. API 키 발급**
```bash
curl -X POST https://partner.example.com/api/partners/PARTNER_ID/api-keys \
     -H "Content-Type: application/json" \
     -d '{
       "description": "Production API Key",
       "expired_at": "2024-12-31"
     }'
```

### **3. API 키 목록 조회**
```bash
curl https://partner.example.com/api/partners/PARTNER_ID/api-keys
```

## 🔧 **설정**

### **환경 변수**
```bash
# 데이터베이스 설정
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=partner_user
DB_PASSWORD=secure_password
DB_DATABASE=partner_db

# 서비스 포트
PORT=3002
```

### **데이터베이스 마이그레이션**
```bash
# TypeORM 마이그레이션 실행
npm run migration:run

# 또는 수동으로 테이블 생성
npm run schema:sync
```

## 📊 **모니터링**

### **1. 로그 확인**
- 파트너 생성/수정/삭제 로그
- API 키 발급/폐기 로그
- 데이터베이스 작업 로그

### **2. 메트릭**
- 총 파트너 수
- 활성 파트너 수
- API 키 발급 수
- API 키 폐기 수

## 🚨 **주의사항**

1. **인증 분리**: 이 서비스는 인증을 처리하지 않습니다. Authentication Service를 사용하세요.
2. **관리자 전용**: 파트너 정보 관리는 관리자만 가능합니다.
3. **API 키 보안**: 발급된 API 키는 안전하게 보관하세요.
4. **정기 감사**: 파트너 정보와 API 키를 정기적으로 감사하세요.

## 🔗 **연관 서비스**

- **Authentication Service**: 파트너 인증 및 JWT 토큰 관리
- **API Gateway**: 파트너 인증 미들웨어
- **Admin Service**: 파트너 관리 대시보드

## 🤝 **지원**

문제가 발생하거나 추가 기능이 필요한 경우:
- 이슈 트래커에 등록
- 개발팀에 문의
- 문서 업데이트 요청

---

**버전**: 2.0.0  
**최종 업데이트**: 2024년 1월  
**아키텍처**: 인증 분리 완료
