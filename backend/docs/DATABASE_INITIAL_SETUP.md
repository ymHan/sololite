# 데이터베이스 최초 설치 가이드

> PostgreSQL을 처음 설치하거나 Docker로 새로 시작할 때 따라하는 가이드

---

## 🎯 시나리오: DB 최초 설치

새로운 PostgreSQL 인스턴스 (Docker 또는 실제 서버)에 처음으로 스키마를 생성하는 방법입니다.

---

## 🚀 방법 1: Synchronize로 초기 스키마 자동 생성 (권장)

빈 데이터베이스에서 가장 빠르게 시작하는 방법입니다.

### Step 1: Docker 시작

```bash
# Docker 환경 시작
./docker-start.sh

# 데이터베이스 생성 확인
docker exec -it sololite-postgres-master psql -U postgres -c '\l'
# 8개 데이터베이스가 보여야 함
```

### Step 2: 임시로 Synchronize 활성화

```bash
# libs/config/database.config.ts 파일 수정
# 9번 라인을 임시로 변경

# 변경 전:
synchronize: nodeEnv !== 'production',

# 변경 후:
synchronize: true,  // 임시: 초기 스키마 생성용
```

**또는 환경변수로 제어:**

```bash
# .env.local에 추가
DB_SYNCHRONIZE=true

# libs/config/database.config.ts 수정:
synchronize: process.env.DB_SYNCHRONIZE === 'true',
```

### Step 3: 애플리케이션 시작 (스키마 자동 생성)

```bash
# 각 서비스를 한 번씩 시작 (스키마 자동 생성됨)
pnpm start:auth &
sleep 5
pkill -f "nest start"

pnpm start:admin &
sleep 5
pkill -f "nest start"

pnpm start:camera &
sleep 5
pkill -f "nest start"

# ... 나머지 서비스도 동일
```

**또는 한 번에:**

```bash
# 간단한 스크립트 실행
./scripts/init-schema.sh
```

### Step 4: 스키마 생성 확인

```bash
# Auth 서비스 테이블 확인
docker exec -it sololite-postgres-master psql -U postgres -d auth_service -c '\dt auth.*'

# 결과:
# auth.users
# auth.user_sessions
# auth.roles
# ...
```

### Step 5: Synchronize 비활성화

```bash
# libs/config/database.config.ts 원래대로 복원
synchronize: nodeEnv !== 'production',

# 또는 .env.local
DB_SYNCHRONIZE=false
```

### Step 6: 초기 마이그레이션 생성 (선택사항)

```bash
# 현재 스키마를 마이그레이션 파일로 저장
pnpm migration:auth:generate migrations/auth-service/InitialSchema
pnpm migration:admin:generate migrations/admin-service/InitialSchema
# ... 각 서비스별로
```

---

## 🔧 방법 2: 마이그레이션 파일 먼저 생성

더 안전하지만 시간이 걸리는 방법입니다.

### Step 1: Docker 시작

```bash
./docker-start.sh
```

### Step 2: Synchronize 임시 활성화 (마이그레이션 생성용)

```bash
# .env.local
DB_SYNCHRONIZE=true
```

### Step 3: 마이그레이션 자동 생성

```bash
# Auth 서비스 마이그레이션 생성
pnpm migration:auth:generate migrations/auth-service/InitialSchema

# 다른 서비스들도 생성
pnpm migration:admin:generate migrations/admin-service/InitialSchema
pnpm migration:camera:generate migrations/camera-service/InitialSchema
pnpm migration:partner:generate migrations/partner-service/InitialSchema
pnpm migration:bullmq:generate migrations/bullmq-service/InitialSchema
pnpm migration:wza-monitor:generate migrations/wza-monitor-service/InitialSchema
pnpm migration:file-upload:generate migrations/file-upload-service/InitialSchema
pnpm migration:saga:generate migrations/saga-service/InitialSchema
```

### Step 4: Synchronize 비활성화

```bash
# .env.local
DB_SYNCHRONIZE=false
```

### Step 5: 마이그레이션 실행

```bash
# 모든 마이그레이션 실행
pnpm migration:run:all

# 또는 개별 실행
pnpm migration:auth:run
pnpm migration:admin:run
# ...
```

### Step 6: 확인

```bash
# 마이그레이션 테이블 확인
docker exec -it sololite-postgres-master psql -U postgres -d auth_service -c 'SELECT * FROM typeorm_migrations;'
```

---

## 📜 방법 3: SQL 스크립트로 수동 생성 (고급)

기존 스키마 정의가 있는 경우:

### Step 1: SQL 스크립트 준비

```bash
# 각 서비스별 스키마 SQL 파일이 있다면
# 예: schema/auth-service.sql
```

### Step 2: SQL 실행

```bash
# Auth 서비스 스키마 생성
docker exec -i sololite-postgres-master psql -U postgres -d auth_service < schema/auth-service.sql

# 다른 서비스들도 동일
```

### Step 3: 마이그레이션 테이블 초기화

```bash
docker exec -it sololite-postgres-master psql -U postgres -d auth_service <<EOF
CREATE TABLE IF NOT EXISTS typeorm_migrations (
    id SERIAL PRIMARY KEY,
    timestamp BIGINT NOT NULL,
    name VARCHAR NOT NULL
);
EOF
```

---

## 🎬 초기 설치 스크립트 (자동화)

편의를 위한 초기화 스크립트를 생성했습니다:

```bash
# 실행
./scripts/init-schema.sh

# 또는
pnpm db:init
```

---

## ⚙️ 환경변수 활용 (권장)

### .env.local에 추가된 설정

```bash
# Schema Synchronization
DB_SYNCHRONIZE=false     # 기본: false

# 초기 설치 시:
DB_SYNCHRONIZE=true      # 임시로 true

# 초기 스키마 생성 후:
DB_SYNCHRONIZE=false     # 다시 false로
```

### libs/config/database.config.ts 수정

```typescript
const commonConfig = {
  autoLoadEntities: true,
  // 환경변수로 제어 가능하게 수정
  synchronize: process.env.DB_SYNCHRONIZE === 'true' || nodeEnv !== 'production',
  logging: nodeEnv === 'development',
};
```

---

## 📋 체크리스트

### ✅ DB 최초 설치 시

- [ ] Docker 시작: `./docker-start.sh`
- [ ] 데이터베이스 생성 확인: `docker exec ... psql ... -c '\l'`
- [ ] 환경변수 설정: `.env.local`에 `DB_SYNCHRONIZE=true`
- [ ] 애플리케이션 시작: 각 서비스 1회씩 실행
- [ ] 스키마 생성 확인: `\dt` 명령어로 테이블 확인
- [ ] Synchronize 비활성화: `DB_SYNCHRONIZE=false`
- [ ] 초기 마이그레이션 생성 (선택): `pnpm migration:generate`
- [ ] Git 커밋: `git add migrations/ && git commit`

---

## 🔄 운영 환경 최초 설치

프로덕션 환경에서는 **절대 synchronize 사용 금지!**

### 권장 방법

1. **스테이징에서 마이그레이션 생성**
   ```bash
   # 로컬/스테이징에서
   pnpm migration:auth:generate InitialSchema
   ```

2. **마이그레이션 파일 검증**
   ```bash
   # 생성된 SQL 검토
   cat migrations/auth-service/xxx-InitialSchema.ts
   ```

3. **프로덕션에 배포**
   ```bash
   # Git 커밋
   git add migrations/
   git commit -m "feat: Add initial schema migrations"
   git push
   ```

4. **프로덕션에서 마이그레이션 실행**
   ```bash
   # 백업 먼저!
   pg_dump -h prod-db -U postgres auth_service > backup.sql
   
   # 마이그레이션 실행
   NODE_ENV=production pnpm migration:run:all
   ```

---

## 💡 추천 워크플로우

```
┌─────────────────────────────────────────┐
│ 1. Docker 시작                          │
│    ./docker-start.sh                    │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ 2. 임시로 Synchronize 활성화            │
│    DB_SYNCHRONIZE=true                  │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ 3. 서비스 시작 (스키마 자동 생성)        │
│    pnpm start:auth (Ctrl+C로 중지)      │
│    pnpm start:admin (Ctrl+C로 중지)     │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ 4. Synchronize 비활성화                 │
│    DB_SYNCHRONIZE=false                 │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ 5. 정상 개발 시작!                       │
│    pnpm start:dev                       │
└─────────────────────────────────────────┘
```

---

**작성일**: 2025년 10월 1일

