# Admin Service Seed Data

## 개요

Admin Service의 초기 데이터를 생성하는 시드 스크립트입니다.

### 생성되는 데이터

#### 1. Super Admin 계정

| 항목     | 값                   |
| -------- | -------------------- |
| Username | `root`               |
| Email    | `admin@sololite.com` |
| Password | `Admin@1234!`        |
| Role     | `SUPER_ADMIN`        |
| 권한     | 모든 권한 (`*`)      |

⚠️ **보안 경고**: 첫 로그인 후 반드시 비밀번호를 변경하세요!

#### 2. 시스템 설정

다음 카테고리의 기본 설정이 생성됩니다:

- **System**: 시스템 이름, 버전, 유지보수 모드
- **Security**: 비밀번호 정책, 세션 타임아웃, 로그인 시도 제한
- **API**: Rate Limiting, 페이지 크기 설정
- **Email**: 이메일 알림 설정
- **Partner**: 파트너 승인 정책, 기본 할당량
- **File**: 파일 업로드 제한, 허용 확장자
- **Monitoring**: 모니터링 활성화, 로그 보관 기간

---

## 사용 방법

### 방법 1: npm 스크립트 사용 (권장)

```bash
# Admin 서비스만 시드
cd /home/onyxsard/workspace/sololite/backend
pnpm seed:admin

# 모든 서비스 시드
pnpm seed:all
```

### 방법 2: 스크립트 직접 실행

```bash
# Admin 서비스
./scripts/seed-data.sh admin

# 모든 서비스
./scripts/seed-data.sh all
```

### 방법 3: ts-node로 직접 실행

```bash
npx ts-node apps/api-admin/src/database/seeds/seed-runner.ts
```

---

## 환경 변수

시드 스크립트는 다음 환경 변수를 사용합니다:

```bash
# Admin 데이터베이스 (우선순위)
DB_ADMIN_HOST=localhost
DB_ADMIN_PORT=5432
DB_ADMIN_USER=postgres
DB_ADMIN_PASSWORD=postgres
DB_ADMIN_NAME=sololite_admin

# 또는 공통 데이터베이스 설정
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=sololite_admin
```

---

## 주의사항

### 1. 중복 실행 방지

- 시드 스크립트는 중복 실행에 안전하게 설계되었습니다
- 이미 존재하는 데이터는 건너뜁니다
- Super Admin이 이미 있으면 생성하지 않습니다

### 2. 데이터베이스 준비

시드 실행 전에 다음을 확인하세요:

```bash
# 1. 데이터베이스 생성
createdb sololite_admin

# 2. 마이그레이션 실행
pnpm migration:admin:run
```

### 3. 프로덕션 환경

⚠️ 프로덕션 환경에서는:

- 반드시 강력한 비밀번호로 변경
- 기본 이메일 주소 변경
- 불필요한 계정 삭제
- 시스템 설정 검토

---

## 트러블슈팅

### 오류: "Database connection failed"

**원인**: 데이터베이스 연결 실패

**해결**:

1. PostgreSQL이 실행 중인지 확인
2. 환경 변수가 올바른지 확인
3. 데이터베이스가 생성되었는지 확인

```bash
# PostgreSQL 상태 확인
sudo systemctl status postgresql

# 데이터베이스 확인
psql -U postgres -c "\l"
```

### 오류: "Admin user already exists"

**원인**: Super Admin이 이미 존재함

**해결**:

- 정상 동작입니다 (중복 생성 방지)
- 기존 계정을 사용하세요
- 새로 생성하려면 기존 계정 삭제 후 재실행

### 오류: "Permission denied"

**원인**: 스크립트 실행 권한 없음

**해결**:

```bash
chmod +x scripts/seed-data.sh
```

---

## 커스터마이징

### 추가 관리자 계정 생성

`admin-initial-seed.ts` 파일에서 `createAdditionalAdmins` 메서드를 활성화하세요:

```typescript
// createAdditionalAdmins 메서드 주석 해제
await this.createAdditionalAdmins(dataSource);
```

생성되는 추가 계정:

- `admin` / `Admin@5678!` (ADMIN 권한)
- `viewer` / `Viewer@5678!` (VIEWER 권한)

### 시스템 설정 수정

`admin-initial-seed.ts`의 `defaultConfigs` 배열에서 원하는 설정을 추가/수정하세요:

```typescript
{
  key: 'custom.setting',
  value: 'custom_value',
  value_type: 'string',
  category: 'custom',
  description: '커스텀 설정',
  is_public: false,
}
```

---

## 개발 워크플로우

### 1. 초기 개발 환경 설정

```bash
# 1. 데이터베이스 생성
createdb sololite_admin

# 2. 마이그레이션 실행
pnpm migration:admin:run

# 3. 시드 데이터 실행
pnpm seed:admin

# 4. 서비스 시작
pnpm start:admin
```

### 2. 데이터 초기화 (개발 중)

```bash
# 1. 데이터베이스 드롭
dropdb sololite_admin

# 2. 재생성
createdb sololite_admin

# 3. 마이그레이션 + 시드 실행
pnpm migration:admin:run && pnpm seed:admin
```

### 3. 프로덕션 배포

```bash
# 1. 마이그레이션 실행 (자동화)
pnpm migration:admin:run

# 2. 시드 데이터 실행 (한 번만)
pnpm seed:admin

# 3. 서비스 시작
pnpm start:all
```

---

## API로 계정 생성

시드 데이터 대신 API로 직접 계정을 생성할 수도 있습니다:

```bash
# Super Admin으로 로그인 후
curl -X POST https://api.yourdomain.com/api/v1/admin/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newadmin",
    "email": "newadmin@example.com",
    "password": "SecurePassword123!",
    "firstName": "New",
    "lastName": "Admin",
    "role": "ADMIN",
    "permissions": {
      "users": ["read", "update"],
      "partner": ["read", "approve"]
    }
  }'
```

---

## 보안 체크리스트

초기 설정 후 반드시 확인:

- [ ] Root 계정 비밀번호 변경
- [ ] 기본 이메일 주소 변경
- [ ] 불필요한 테스트 계정 삭제
- [ ] JWT Secret 변경
- [ ] Rate Limiting 설정 확인
- [ ] CORS 설정 확인
- [ ] 로그 설정 확인

---

## 관련 문서

- [Admin Service API 문서](../../README.md)
- [프로덕션 배포 가이드](../../../../docs/DEPLOYMENT.md)
- [보안 가이드](../../../../docs/SECURITY.md)

---

_마지막 업데이트: 2025-10-11_
