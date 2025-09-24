# SoloLite 개발자 가이드

이 문서는 SoloLite 백엔드 시스템 개발을 위한 상세한 가이드입니다.

## 🚀 빠른 시작

### 1. 환경 설정

#### 사전 요구사항
- **Node.js**: 18.x 이상
- **pnpm**: 8.x 이상
- **PostgreSQL**: 13.x 이상
- **Redis**: 6.x 이상

#### 저장소 설정
```bash
# 저장소 클론
git clone <repository-url>
cd sololite/backend

# 의존성 설치
pnpm install

# 환경변수 설정
# 암호화된 환경변수 파일 복호화
./scripts/decrypt-env.sh
```

#### 환경변수 설정
```bash
# .env.local 파일 편집
DB_WRITE_HOST=localhost
DB_WRITE_PORT=5432
DB_WRITE_USERNAME=postgres
DB_WRITE_PASSWORD=postgres
DB_WRITE_DATABASE=auth_service

# 각 서비스별 데이터베이스 설정
AUTH_DB_NAME=auth_service
ADMIN_DB_NAME=admin_service
CAMERA_DB_NAME=camera_service
PARTNER_DB_NAME=partner_service
WZA_DB_NAME=wza_service
BULLMQ_DB_NAME=bullmq_service
SAGA_DB_NAME=saga_service
```

### 2. 데이터베이스 설정

#### 온프레미스 PostgreSQL 설정
```bash
# PostgreSQL 서비스 시작
sudo systemctl start postgresql
sudo systemctl enable postgresql

# 데이터베이스 상태 확인
sudo systemctl status postgresql
```

#### 데이터베이스 스키마 적용
```bash
# 각 서비스별 데이터베이스 생성 및 스키마 적용
psql -h localhost -U postgres -c "CREATE DATABASE auth_service;"
psql -h localhost -U postgres -c "CREATE DATABASE admin_service;"
psql -h localhost -U postgres -c "CREATE DATABASE camera_service;"
psql -h localhost -U postgres -c "CREATE DATABASE partner_service;"
psql -h localhost -U postgres -c "CREATE DATABASE wza_service;"
psql -h localhost -U postgres -c "CREATE DATABASE bullmq_service;"
psql -h localhost -U postgres -c "CREATE DATABASE saga_service;"

# 스키마 적용
psql -h localhost -U postgres -d auth_service -f sql/auth_service.sql
psql -h localhost -U postgres -d admin_service -f sql/admin_service.sql
psql -h localhost -U postgres -d camera_service -f sql/camera_service.sql
psql -h localhost -U postgres -d partner_service -f sql/partner_service.sql
psql -h localhost -U postgres -d wza_service -f sql/wza_service.sql
psql -h localhost -U postgres -d bullmq_service -f sql/bullmq_service.sql
psql -h localhost -U postgres -d saga_service -f sql/saga_service.sql
```

### 3. 서비스 시작

#### 모든 서비스 한번에 시작
```bash
# 개발 모드로 모든 서비스 시작
./scripts/service-manager.sh start dev

# 서비스 상태 확인
./scripts/service-manager.sh status
```

#### 개별 서비스 시작
```bash
# API Gateway
pnpm run start:gateway

# Auth Service
pnpm run start:auth

# Admin Service
pnpm run start:admin

# Camera Service
pnpm run start:camera

# Partner Service
pnpm run start:partner

# WZA Monitor Service
pnpm run start:wza-monitor

# BullMQ Service
pnpm run start:bullmq
```

## 🏗️ 프로젝트 구조

### 디렉토리 구조
```
backend/
├── apps/                    # 마이크로서비스 애플리케이션
│   ├── api-gateway/        # API 게이트웨이 (포트: 3000)
│   ├── api-auth/          # 인증 서비스 (포트: 3001)
│   ├── api-admin/         # 관리자 서비스 (포트: 3002)
│   ├── api-camera/        # 카메라 서비스 (포트: 3003)
│   ├── api-partner/       # 파트너 서비스 (포트: 3004)
│   ├── api-wza-monitor/   # 모니터링 서비스 (포트: 3005)
│   └── api-bullmq/        # 백그라운드 작업 서비스 (포트: 3006)
├── libs/                   # 공유 라이브러리
│   ├── shared/            # 공통 유틸리티 및 서비스
│   ├── entities/          # 데이터베이스 엔티티
│   ├── database/          # 데이터베이스 설정
│   └── config/            # 설정 관리
├── scripts/               # 관리 스크립트
├── docs/                  # 문서
├── sql/                   # 데이터베이스 스키마
└── infra/                  # 인프라 설정
```

### 서비스별 구조
```
apps/api-auth/
├── src/
│   ├── controllers/        # REST API 컨트롤러
│   ├── services/          # 비즈니스 로직
│   ├── modules/           # NestJS 모듈
│   ├── guards/            # 인증/인가 가드
│   ├── decorators/        # 커스텀 데코레이터
│   ├── dto/               # 데이터 전송 객체
│   ├── entities/          # 데이터베이스 엔티티
│   ├── tests/             # 테스트 파일
│   └── app.module.ts      # 메인 모듈
├── .env.local.enc         # 암호화된 로컬 환경변수
├── .env.production.enc    # 암호화된 프로덕션 환경변수
├── .env.key               # 암호화 키
└── package.json           # 패키지 설정
```

## 🔧 개발 워크플로우

### 1. 새 기능 개발

#### 브랜치 전략
```bash
# 기능 개발 브랜치
git checkout -b feature/user-authentication

# 버그 수정 브랜치
git checkout -b bugfix/api-key-validation

# 핫픽스 브랜치
git checkout -b hotfix/critical-security-fix
```

#### 개발 프로세스
1. **이슈 생성**: GitHub Issues에서 작업할 이슈 생성
2. **브랜치 생성**: 기능별 브랜치 생성
3. **개발**: 로컬에서 기능 개발 및 테스트
4. **테스트**: 단위 테스트 및 통합 테스트 실행
5. **커밋**: 의미있는 커밋 메시지로 변경사항 커밋
6. **푸시**: 브랜치를 원격 저장소에 푸시
7. **PR 생성**: Pull Request 생성 및 코드 리뷰

### 2. 코드 스타일 및 컨벤션

#### TypeScript 컨벤션
```typescript
// 파일명: kebab-case
// user-service.ts

// 클래스명: PascalCase
export class UserService {
  // 메서드명: camelCase
  async createUser(userData: CreateUserDto): Promise<User> {
    // 변수명: camelCase
    const hashedPassword = await this.hashPassword(userData.password);
    
    // 상수명: UPPER_SNAKE_CASE
    const MAX_RETRY_ATTEMPTS = 3;
    
    return this.userRepository.save({
      ...userData,
      password: hashedPassword,
    });
  }
}

// 인터페이스명: PascalCase with I prefix
interface IUserRepository {
  findById(id: string): Promise<User | null>;
  save(user: User): Promise<User>;
}

// 타입명: PascalCase
type UserRole = 'admin' | 'user' | 'partner';
```

#### NestJS 컨벤션
```typescript
// 컨트롤러
@Controller('users')
@UseGuards(AuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createUserDto: CreateUserDto): Promise<User> {
    return this.userService.create(createUserDto);
  }
}

// 서비스
@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    // 비즈니스 로직 구현
  }
}
```

### 3. 테스트 작성

#### 단위 테스트
```typescript
// user.service.spec.ts
describe('UserService', () => {
  let service: UserService;
  let repository: Repository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
          useValue: {
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    repository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should create a user', async () => {
    const createUserDto: CreateUserDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    const expectedUser: User = {
      id: '1',
      email: 'test@example.com',
      password: 'hashedPassword',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    jest.spyOn(repository, 'save').mockResolvedValue(expectedUser);

    const result = await service.create(createUserDto);

    expect(result).toEqual(expectedUser);
    expect(repository.save).toHaveBeenCalledWith(expect.objectContaining({
      email: createUserDto.email,
    }));
  });
});
```

#### 통합 테스트
```typescript
// user.controller.spec.ts
describe('UserController (Integration)', () => {
  let app: INestApplication;
  let userService: UserService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    userService = moduleFixture.get<UserService>(UserService);
    await app.init();
  });

  it('/users (POST)', () => {
    return request(app.getHttpServer())
      .post('/users')
      .send({
        email: 'test@example.com',
        password: 'password123',
      })
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('email', 'test@example.com');
        expect(res.body).not.toHaveProperty('password');
      });
  });
});
```

#### 테스트 실행
```bash
# 모든 테스트 실행
pnpm test

# 특정 서비스 테스트
pnpm test api-auth

# 테스트 커버리지
pnpm test:cov

# E2E 테스트
pnpm test:e2e
```

## 🔐 인증 및 보안

### API 키 시스템

#### API 키 생성
```bash
# 새 API 키 생성
./scripts/create-api-key.sh

# 파트너용 API 키 생성
./scripts/create-api-key.sh partner "My Partner Key" "read,write"
```

#### API 키 사용
```typescript
// 컨트롤러에서 API 키 검증
@Controller('protected')
@RequireApiKey(['read', 'write'])
export class ProtectedController {
  @Get()
  async getData() {
    return { message: 'Protected data' };
  }
}

// 클라이언트에서 API 키 사용
const response = await fetch('/api/protected', {
  headers: {
    'X-API-Key': 'your-api-key-here',
  },
});
```

### JWT 토큰

#### 토큰 생성
```typescript
// AuthService에서 토큰 생성
async generateTokens(user: User) {
  const payload = { sub: user.id, email: user.email };
  
  const accessToken = this.jwtService.sign(payload, {
    expiresIn: '15m',
  });
  
  const refreshToken = this.jwtService.sign(payload, {
    expiresIn: '7d',
  });
  
  return { accessToken, refreshToken };
}
```

#### 토큰 검증
```typescript
// JWT 가드 사용
@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  @Get()
  async getProfile(@Request() req) {
    return req.user;
  }
}
```

## 🗄️ 데이터베이스 관리

### 마이그레이션

#### 새 마이그레이션 생성
```bash
# TypeORM 마이그레이션 생성
npx typeorm migration:create -n CreateUserTable

# 마이그레이션 실행
npx typeorm migration:run
```

#### 마이그레이션 파일 예시
```typescript
// 1234567890-CreateUserTable.ts
import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserTable1234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE users;`);
  }
}
```

### 시드 데이터

#### 파트너 시드 데이터 생성
```bash
# 파트너 서비스 시드 데이터 실행
./scripts/seed-partner.sh
```

#### 시드 데이터 예시
```typescript
// seed-partner.ts
export class PartnerSeeder {
  async seed() {
    const systemPartner = {
      name: 'System Partner',
      type: 'system',
      status: 'active',
      commissionRate: 0.1,
    };

    await this.partnerRepository.save(systemPartner);
  }
}
```

## 📊 모니터링 및 디버깅

### 로그 관리

#### 로그 레벨 설정
```typescript
// main.ts
const app = await NestFactory.create(AppModule, {
  logger: ['error', 'warn', 'log', 'debug', 'verbose'],
});
```

#### 구조화된 로깅
```typescript
// logger.service.ts
@Injectable()
export class LoggerService {
  private readonly logger = new Logger('UserService');

  logUserAction(userId: string, action: string, details: any) {
    this.logger.log({
      userId,
      action,
      details,
      timestamp: new Date().toISOString(),
    });
  }
}
```

### 성능 모니터링

#### 메트릭 수집
```typescript
// metrics.service.ts
@Injectable()
export class MetricsService {
  private readonly requestCounter = new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status'],
  });

  incrementRequestCounter(method: string, route: string, status: number) {
    this.requestCounter.inc({ method, route, status });
  }
}
```

## 🚀 배포 및 운영

### 환경별 설정

#### 개발 환경
```bash
# 개발 모드로 시작
./scripts/service-manager.sh start dev

# 환경변수 확인
cat .env.local
```

#### 프로덕션 환경
```bash
# 프로덕션 모드로 시작
./scripts/service-manager.sh start prod

# 환경변수 암호화
./scripts/encrypt-env.sh

# 키 로테이션
ROTATE_ENV=production ./scripts/rotate-keys.sh
```

### 헬스 체크

#### 서비스 헬스 체크
```typescript
// health.controller.ts
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
    ]);
  }
}
```

## 🔧 문제 해결

### 일반적인 문제

#### 서비스가 시작되지 않는 경우
```bash
# 포트 충돌 확인
lsof -i :3000

# 프로세스 정리
./scripts/service-manager.sh stop dev

# 로그 확인
tail -f logs/*.log

# 재시작
./scripts/service-manager.sh start dev
```

#### 데이터베이스 연결 문제
```bash
# PostgreSQL 서비스 상태 확인
sudo systemctl status postgresql

# 연결 테스트
psql -h localhost -U postgres -d auth_service -c "SELECT 1;"

# PostgreSQL 재시작
sudo systemctl restart postgresql
```

#### API 키 문제
```bash
# API 키 생성
./scripts/create-api-key.sh

# API 키 검증
curl -H "X-API-Key: your-key" http://localhost:3000/api/test
```

### 디버깅 팁

#### 로그 레벨 변경
```typescript
// 개발 중 디버그 로그 활성화
const app = await NestFactory.create(AppModule, {
  logger: ['debug'],
});
```

#### 프로파일링
```bash
# Node.js 프로파일링
node --prof dist/apps/api-auth/main.js

# 메모리 사용량 모니터링
node --inspect dist/apps/api-auth/main.js
```

## 📚 추가 리소스

- [NestJS 공식 문서](https://docs.nestjs.com/)
- [TypeORM 문서](https://typeorm.io/)
- [PostgreSQL 문서](https://www.postgresql.org/docs/)
- [Redis 문서](https://redis.io/docs/)
- [API 키 가이드](./API_KEY_GUIDE.md)
- [배포 가이드](./DEPLOYMENT.md)
- [아키텍처 가이드](./ARCHITECTURE.md)

이 가이드를 따라하면 SoloLite 백엔드 시스템을 효율적으로 개발하고 운영할 수 있습니다.
