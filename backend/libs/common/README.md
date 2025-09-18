# libs/common

공통 라이브러리 모음입니다. 모든 마이크로서비스에서 공통으로 사용할 수 있는 기능들을 제공합니다.

## 📁 구조

```
libs/common/
├── auth/                    # 인증 관련 (JWT, API Key, Rate Limiting)
├── bootstrap/              # 애플리케이션 부트스트랩 유틸리티
├── config/                 # 설정 관리 (환경변수, CORS, Rate Limiting)
├── database/               # 데이터베이스 설정
├── decorators/             # 커스텀 데코레이터
├── dto/                    # 데이터 전송 객체
├── filters/                # 예외 필터
├── guards/                 # 가드 (인증, 권한, Rate Limiting, CORS)
├── interceptors/           # 인터셉터 (에러 처리, 응답 변환)
├── logger/                 # 로깅 설정
├── middleware/             # 미들웨어 (CORS)
├── strategies/             # Passport 전략
├── types/                  # 타입 정의
└── utils/                  # 유틸리티 함수
```

## 🚀 주요 기능

### 🔐 인증 및 보안
- **JWT 인증**: 액세스 토큰 및 리프레시 토큰 지원
- **API 키 인증**: 파트너별 API 키 검증
- **Rate Limiting**: 요청 제한 및 보호
- **CORS**: 크로스 오리진 리소스 공유 설정

### 📋 응답 표준화
- **표준 응답 형식**: 일관된 API 응답 구조
- **에러 처리**: 통합 에러 처리 및 로깅
- **페이지네이션**: 오프셋 및 커서 페이지네이션 지원

### ⚙️ 설정 관리
- **환경별 설정**: development, production, test 환경 지원
- **Joi 검증**: 타입 안전한 환경변수 검증
- **동적 설정**: 런타임 설정 변경 지원

### 📊 로깅
- **구조화된 로깅**: JSON 형식 로그
- **요청 추적**: correlationId를 통한 요청 추적
- **환경별 로그 레벨**: 개발/운영 환경별 최적화

## 📖 사용 방법

### 기본 사용
```typescript
import { 
  AuthModule, 
  bootstrapApp, 
  ResponseUtil,
  JwtAuthGuard,
  RateLimit,
  RateLimitOptions 
} from '@libs/common';

// 모듈에 추가
@Module({
  imports: [AuthModule],
})
export class AppModule {}

// 부트스트랩
await bootstrapApp({
  app,
  serviceName: 'My Service',
  defaultPort: 3000,
  swaggerTitle: 'My API',
  swaggerDescription: 'My API Service',
});

// 컨트롤러에서 사용
@Controller('api/users')
@UseGuards(JwtAuthGuard)
export class UserController {
  @Get()
  @RateLimit(RateLimitOptions.DEFAULT)
  async getUsers() {
    const users = await this.userService.findAll();
    return ResponseUtil.list(users, 1, 20, 100);
  }
}
```

### 환경변수 설정
```env
# JWT 설정
JWT_ISSUER=your-issuer
JWT_AUDIENCE=your-audience
JWT_PRIVATE_KEY_PATH=./keys/private.pem
JWT_PUBLIC_KEY_PATH=./keys/public.pem

# CORS 설정
CORS_ENABLED=true
CORS_ALLOWED_ORIGINS=http://localhost:3000,https://app.example.com

# Rate Limiting 설정
RATE_LIMIT_ENABLED=true
RATE_LIMIT_TTL=60
RATE_LIMIT_LIMIT=100
```

## 🔧 개발 가이드

### 새로운 기능 추가
1. 적절한 디렉토리에 기능 구현
2. `index.ts`에 export 추가
3. 필요시 설정 타입 추가
4. 문서 업데이트

### 테스트
```bash
# 전체 테스트
npm test

# 특정 라이브러리 테스트
npm test libs/common
```

## 📝 라이선스
MIT License



