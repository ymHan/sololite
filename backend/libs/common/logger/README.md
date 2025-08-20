# Common Logger 설정 가이드

## 환경변수 설정

### 필수 환경변수
```bash
# 서비스 이름 (기본값: npm_package_name 또는 'unknown-service')
SERVICE_NAME=api-gateway

# 환경 (기본값: 'development')
NODE_ENV=development

# 로그 레벨 (기본값: 환경별 자동 설정)
LOG_LEVEL=debug
```

### 환경별 기본 로그 레벨
- **development**: `debug` (가독성 좋은 포맷)
- **staging**: `info` (JSON 포맷)
- **production**: `warn` (JSON 포맷)

## 사용법

### 1. 기본 사용 (권장)
```typescript
// app.module.ts
import { CommonLoggerModule } from '@logger/index';

@Module({
  imports: [CommonLoggerModule],
  // ...
})
export class AppModule {}
```

### 2. 커스텀 설정
```typescript
// main.ts
import { getWinstonLoggerOptions } from '@logger/index';

const app = await NestFactory.create(AppModule, {
  logger: getWinstonLoggerOptions(),
});
```

### 3. 환경별 설정 예시

#### Development (.env.development)
```bash
NODE_ENV=development
SERVICE_NAME=api-gateway-dev
LOG_LEVEL=debug
```

#### Staging (.env.staging)
```bash
NODE_ENV=staging
SERVICE_NAME=api-gateway-staging
LOG_LEVEL=info
```

#### Production (.env.production)
```bash
NODE_ENV=production
SERVICE_NAME=api-gateway
LOG_LEVEL=warn
```

## 로그 포맷

### Development 환경
```
2024-01-15 14:30:25 [INFO]: Server started on port 3000
2024-01-15 14:30:26 [DEBUG]: Database connection established
```

### Production/Staging 환경
```json
{
  "ts": "2024-01-15T14:30:25.123Z",
  "level": "info",
  "msg": "Server started on port 3000",
  "svc": "api-gateway",
  "env": "production",
  "host": "server-01",
  "pid": 12345
}
```

## 기능

- ✅ **요청 추적**: correlation ID로 요청 연결
- ✅ **구조화된 로깅**: JSON 형식으로 검색 가능
- ✅ **환경별 설정**: 개발/스테이징/프로덕션 자동 구분
- ✅ **에러 처리**: 포괄적인 예외 필터링
- ✅ **성능 모니터링**: 요청 처리 시간 측정
- ✅ **보안**: 민감한 정보 자동 마스킹
