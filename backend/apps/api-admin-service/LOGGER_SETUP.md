# API Admin Service 로거 설정 가이드

## 🚀 **설정 완료된 항목**

### ✅ **1. CommonLoggerModule import**
- `AppModule`에 `CommonLoggerModule` 추가됨
- Winston 로거 자동 설정

### ✅ **2. gRPC 전용 로깅 인터셉터**
- 모든 gRPC 요청/응답 자동 로깅
- gRPC 패턴 및 데이터 로깅
- 요청 처리 시간 측정
- 민감한 데이터 자동 마스킹

### ✅ **3. 전역 예외 필터**
- 모든 gRPC 예외 상황 자동 로깅
- 구조화된 에러 로그
- 스택 트레이스 포함

## 🔧 **환경변수 설정**

### **개발 환경 (.env.development)**
```bash
NODE_ENV=development
SERVICE_NAME=api-admin-service-dev
LOG_LEVEL=debug
GRPC_URL=0.0.0.0:50051
```

### **스테이징 환경 (.env.staging)**
```bash
NODE_ENV=staging
SERVICE_NAME=api-admin-service-staging
LOG_LEVEL=info
GRPC_URL=0.0.0.0:50051
```

### **프로덕션 환경 (.env.production)**
```bash
NODE_ENV=production
SERVICE_NAME=api-admin-service
LOG_LEVEL=warn
GRPC_URL=0.0.0.0:50051
```

## 📊 **로그 포맷**

### **gRPC 요청 로그**
```json
{
  "ts": "2024-01-15T14:30:25.123Z",
  "level": "info",
  "msg": "gRPC Request",
  "pattern": "admin.v1.AdminService.GetUser",
  "correlationId": "grpc-1705312225123",
  "data": { "userId": "123", "password": "***MASKED***" },
  "service": "admin-service",
  "svc": "api-admin-service",
  "env": "development"
}
```

### **gRPC 응답 로그**
```json
{
  "ts": "2024-01-15T14:30:25.145Z",
  "level": "info",
  "msg": "gRPC Response",
  "pattern": "admin.v1.AdminService.GetUser",
  "correlationId": "grpc-1705312225123",
  "elapsed": "22ms",
  "service": "admin-service",
  "svc": "api-admin-service",
  "env": "development"
}
```

### **gRPC 에러 로그**
```json
{
  "ts": "2024-01-15T14:30:25.145Z",
  "level": "error",
  "msg": "gRPC Error",
  "pattern": "admin.v1.AdminService.GetUser",
  "correlationId": "grpc-1705312225123",
  "elapsed": "22ms",
  "error": "User not found",
  "stack": "Error: User not found\n    at AdminService.getUser...",
  "service": "admin-service",
  "svc": "api-admin-service",
  "env": "development"
}
```

## 🎯 **주요 기능**

### **1. gRPC 요청 추적**
- 모든 gRPC 호출에 고유 ID 부여
- 요청 → 처리 → 응답 전체 흐름 추적
- gRPC 패턴별 로깅

### **2. 성능 모니터링**
- 각 gRPC 메서드별 응답 시간 측정
- 느린 gRPC 호출 자동 감지
- 리소스 사용량 모니터링

### **3. 데이터 보안**
- 민감한 필드 자동 마스킹
- 패스워드, 토큰, 시크릿 키 보호
- 로그에서 민감 정보 노출 방지

### **4. 에러 처리**
- 모든 gRPC 예외 상황 자동 캐치
- 구조화된 에러 로그 생성
- 스택 트레이스 포함

## 🔍 **로그 확인 방법**

### **1. 서비스 시작 로그**
```bash
🚀 api-admin-service-dev is running on 0.0.0.0:50051 in development mode
🔍 Log Level: debug
📦 gRPC Package: admin.v1
```

### **2. gRPC 요청/응답 로그**
```
[INFO] gRPC Request pattern=admin.v1.AdminService.GetUser correlationId=grpc-123
[INFO] gRPC Response pattern=admin.v1.AdminService.GetUser correlationId=grpc-123 elapsed=22ms
```

### **3. 에러 로그**
```
[ERROR] gRPC Error pattern=admin.v1.AdminService.GetUser correlationId=grpc-123 elapsed=22ms error=User not found
```

## 🚨 **문제 해결**

### **로그가 출력되지 않는 경우**
1. `CommonLoggerModule`이 `AppModule`에 import되어 있는지 확인
2. 환경변수 `NODE_ENV` 설정 확인
3. `LOG_LEVEL` 설정 확인
4. gRPC 서비스가 정상적으로 시작되었는지 확인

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

### **gRPC 특화 모니터링**
- gRPC 메서드별 응답 시간
- gRPC 에러율 모니터링
- gRPC 요청량 추적

### **알림 설정**
- gRPC 에러율 임계값 초과 시 알림
- gRPC 응답 시간 임계값 초과 시 알림
- 서비스 다운 시 알림

## 🔧 **gRPC 인터셉터 vs HTTP 인터셉터**

### **gRPC 인터셉터 (현재 사용)**
- ✅ gRPC 컨텍스트에 최적화
- ✅ gRPC 패턴 및 데이터 로깅
- ✅ gRPC 예외 처리
- ✅ 민감한 데이터 마스킹

### **HTTP 인터셉터 (사용하지 않음)**
- ❌ gRPC 서비스에는 부적합
- ❌ HTTP 요청/응답에만 특화
- ❌ gRPC 패턴 인식 불가

---

**🎉 gRPC Admin Service 로거 설정이 완료되었습니다!** 이제 모든 gRPC 호출이 자동으로 로깅됩니다.
