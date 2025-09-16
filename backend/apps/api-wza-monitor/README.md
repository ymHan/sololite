# API WZA Monitor

Wowza Streaming Engine 모니터링 서비스입니다. 실시간 메트릭 수집, 노드 상태 모니터링, 최적 노드 선택 등의 기능을 제공합니다.

## 주요 기능

### 1. 메트릭 수집
- **자동 메트릭 수집**: Cron 작업을 통한 주기적 메트릭 수집
- **BullMQ 기반**: Redis를 활용한 안정적인 작업 큐 관리
- **다양한 메트릭**: CPU, 메모리, 네트워크, 스트림 수 등

### 2. 노드 관리
- **최적 노드 선택**: 라우터 점수 기반 최적 노드 선택
- **헬스 체크**: 실시간 노드 상태 모니터링
- **후보 노드 조회**: 조건에 맞는 노드 목록 제공

### 3. API 엔드포인트
- **HTTP API**: RESTful API 제공
- **gRPC API**: 고성능 마이크로서비스 통신
- **Swagger 문서**: 자동 생성된 API 문서

### 4. 성능 최적화
- **캐싱**: 메트릭 데이터 캐싱으로 응답 속도 향상
- **연결 풀**: 데이터베이스 연결 풀 관리
- **메모리 관리**: 자동 메모리 정리 및 모니터링

## 기술 스택

- **Framework**: NestJS
- **Database**: PostgreSQL + TypeORM
- **Queue**: BullMQ + Redis
- **API**: REST + gRPC
- **Documentation**: Swagger
- **Testing**: Jest
- **Monitoring**: 자체 메트릭 수집

## 설치 및 실행

### 환경 변수 설정
```bash
# 데이터베이스
DATABASE_URL=postgres://user:pass@host:5432/wza_monitor

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Wowza API
WOWZA_API_USER=solo
WOWZA_API_PASS=solo@.12

# 서비스 포트
PORT=3005
GRPC_BIND=0.0.0.0:50058
```

### 개발 환경 실행
```bash
# 의존성 설치
pnpm install

# 개발 서버 실행
pnpm nx serve api-wza-monitor

# 테스트 실행
pnpm nx test api-wza-monitor

# 린트 검사
pnpm nx lint api-wza-monitor

# 빌드
pnpm nx build api-wza-monitor
```

## API 문서

서비스 실행 후 다음 URL에서 API 문서를 확인할 수 있습니다:
- **Swagger UI**: http://localhost:3005/api/docs

## 주요 엔드포인트

### HTTP API
- `GET /health` - 서비스 헬스 체크
- `GET /metrics/nodes` - 활성 노드 목록
- `POST /metrics/collect/:nodeId` - 특정 노드 메트릭 수집
- `GET /metrics/latest/:nodeId` - 최신 메트릭 조회
- `GET /metrics/history/:nodeId` - 메트릭 히스토리
- `GET /monitor/best-node` - 최적 노드 조회
- `GET /monitor/candidate-nodes` - 후보 노드 목록
- `GET /monitor/node-health/:nodeId` - 노드 헬스 상태

### gRPC API
- `getBestNode` - 최적 노드 선택
- `getCandidateNodes` - 후보 노드 목록
- `getNodeHealth` - 노드 헬스 상태
- `getNodeMetrics` - 노드 메트릭 조회

## 아키텍처

### 서비스 구조
```
src/
├── controllers/          # HTTP 컨트롤러
├── grpc/               # gRPC 컨트롤러
├── services/           # 비즈니스 로직
├── processors/         # BullMQ 프로세서
├── interceptors/       # 인터셉터 (캐싱, 성능)
├── tasks/             # 스케줄링 작업
└── app.module.ts      # 메인 모듈
```

### 데이터 흐름
1. **메트릭 수집**: Cron → BullMQ → Processor → Database
2. **노드 선택**: gRPC/HTTP → Service → Database → Response
3. **캐싱**: Interceptor → Cache → Response

## 모니터링 및 로깅

### 로그 레벨
- **DEBUG**: 상세한 디버그 정보
- **INFO**: 일반적인 정보
- **WARN**: 경고 메시지
- **ERROR**: 에러 메시지

### 메트릭 모니터링
- **메모리 사용량**: 자동 모니터링 및 경고
- **연결 풀 상태**: 데이터베이스 연결 상태 추적
- **캐시 히트율**: 캐시 성능 모니터링

## 성능 최적화

### 캐싱 전략
- **메트릭 캐싱**: 1분 TTL
- **노드 정보 캐싱**: 30초 TTL
- **자동 정리**: 만료된 캐시 자동 삭제

### 연결 풀 관리
- **최대 연결 수**: 10개
- **타임아웃**: 30초
- **자동 정리**: 연결 풀 상태 모니터링

### 메모리 관리
- **가비지 컬렉션**: 메모리 사용량 높을 때 강제 실행
- **캐시 크기 제한**: 최대 1000개 항목
- **정기 정리**: 매 5분마다 만료된 캐시 정리

## 테스트

### 테스트 커버리지
- **Unit Tests**: 서비스 로직 테스트
- **Integration Tests**: API 엔드포인트 테스트
- **Mock**: 외부 의존성 모킹

### 테스트 실행
```bash
# 모든 테스트 실행
pnpm nx test api-wza-monitor

# 특정 테스트 파일 실행
pnpm nx test api-wza-monitor --testPathPattern=service.spec.ts

# 커버리지 리포트 생성
pnpm nx test api-wza-monitor --coverage
```

## 배포

### Docker 지원
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3005
CMD ["npm", "run", "start:prod"]
```

### 환경별 설정
- **Development**: 개발 환경 설정
- **Production**: 프로덕션 환경 설정
- **Testing**: 테스트 환경 설정

## 문제 해결

### 일반적인 문제
1. **데이터베이스 연결 실패**: DATABASE_URL 확인
2. **Redis 연결 실패**: REDIS_HOST, REDIS_PORT 확인
3. **Wowza API 연결 실패**: WOWZA_API_USER, WOWZA_API_PASS 확인

### 로그 확인
```bash
# 서비스 로그 확인
pnpm nx serve api-wza-monitor --verbose

# 특정 로그 레벨 설정
LOG_LEVEL=debug pnpm nx serve api-wza-monitor
```

## 기여

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 라이선스

MIT License