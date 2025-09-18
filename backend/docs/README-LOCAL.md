# SoliLite Backend - 로컬 개발 가이드

## 🚀 빠른 시작

### 1. 환경 설정
```bash
# 환경 변수 설정 (로컬 개발용)
./setup-env.sh local

# 또는 수동으로 각 서비스의 .env 파일 생성
cp apps/api-auth/env.example apps/api-auth/.env
cp apps/api-admin/env.example apps/api-admin/.env
cp apps/api-camera/env.example apps/api-camera/.env
cp apps/api-partner/env.example apps/api-partner/.env
cp apps/api-bullmq/env.example apps/api-bullmq/.env
cp apps/api-wza-monitor/env.example apps/api-wza-monitor/.env
cp apps/api-media-router/env.example apps/api-media-router/.env
cp apps/api-gateway/env.example apps/api-gateway/.env
```

### 2. 모든 서비스 시작
```bash
# 모든 API 서비스를 한번에 시작
./start-all.sh

# 또는 개별 서비스 시작
npx nx serve api-gateway
npx nx serve api-auth
npx nx serve api-admin
npx nx serve api-camera
```

### 3. 서비스 확인
- **API Gateway**: http://localhost:3000
- **Swagger UI**: http://localhost:3000/docs
- **BullMQ Dashboard**: http://localhost:3006

## 🛑 서비스 중지
```bash
# 모든 서비스 중지
./stop-all.sh

# 또는 개별 프로세스 중지
pkill -f "nx serve"
```

## 📋 서비스 포트 구성

| 서비스 | HTTP 포트 | gRPC 포트 | 설명 |
|--------|-----------|-----------|------|
| **API Gateway** | 3000 | - | 메인 API 게이트웨이 |
| **API Auth** | - | 50051 | 인증 서비스 |
| **API Admin** | - | 50052 | 관리자 서비스 |
| **API Camera** | - | 50053 | 카메라 서비스 |
| **API Partner** | - | 50054 | 파트너 서비스 |
| **API BullMQ** | 3006 | 50055 | 큐 관리 서비스 |
| **API WZA Monitor** | - | 50056 | 모니터링 서비스 |
| **API Media Router** | - | 50057 | 미디어 라우터 |

## 🔧 개발 도구

### 로그 확인
```bash
# 실시간 로그 확인
tail -f logs/gateway.log
tail -f logs/auth.log
tail -f logs/admin.log
tail -f logs/camera.log
tail -f logs/partner.log
tail -f logs/bullmq.log
tail -f logs/wza-monitor.log
tail -f logs/media-router.log

# 모든 로그 한번에 확인
tail -f logs/*.log
```

### 서비스 상태 확인
```bash
# 프로세스 상태 확인
ps aux | grep "nx serve"

# 포트 사용 상태 확인
netstat -tlnp | grep -E ":(300[0-7]|5005[1-7])"

# 서비스 헬스 체크
curl http://localhost:3000/v1/gateway/health
curl http://localhost:3006/health
```

### 데이터베이스 연결
로컬 개발용 DB 설정:
- **Host**: 110.93.129.25 (Public IP)
- **Port**: 5432 (Primary), 5433 (Read Replica)
- **Database**: 각 서비스별 DB (auth_service, admin_service, etc.)

## 🐛 문제 해결

### 포트 충돌
```bash
# 포트 사용 프로세스 확인
lsof -i :3000
lsof -i :50051

# 프로세스 강제 종료
kill -9 <PID>
```

### 서비스 시작 실패
```bash
# 로그 확인
tail -f logs/<service>.log

# 의존성 재설치
pnpm install

# 빌드 캐시 클리어
rm -rf dist/
rm -rf node_modules/.cache
```

### TypeScript 오류
```bash
# TypeScript 컴파일 확인
npx tsc --build apps/<service>/tsconfig.app.json

# 타입 체크
npx tsc --noEmit
```

## 📚 API 문서

### Swagger UI
- **URL**: http://localhost:3000/docs
- **설명**: 모든 API 엔드포인트 문서화

### 주요 API 엔드포인트
- **인증**: `/v1/auth/*`
- **관리자**: `/v1/admin/*`
- **카메라**: `/v1/camera/*`
- **파트너**: `/v1/partner/*`
- **게이트웨이**: `/v1/gateway/*`

## 🔄 개발 워크플로우

1. **코드 수정** → 소스 파일 편집
2. **자동 리로드** → Nx가 변경사항 감지하여 자동 재시작
3. **테스트** → Swagger UI에서 API 테스트
4. **로그 확인** → 문제 발생시 로그 파일 확인

## 🚀 프로덕션 배포

```bash
# 프로덕션 환경 설정
./setup-env.sh production

# 프로덕션 빌드
pnpm build

# 프로덕션 시작
./start-all.sh production
```

## 📞 지원

문제가 발생하면:
1. 로그 파일 확인
2. 서비스 상태 확인
3. 포트 충돌 확인
4. 의존성 재설치 시도
