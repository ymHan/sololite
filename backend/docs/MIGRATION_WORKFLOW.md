# 실제 마이그레이션 워크플로우

> 엔티티 변경부터 프로덕션 배포까지의 실제 마이그레이션 과정

---

## 📋 목차

1. [시나리오 1: 새 컬럼 추가](#시나리오-1-새-컬럼-추가)
2. [시나리오 2: 새 테이블 생성](#시나리오-2-새-테이블-생성)
3. [시나리오 3: 컬럼 수정/삭제](#시나리오-3-컬럼-수정삭제)
4. [시나리오 4: 인덱스 추가](#시나리오-4-인덱스-추가)
5. [프로덕션 배포](#프로덕션-배포)

---

## 시나리오 1: 새 컬럼 추가

**예제**: User 엔티티에 `phoneNumber` 컬럼 추가

### Step 1: 엔티티 수정

```typescript
// libs/entities/auth-service/user.entity.ts

@Entity('users', { schema: 'auth' })
export class UserEntity extends BaseEntity {
  // ... 기존 컬럼들
  
  @Column({ type: 'varchar', length: 20, nullable: true })  // ← NEW
  phoneNumber?: string;  // ← NEW
}
```

### Step 2: 마이그레이션 생성

```bash
# 방법 1: 대화형 인터페이스
pnpm migration:generate

# 프롬프트:
# 서비스 번호 또는 이름: 1 (또는 auth)
# 마이그레이션 이름: AddPhoneNumberToUser

# 방법 2: 직접 명령어
pnpm migration:auth:generate migrations/auth-service/AddPhoneNumberToUser
```

### Step 3: 생성된 마이그레이션 파일 확인

```bash
# 생성된 파일 열기
cat migrations/auth-service/1728000000000-AddPhoneNumberToUser.ts
```

**자동 생성된 내용:**
```typescript
import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPhoneNumberToUser1728000000000 implements MigrationInterface {
    name = 'AddPhoneNumberToUser1728000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "auth"."users" 
            ADD "phoneNumber" character varying(20)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "auth"."users" 
            DROP COLUMN "phoneNumber"
        `);
    }
}
```

### Step 4: 마이그레이션 검토 및 수정 (필요 시)

```typescript
// 예: NOT NULL 제약조건 추가하려면
public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. 컬럼 추가 (nullable)
    await queryRunner.query(`
        ALTER TABLE "auth"."users" 
        ADD "phoneNumber" character varying(20)
    `);
    
    // 2. 기존 데이터에 기본값 설정
    await queryRunner.query(`
        UPDATE "auth"."users" 
        SET "phoneNumber" = '' 
        WHERE "phoneNumber" IS NULL
    `);
    
    // 3. NOT NULL 제약조건 추가
    await queryRunner.query(`
        ALTER TABLE "auth"."users" 
        ALTER COLUMN "phoneNumber" SET NOT NULL
    `);
}
```

### Step 5: 로컬에서 마이그레이션 실행

```bash
# 방법 1: 대화형
pnpm migration:run
# → 1 (auth 선택)
# → y (확인)

# 방법 2: 직접 명령어
pnpm migration:auth:run
```

### Step 6: 결과 확인

```bash
# PostgreSQL에서 확인
docker exec -it sololite-postgres-master psql -U postgres -d auth_service -c "\d auth.users"

# phoneNumber 컬럼이 추가되었는지 확인

# 마이그레이션 테이블 확인
docker exec -it sololite-postgres-master psql -U postgres -d auth_service -c "SELECT * FROM typeorm_migrations ORDER BY timestamp DESC LIMIT 5;"
```

### Step 7: 애플리케이션 테스트

```bash
# 서비스 시작
pnpm start:auth

# 테스트 실행
pnpm test:auth

# API 테스트
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123","phoneNumber":"010-1234-5678"}'
```

### Step 8: Git 커밋

```bash
git add libs/entities/auth-service/user.entity.ts
git add migrations/auth-service/1728000000000-AddPhoneNumberToUser.ts
git commit -m "feat(auth): Add phoneNumber column to User entity"
git push
```

---

## 시나리오 2: 새 테이블 생성

**예제**: Auth 서비스에 `user_preferences` 테이블 추가

### Step 1: 엔티티 파일 생성

```bash
# 새 엔티티 파일 생성
touch libs/entities/auth-service/user-preference.entity.ts
```

```typescript
// libs/entities/auth-service/user-preference.entity.ts
import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { UserEntity } from './user.entity';

@Entity('user_preferences', { schema: 'auth' })
export class UserPreferenceEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  @Index()
  userId: string;

  @Column({ type: 'varchar', length: 100 })
  key: string;

  @Column({ type: 'text' })
  value: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'userId' })
  user: UserEntity;
}
```

### Step 2: index.ts에 추가

```typescript
// libs/entities/auth-service/index.ts
export * from './user-preference.entity';
```

### Step 3: Database Module에 추가

```typescript
// libs/database/auth-database.module.ts
import {
  // ... 기존 imports
  UserPreferenceEntity,  // ← NEW
} from '@libs/entities/auth-service';

// entities 배열에 추가
entities: [
  // ... 기존 엔티티들
  UserPreferenceEntity,  // ← NEW
],
```

### Step 4: 마이그레이션 생성

```bash
pnpm migration:generate
# → auth
# → CreateUserPreferencesTable
```

### Step 5: 마이그레이션 실행 및 확인

```bash
pnpm migration:auth:run

# 테이블 확인
docker exec -it sololite-postgres-master psql -U postgres -d auth_service -c "\d auth.user_preferences"
```

---

## 시나리오 3: 컬럼 수정/삭제

**예제**: User 테이블의 `email` 컬럼을 unique로 변경

### Step 1: 엔티티 수정

```typescript
// libs/entities/auth-service/user.entity.ts

@Column({ type: 'varchar', length: 255, unique: true })  // ← unique 추가
email: string;
```

### Step 2: 마이그레이션 생성

```bash
pnpm migration:generate
# → auth
# → MakeEmailUnique
```

### Step 3: 생성된 마이그레이션 확인

```typescript
// migrations/auth-service/xxx-MakeEmailUnique.ts
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        CREATE UNIQUE INDEX "UQ_users_email" 
        ON "auth"."users" ("email")
    `);
}

public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        DROP INDEX "auth"."UQ_users_email"
    `);
}
```

### Step 4: 데이터 검증 (중요!)

```bash
# 중복 데이터 확인
docker exec -it sololite-postgres-master psql -U postgres -d auth_service <<EOF
SELECT email, COUNT(*) 
FROM auth.users 
GROUP BY email 
HAVING COUNT(*) > 1;
EOF

# 중복이 있다면 먼저 정리!
```

### Step 5: 마이그레이션 실행

```bash
pnpm migration:auth:run
```

---

## 시나리오 4: 인덱스 추가

**예제**: User 테이블의 `createdAt`에 인덱스 추가

### Step 1: 엔티티 수정

```typescript
// libs/entities/auth-service/user.entity.ts

@Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
@Index()  // ← 인덱스 추가
createdAt: Date;
```

### Step 2: 마이그레이션 생성 및 실행

```bash
pnpm migration:generate
# → auth
# → AddIndexToUserCreatedAt

pnpm migration:auth:run
```

### Step 3: 인덱스 확인

```bash
docker exec -it sololite-postgres-master psql -U postgres -d auth_service -c "\di auth.*"
```

---

## 시나리오 5: 데이터 마이그레이션

**예제**: 기존 사용자의 role을 'USER'에서 'CUSTOMER'로 변경

### Step 1: 빈 마이그레이션 생성

```bash
pnpm migration:create
# → auth
# → UpdateUserRolesToCustomer
```

### Step 2: 마이그레이션 수동 작성

```typescript
// migrations/auth-service/xxx-UpdateUserRolesToCustomer.ts
import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateUserRolesToCustomer1728000000000 implements MigrationInterface {
    name = 'UpdateUserRolesToCustomer1728000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 트랜잭션 시작 (자동)
        await queryRunner.query(`
            UPDATE auth.users 
            SET role = 'CUSTOMER' 
            WHERE role = 'USER'
        `);
        
        // 로그 기록
        console.log('✅ Updated user roles from USER to CUSTOMER');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // 롤백: 원래대로 복원
        await queryRunner.query(`
            UPDATE auth.users 
            SET role = 'USER' 
            WHERE role = 'CUSTOMER'
        `);
        
        console.log('✅ Reverted user roles from CUSTOMER to USER');
    }
}
```

### Step 3: 테스트 환경에서 먼저 실행

```bash
# 개발 DB에서 테스트
pnpm migration:auth:run

# 결과 확인
docker exec -it sololite-postgres-master psql -U postgres -d auth_service -c "SELECT role, COUNT(*) FROM auth.users GROUP BY role;"
```

### Step 4: 롤백 테스트

```bash
# 롤백 테스트
pnpm migration:auth:revert

# 다시 실행
pnpm migration:auth:run
```

---

## 🔄 전체 워크플로우 (실전)

### 일반적인 개발 사이클

```bash
# 1. 기능 브랜치 생성
git checkout -b feature/add-phone-number

# 2. 엔티티 수정
vim libs/entities/auth-service/user.entity.ts

# 3. 마이그레이션 생성
pnpm migration:generate
# → auth → AddPhoneNumberToUser

# 4. 생성된 파일 검토
cat migrations/auth-service/1728000000000-AddPhoneNumberToUser.ts

# 5. 로컬에서 마이그레이션 실행
pnpm migration:auth:run

# 6. 애플리케이션 테스트
pnpm start:auth
pnpm test:auth

# 7. 문제 있으면 롤백
pnpm migration:auth:revert
# → 엔티티 수정 → 다시 생성

# 8. 정상 동작 확인 후 커밋
git add libs/entities/auth-service/user.entity.ts
git add migrations/auth-service/1728000000000-AddPhoneNumberToUser.ts
git commit -m "feat(auth): Add phoneNumber to User"

# 9. PR 생성
git push origin feature/add-phone-number
```

---

## 🚀 프로덕션 배포

### 준비 단계

#### 1. 스테이징 환경에서 검증

```bash
# 스테이징 서버에서
cd /path/to/backend
git pull origin main

# 마이그레이션 실행 (dry-run)
pnpm migration:auth:show
# → 실행될 마이그레이션 확인

# 백업
pg_dump -h staging-db -U postgres auth_service > backup-staging-$(date +%Y%m%d).sql

# 마이그레이션 실행
pnpm migration:auth:run

# 애플리케이션 테스트
pnpm start:auth
curl http://staging-api:3001/health
```

#### 2. 프로덕션 배포 계획

```bash
# 배포 체크리스트 작성
- [ ] 데이터베이스 백업 완료
- [ ] 마이그레이션 파일 검토 완료
- [ ] 스테이징 검증 완료
- [ ] 롤백 계획 수립
- [ ] 다운타임 계획 (필요 시)
- [ ] 팀 공지
```

### 프로덕션 실행

#### 방법 1: 자동 실행 (권장)

```bash
# .env.production
NODE_ENV=production

# 애플리케이션 시작 시 자동 실행
# (migrationsRun: process.env.NODE_ENV === 'production')
pnpm start:all

# 로그 확인
tail -f logs/auth.log | grep migration
```

#### 방법 2: 수동 실행

```bash
# 1. 백업
pg_dump -h prod-db -U postgres auth_service > backup-prod-$(date +%Y%m%d-%H%M%S).sql

# 2. 마이그레이션 실행 전 확인
NODE_ENV=production pnpm migration:auth:show

# 3. 실행
NODE_ENV=production pnpm migration:auth:run

# 4. 확인
psql -h prod-db -U postgres -d auth_service -c "SELECT * FROM typeorm_migrations ORDER BY timestamp DESC LIMIT 5;"

# 5. 애플리케이션 시작
NODE_ENV=production pnpm start:auth
```

### 롤백 (문제 발생 시)

```bash
# 1. 애플리케이션 중지
pkill -f "api-auth"

# 2. 마이그레이션 롤백
NODE_ENV=production pnpm migration:auth:revert

# 3. 백업에서 복원 (필요 시)
psql -h prod-db -U postgres -d auth_service < backup-prod-YYYYMMDD-HHMMSS.sql

# 4. 애플리케이션 재시작
NODE_ENV=production pnpm start:auth
```

---

## 🎯 실전 예제: 복잡한 마이그레이션

### 예제: User 테이블 리팩토링

**요구사항:**
1. `firstName`, `lastName` → `fullName`으로 통합
2. 기존 데이터 보존

#### Step 1: 마이그레이션 파일 수동 작성

```bash
pnpm migration:create
# → auth
# → RefactorUserNameFields
```

#### Step 2: 마이그레이션 로직 작성

```typescript
// migrations/auth-service/xxx-RefactorUserNameFields.ts
import { MigrationInterface, QueryRunner } from "typeorm";

export class RefactorUserNameFields1728000000000 implements MigrationInterface {
    name = 'RefactorUserNameFields1728000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. 새 컬럼 추가
        await queryRunner.query(`
            ALTER TABLE "auth"."users" 
            ADD COLUMN "fullName" VARCHAR(255)
        `);
        
        // 2. 기존 데이터 마이그레이션
        await queryRunner.query(`
            UPDATE "auth"."users" 
            SET "fullName" = CONCAT("firstName", ' ', "lastName")
            WHERE "firstName" IS NOT NULL OR "lastName" IS NOT NULL
        `);
        
        // 3. NOT NULL 제약조건 추가 (선택사항)
        await queryRunner.query(`
            ALTER TABLE "auth"."users" 
            ALTER COLUMN "fullName" SET NOT NULL
        `);
        
        // 4. 기존 컬럼 삭제
        await queryRunner.query(`
            ALTER TABLE "auth"."users" 
            DROP COLUMN "firstName",
            DROP COLUMN "lastName"
        `);
        
        console.log('✅ User name fields refactored successfully');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // 롤백: 역순으로 복원
        
        // 1. 기존 컬럼 추가
        await queryRunner.query(`
            ALTER TABLE "auth"."users" 
            ADD COLUMN "firstName" VARCHAR(100),
            ADD COLUMN "lastName" VARCHAR(100)
        `);
        
        // 2. 데이터 복원 (간단히 fullName을 firstName으로)
        await queryRunner.query(`
            UPDATE "auth"."users" 
            SET "firstName" = "fullName"
        `);
        
        // 3. fullName 컬럼 삭제
        await queryRunner.query(`
            ALTER TABLE "auth"."users" 
            DROP COLUMN "fullName"
        `);
        
        console.log('✅ Reverted user name fields refactoring');
    }
}
```

#### Step 3: 엔티티 수정

```typescript
// libs/entities/auth-service/user.entity.ts

// Before
@Column({ type: 'varchar', length: 100 })
firstName: string;

@Column({ type: 'varchar', length: 100 })
lastName: string;

// After
@Column({ type: 'varchar', length: 255 })
fullName: string;
```

#### Step 4: 실행 및 테스트

```bash
# 마이그레이션 실행
pnpm migration:auth:run

# 데이터 확인
docker exec -it sololite-postgres-master psql -U postgres -d auth_service -c "SELECT id, fullName FROM auth.users LIMIT 5;"

# 테스트
pnpm test:auth
```

---

## 🔐 안전한 마이그레이션 체크리스트

### 실행 전 ✅

- [ ] **백업 완료**
  ```bash
  pg_dump -U postgres auth_service > backup-$(date +%Y%m%d-%H%M%S).sql
  ```

- [ ] **마이그레이션 파일 검토**
  - SQL 문법 확인
  - down() 메서드 구현 확인
  - 트랜잭션 고려

- [ ] **데이터 영향도 분석**
  - 기존 데이터와 충돌 여부
  - NOT NULL 컬럼 추가 시 기본값 설정
  - UNIQUE 제약조건 추가 시 중복 데이터 확인

- [ ] **테스트 환경에서 먼저 실행**
  ```bash
  # 로컬/스테이징에서 테스트
  pnpm migration:run
  pnpm test
  ```

### 실행 중 ⏸️

- [ ] **로그 모니터링**
  ```bash
  tail -f logs/auth.log
  ```

- [ ] **에러 발생 시 즉시 중단**
  - 트랜잭션이 활성화되어 있으면 자동 롤백

### 실행 후 ✅

- [ ] **스키마 확인**
  ```bash
  psql -d auth_service -c "\d auth.users"
  ```

- [ ] **데이터 무결성 확인**
  ```bash
  SELECT COUNT(*) FROM auth.users;
  ```

- [ ] **애플리케이션 테스트**
  ```bash
  pnpm start:auth
  pnpm test:auth
  ```

- [ ] **마이그레이션 기록 확인**
  ```bash
  SELECT * FROM typeorm_migrations ORDER BY timestamp DESC LIMIT 5;
  ```

---

## 📊 마이그레이션 명령어 치트시트

### 생성

```bash
# 자동 생성 (엔티티 변경 감지)
pnpm migration:generate
pnpm migration:auth:generate migrations/auth-service/MigrationName

# 빈 템플릿 생성
pnpm migration:create
pnpm migration:auth:create migrations/auth-service/CustomMigration
```

### 실행

```bash
# 대화형
pnpm migration:run

# 특정 서비스
pnpm migration:auth:run
pnpm migration:admin:run

# 모든 서비스
pnpm migration:run:all
```

### 확인

```bash
# 실행된 마이그레이션 목록
pnpm migration:auth:show

# 또는 SQL로
psql -d auth_service -c "SELECT * FROM typeorm_migrations;"
```

### 롤백

```bash
# 마지막 마이그레이션 롤백
pnpm migration:auth:revert

# 여러 번 롤백
pnpm migration:auth:revert
pnpm migration:auth:revert
```

---

## ⚠️ 주의사항

### ❌ 하지 말아야 할 것

1. **이미 실행된 마이그레이션 수정**
   ```bash
   # ❌ 나쁜 예
   vim migrations/auth-service/1728000000000-AddPhoneNumber.ts
   # (이미 실행된 파일)
   
   # ✅ 좋은 예
   pnpm migration:generate
   # → AddPhoneNumberValidation (새 마이그레이션)
   ```

2. **프로덕션에서 synchronize 사용**
   ```typescript
   // ❌ 절대 금지!
   synchronize: true  // in production
   ```

3. **백업 없이 실행**
   ```bash
   # ❌ 위험!
   pnpm migration:run  # without backup
   
   # ✅ 안전!
   pg_dump ... > backup.sql
   pnpm migration:run
   ```

### ✅ 해야 할 것

1. **항상 down() 메서드 구현**
2. **트랜잭션 사용 (기본 활성화)**
3. **테스트 환경에서 먼저 검증**
4. **백업 필수 (프로덕션)**
5. **Git 커밋 (마이그레이션 파일)**

---

## 🎓 실습 예제

직접 해보면서 배우기:

### 실습 1: 간단한 컬럼 추가

```bash
# 1. User 엔티티에 nickname 추가
# 2. 마이그레이션 생성
# 3. 실행
# 4. 확인
# 5. 롤백
# 6. 다시 실행
```

### 실습 2: 관계 추가

```bash
# 1. User와 UserPreference 관계 설정
# 2. 마이그레이션 생성 (FK 자동 생성)
# 3. 실행 및 확인
```

---

## 📚 참고 문서

- [DATABASE_MIGRATION_STRATEGY.md](./DATABASE_MIGRATION_STRATEGY.md) - 전체 전략
- [DATABASE_INITIAL_SETUP.md](./DATABASE_INITIAL_SETUP.md) - 초기 설정
- [TypeORM Migrations](https://typeorm.io/migrations) - 공식 문서

---

**작성일**: 2025년 10월 1일

