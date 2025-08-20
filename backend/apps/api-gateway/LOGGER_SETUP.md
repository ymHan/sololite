# API Gateway 로거 설정 가이드

## 🚀 **설정 완료된 항목**

### ✅ **1. CommonLoggerModule import**
- `AppModule`에 `CommonLoggerModule` 추가됨
- Winston 로거 자동 설정

### ✅ **2. 전역 로깅 인터셉터**
- 모든 API 요청/응답 자동 로깅
- 요청 처리 시간 측정
- Correlation ID 자동 생성

### ✅ **3. 전역 예외 필터**
- 모든 예외 상황 자동 로깅
- 구조화된 에러 로그
- 안전한 에러 응답

## 🔧 **환경변수 설정**

### **개발 환경 (.env.development)**
```bash
NODE_ENV=development
SERVICE_NAME=api-gateway-dev
LOG_LEVEL=debug
PORT=3000
```

### **스테이징 환경 (.env.staging)**
```bash
NODE_ENV=staging
SERVICE_NAME=api-gateway-staging
LOG_LEVEL=info
PORT=3000
```

### **프로덕션 환경 (.env.production)**
```bash
NODE_ENV=production
SERVICE_NAME=api-gateway
LOG_LEVEL=warn
PORT=3000
```

## 📊 **로그 포맷**

### **개발 환경**
```
2024-01-15 14:30:25 [INFO]: 🚀 api-gateway-dev is running on port 3000 in development mode
2024-01-15 14:30:26 [DEBUG]: [REQ] GET /api/admin/users correlationId=abc-123
2024-01-15 14:30:26 [DEBUG]: [RES] GET /api/admin/users 45ms correlationId=abc-123
```

### **프로덕션 환경**
```json
{
  "ts": "2024-01-15T14:30:25.123Z",
  "level": "info",
  "msg": "🚀 api-gateway is running on port 3000 in production mode",
  "svc": "api-gateway",
  "env": "production",
  "host": "server-01",
  "pid": 12345
}
```

## 🎯 **주요 기능**

### **1. 요청 추적**
- 모든 API 요청에 고유 ID 부여
- 요청 → 처리 → 응답 전체 흐름 추적
- `x-request-id` 헤더로 클라이언트와 연결

### **2. 성능 모니터링**
- 각 API 엔드포인트별 응답 시간 측정
- 느린 요청 자동 감지
- 리소스 사용량 모니터링

### **3. 에러 처리**
- 모든 예외 상황 자동 캐치
- 구조화된 에러 로그 생성
- 스택 트레이스 포함

### **4. 보안 로깅**
- 인증/인가 실패 로깅
- 의심스러운 요청 패턴 감지
- 민감한 정보 자동 마스킹

## 🔍 **로그 확인 방법**

### **1. 콘솔 로그**
```bash
# 개발 환경에서 실행
npm run start:dev

# 로그 출력 확인
🚀 api-gateway-dev is running on port 3000 in development mode
📚 API Documentation: http://localhost:3000/api-docs
🔍 Log Level: debug
```

### **2. API 요청 로그**
```
[REQ] GET /api/admin/users correlationId=abc-123
[RES] GET /api/admin/users 45ms correlationId=abc-123
```

### **3. 에러 로그**
```
[ERROR] unhandled_exception correlationId=abc-123 method=GET path=/api/admin/users status=500
```

## 🚨 **문제 해결**

### **로그가 출력되지 않는 경우**
1. `CommonLoggerModule`이 `AppModule`에 import되어 있는지 확인
2. 환경변수 `NODE_ENV` 설정 확인
3. `LOG_LEVEL` 설정 확인

### **로그 레벨 조정**
```bash
# 더 자세한 로그
LOG_LEVEL=debug

# 중요한 로그만
LOG_LEVEL=warn

# 에러만
LOG_LEVEL=error
```

## 📈 **모니터링 및 알림**

### **로그 집계**
- ELK Stack (Elasticsearch, Logstash, Kibana)
- Fluentd + Elasticsearch
- CloudWatch (AWS)

### **알림 설정**
- 에러율 임계값 초과 시 알림
- 응답 시간 임계값 초과 시 알림
- 서비스 다운 시 알림

---

**🎉 로거 설정이 완료되었습니다!** 이제 모든 API 요청과 응답이 자동으로 로깅됩니다.
