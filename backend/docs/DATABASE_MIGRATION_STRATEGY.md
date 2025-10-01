# 데이터베이스 마이그레이션 전략

> 작성일: 2025년 10월 1일  
> 버전: 1.0.0

---

## 📋 목차

1. [개요](#개요)
2. [현재 상황](#현재-상황)
3. [마이그레이션 전략](#마이그레이션-전략)
4. [구현 가이드](#구현-가이드)
5. [마이그레이션 명명 규칙](#마이그레이션-명명-규칙)
6. [실행 방법](#실행-방법)
7. [롤백 전략](#롤백-전략)
8. [환경별 적용 방법](#환경별-적용-방법)
9. [주의사항](#주의사항)

---

## 개요

SoloLite 프로젝트는 **TypeORM 마이그레이션 시스템**을 사용하여 데이터베이스 스키마 변경을 버전 관리합니다.

### 왜 마이그레이션이 필요한가?

- ✅ **버전 관리**: 스키마 변경 이력을 Git으로 추적
- ✅ **안전성**: 프로덕션 환경에서 `synchronize: false` 사용
- ✅ **롤백 가능**: 문제 발생 시 이전 버전으로 복구
- ✅ **팀 협업**: 모든 개발자가 동일한 스키마 유지
- ✅ **CI/CD 자동화**: 배포 시 자동으로 마이그레이션 실행

---

## 현재 상황

### 기존 설정 (개선 전)

```typescript
// libs/config/database.config.ts
{
  synchronize: nodeEnv !== 'production',  // ❌ 개발: 자동 동기화
  migrations: [],                         // ❌ 마이그레이션 없음
  migrationsRun: false,                   // ❌ 자동 실행 안함
}
```

**문제점:**
- 프로덕션에서 스키마 변경 방법 없음
- 개발 환경에서 예기치 않은 스키마 변경 발생 가능
- 데이터 손실 위험

---

## 마이그레이션 전략

### 기본 원칙

1. **모든 스키마 변경은 마이그레이션 파일로 관리**
2. **개발 환경부터 마이그레이션 사용 (synchronize 비활성화)**
3. **마이그레이션 파일은 Git으로 버전 관리**
4. **프로덕션 배포 전 마이그레이션 검증 필수**

### 디렉토리 구조

```
backend/
├── migrations/                          # 마이그레이션 파일 저장소
│   ├── auth-service/                    # 인증 서비스 마이그레이션
│   │   ├── 1696000000000-InitialSchema.ts
│   │   ├── 1696100000000-AddUserSessions.ts
│   │   └── 1696200000000-AddApiKeys.ts
│   ├── camera-service/                  # 카메라 서비스 마이그레이션
│   │   ├── 1696000000000-InitialSchema.ts
│   │   └── 1696100000000-AddModelCapabilities.ts
│   ├── admin-service/
│   ├── bullmq-service/
│   ├── partner-service/
│   ├── wza-monitor-service/
│   ├── media-router-service/
│   ├── file-upload-service/
│   └── saga-service/
└── libs/
    └── database/
        └── migration-config/            # 마이그레이션 설정 파일
            ├── auth.config.ts
            ├── camera.config.ts
            └── ...
```

---

## 구현 가이드

### Step 1: TypeORM CLI 설정 파일 생성

각 서비스별로 마이그레이션 설정 파일을 생성합니다.

#### `libs/database/migration-config/auth.config.ts`

```typescript
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import {
  User,
  UserSession,
  Role,
  Permission,
  // ... 모든 Auth 관련 엔티티 import
} from '@libs/entities/auth-service';

// 환경변수 로드
dotenv.config({ path: '.env.local' });

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_WRITE_HOST || 'localhost',
  port: parseInt(process.env.DB_WRITE_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.AUTH_DB_NAME || 'auth_service',
  
  // 엔티티
  entities: [
    User,
    UserSession,
    Role,
    Permission,
    // ... 모든 엔티티
  ],
  
  // 마이그레이션 설정
  migrations: ['migrations/auth-service/*.ts'],
  migrationsTableName: 'typeorm_migrations',
  
  // 로깅
  logging: true,
  
  // 동기화 비활성화 (마이그레이션 사용)
  synchronize: false,
});
```

### Step 2: package.json에 스크립트 추가

```json
{
  "scripts": {
    "migration:generate": "node scripts/migration-generate.js",
    "migration:create": "node scripts/migration-create.js",
    "migration:run": "node scripts/migration-run.js",
    "migration:revert": "node scripts/migration-revert.js",
    "migration:show": "node scripts/migration-show.js",
    
    "migration:auth:generate": "typeorm-ts-node-commonjs migration:generate -d libs/database/migration-config/auth.config.ts migrations/auth-service/",
    "migration:auth:create": "typeorm-ts-node-commonjs migration:create migrations/auth-service/",
    "migration:auth:run": "typeorm-ts-node-commonjs migration:run -d libs/database/migration-config/auth.config.ts",
    "migration:auth:revert": "typeorm-ts-node-commonjs migration:revert -d libs/database/migration-config/auth.config.ts",
    
    "migration:camera:generate": "typeorm-ts-node-commonjs migration:generate -d libs/database/migration-config/camera.config.ts migrations/camera-service/",
    "migration:camera:run": "typeorm-ts-node-commonjs migration:run -d libs/database/migration-config/camera.config.ts"
  }
}
```

### Step 3: 헬퍼 스크립트 생성

#### `scripts/migration-generate.js`

```javascript
#!/usr/bin/env node

const { execSync } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const services = [
  'auth',
  'camera',
  'admin',
  'bullmq',
  'partner',
  'wza-monitor',
  'media-router',
  'file-upload',
  'saga'
];

console.log('📋 마이그레이션 생성 스크립트\n');
console.log('사용 가능한 서비스:');
services.forEach((s, i) => console.log(`  ${i + 1}. ${s}-service`));

rl.question('\n서비스 이름을 입력하세요 (예: auth): ', (service) => {
  if (!services.includes(service)) {
    console.error(`❌ 잘못된 서비스 이름: ${service}`);
    process.exit(1);
  }
  
  rl.question('마이그레이션 이름을 입력하세요 (예: AddUserRoles): ', (name) => {
    const cmd = `typeorm-ts-node-commonjs migration:generate -d libs/database/migration-config/${service}.config.ts migrations/${service}-service/${name}`;
    
    console.log(`\n🔄 실행 중: ${cmd}\n`);
    
    try {
      execSync(cmd, { stdio: 'inherit' });
      console.log(`\n✅ 마이그레이션 생성 완료!`);
      console.log(`📁 위치: migrations/${service}-service/`);
    } catch (error) {
      console.error('❌ 마이그레이션 생성 실패:', error.message);
      process.exit(1);
    }
    
    rl.close();
  });
});
```

### Step 4: Database Module 설정 변경

```typescript
// libs/database/auth-database.module.ts (예시)
TypeOrmModule.forRootAsync({
  name: 'write',
  imports: [ConfigModule.forFeature(databaseConfig)],
  useFactory: (configService: ConfigService) => {
    const config = configService.get('database.write');
    const nodeEnv = process.env.NODE_ENV || 'development';
    
    return {
      type: 'postgres',
      ...config,
      database: process.env['AUTH_DB_NAME'] || 'auth_service',
      entities: [/* ... */],
      
      // ✅ 마이그레이션 설정
      migrations: ['dist/migrations/auth-service/*.js'],
      migrationsRun: nodeEnv === 'production', // 프로덕션에서만 자동 실행
      
      // ✅ synchronize 비활성화 (모든 환경)
      synchronize: false,
      
      logging: config.logging,
    };
  },
  inject: [ConfigService],
}),
```

---

## 마이그레이션 명명 규칙

### 파일명 형식

```
{timestamp}-{PascalCaseDescription}.ts

예:
1696000000000-InitialSchema.ts
1696100000000-AddUserSessions.ts
1696200000000-AddApiKeyMonitoring.ts
1696300000000-AddPartnerPermissions.ts
```

### 클래스명 규칙

```typescript
export class AddUserSessions1696100000000 implements MigrationInterface {
  name = 'AddUserSessions1696100000000'
  
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 스키마 변경 로직
  }
  
  public async down(queryRunner: QueryRunner): Promise<void> {
    // 롤백 로직
  }
}
```

### 네이밍 컨벤션

- `Initial{ServiceName}Schema` - 초기 스키마
- `Add{TableName}` - 테이블 추가
- `Add{ColumnName}To{TableName}` - 컬럼 추가
- `Modify{ColumnName}In{TableName}` - 컬럼 수정
- `Remove{ColumnName}From{TableName}` - 컬럼 삭제
- `Create{IndexName}Index` - 인덱스 추가
- `Add{ConstraintName}Constraint` - 제약조건 추가

---

## 실행 방법

### 1. 마이그레이션 생성

#### 자동 생성 (엔티티 변경 감지)

```bash
# Auth 서비스 마이그레이션 자동 생성
pnpm migration:auth:generate AddNewColumn

# Camera 서비스 마이그레이션 자동 생성
pnpm migration:camera:generate UpdateDeviceSchema
```

#### 수동 생성 (빈 템플릿)

```bash
# 빈 마이그레이션 파일 생성
pnpm migration:auth:create AddCustomLogic
```

### 2. 마이그레이션 실행

#### 개발 환경

```bash
# Auth 서비스 마이그레이션 실행
pnpm migration:auth:run

# 모든 서비스 마이그레이션 실행
pnpm migration:run:all
```

#### 프로덕션 환경

```bash
# 환경 변수 설정
export NODE_ENV=production

# 마이그레이션 실행 (자동 또는 수동)
# 방법 1: 애플리케이션 시작 시 자동 실행 (migrationsRun: true)
pnpm start:all

# 방법 2: 수동 실행
pnpm migration:run:all
```

### 3. 마이그레이션 상태 확인

```bash
# 실행된 마이그레이션 확인
pnpm migration:auth:show

# 데이터베이스 직접 확인
psql -h localhost -U postgres -d auth_service
SELECT * FROM typeorm_migrations;
```

---

## 롤백 전략

### 마이그레이션 되돌리기

```bash
# 마지막 마이그레이션 롤백
pnpm migration:auth:revert

# 특정 마이그레이션까지 롤백
# 직접 SQL로 typeorm_migrations 테이블 수정 후 revert
```

### 롤백 예제

```typescript
export class AddUserSessions1696100000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // UP: 테이블 생성
    await queryRunner.createTable(
      new Table({
        name: 'user_sessions',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'uuid_generate_v4()',
          },
          // ...
        ],
      }),
      true
    );
  }
  
  public async down(queryRunner: QueryRunner): Promise<void> {
    // DOWN: 테이블 삭제 (롤백)
    await queryRunner.dropTable('user_sessions');
  }
}
```

### 주의사항

⚠️ **데이터 손실 위험**
- 프로덕션에서 롤백 시 데이터 손실 가능
- 롤백 전 반드시 백업 수행
- 테스트 환경에서 롤백 시나리오 검증

---

## 환경별 적용 방법

### 개발 환경 (Development)

```bash
# .env.local
NODE_ENV=development
DB_WRITE_HOST=localhost
DB_WRITE_PORT=5432
AUTH_DB_NAME=auth_service

# 마이그레이션 실행
pnpm migration:run:all
```

**특징:**
- `migrationsRun: false` - 수동 실행
- `synchronize: false` - 마이그레이션만 사용
- 개발자가 직접 마이그레이션 생성 및 실행

### 스테이징 환경 (Staging)

```bash
# .env.staging
NODE_ENV=staging
DB_WRITE_HOST=staging-db.example.com
DB_WRITE_PORT=5432

# CI/CD 파이프라인에서 자동 실행
pnpm migration:run:all
```

**특징:**
- 프로덕션과 동일한 설정
- 배포 전 마이그레이션 검증

### 프로덕션 환경 (Production)

```bash
# .env.production
NODE_ENV=production
DB_WRITE_HOST=prod-db.example.com
DB_WRITE_PORT=5432

# 애플리케이션 시작 시 자동 실행
pnpm start:all
```

**특징:**
- `migrationsRun: true` - 자동 실행
- `synchronize: false` - 필수
- Blue-Green 배포 시 마이그레이션 우선 실행

---

## 주의사항

### ✅ DO (권장 사항)

1. **마이그레이션 파일을 Git에 커밋**
   ```bash
   git add migrations/
   git commit -m "feat: Add user sessions migration"
   ```

2. **롤백 로직 구현**
   - 모든 `up()` 메서드에 대응하는 `down()` 작성

3. **테스트 환경에서 먼저 검증**
   ```bash
   # 로컬에서 테스트
   pnpm migration:run
   pnpm test
   ```

4. **트랜잭션 사용**
   ```typescript
   await queryRunner.startTransaction();
   try {
     // 마이그레이션 로직
     await queryRunner.commitTransaction();
   } catch (err) {
     await queryRunner.rollbackTransaction();
   }
   ```

5. **프로덕션 배포 전 백업**
   ```bash
   pg_dump -h localhost -U postgres auth_service > backup.sql
   ```

### ❌ DON'T (금지 사항)

1. **이미 실행된 마이그레이션 수정 금지**
   - 새로운 마이그레이션으로 수정 사항 추가

2. **synchronize: true 사용 금지 (프로덕션)**
   - 데이터 손실 위험

3. **수동 SQL 실행 금지 (프로덕션)**
   - 반드시 마이그레이션 파일로 관리

4. **마이그레이션 건너뛰기 금지**
   - 순서대로 실행 필수

5. **대용량 데이터 마이그레이션 주의**
   - 배치 처리 또는 별도 스크립트 사용

---

## CI/CD 통합

### GitHub Actions 예제

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: pnpm install
      
      - name: Run migrations
        env:
          NODE_ENV: production
          DB_WRITE_HOST: ${{ secrets.DB_HOST }}
          DB_USERNAME: ${{ secrets.DB_USER }}
          DB_PASSWORD: ${{ secrets.DB_PASS }}
        run: |
          pnpm migration:run:all
      
      - name: Build
        run: pnpm build
      
      - name: Deploy
        run: pnpm deploy
```

---

## 마이그레이션 체크리스트

### 마이그레이션 생성 전

- [ ] 엔티티 변경 사항 확인
- [ ] 기존 데이터 영향도 분석
- [ ] 롤백 시나리오 계획

### 마이그레이션 생성 후

- [ ] 생성된 SQL 검토
- [ ] `down()` 메서드 구현 확인
- [ ] 로컬에서 실행 테스트
- [ ] 롤백 테스트

### 프로덕션 배포 전

- [ ] 스테이징 환경에서 검증
- [ ] 데이터베이스 백업
- [ ] 다운타임 계획 (필요 시)
- [ ] 롤백 계획 수립

### 배포 후

- [ ] 마이그레이션 실행 상태 확인
- [ ] 애플리케이션 정상 동작 확인
- [ ] 모니터링 및 로그 확인

---

## FAQ

### Q1. 개발 중에 synchronize를 계속 사용하고 싶은데?

**A:** 권장하지 않습니다. synchronize는 예기치 않은 스키마 변경을 일으킬 수 있습니다. 대신:
1. 마이그레이션 자동 생성 사용
2. 개발 환경에서도 마이그레이션 워크플로우 적용

### Q2. 마이그레이션 생성이 너무 번거로운데?

**A:** 헬퍼 스크립트를 사용하세요:
```bash
pnpm migration:generate  # 대화형 인터페이스
```

### Q3. 여러 서비스의 마이그레이션을 한 번에 실행하려면?

**A:** `migration:run:all` 스크립트 사용:
```bash
pnpm migration:run:all
```

### Q4. 프로덕션에서 마이그레이션 실패 시?

**A:**
1. 즉시 롤백
2. 백업에서 복구
3. 문제 분석 후 수정된 마이그레이션 재배포

---

## 참고 자료

- [TypeORM Migrations 공식 문서](https://typeorm.io/migrations)
- [데이터베이스 마이그레이션 모범 사례](https://www.prisma.io/dataguide/types/relational/migration-strategies)
- [프로젝트 ARCHITECTURE.md](./ARCHITECTURE.md)

---

**작성일**: 2025년 10월 1일  
**최종 수정일**: 2025년 10월 1일  
**다음 검토 예정일**: 2025년 11월 1일

