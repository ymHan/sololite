# 🔐 Admin Service RBAC 모델 전환 완료

## 개요

Admin Service의 권한 관리를 **단순 모델**에서 **RBAC (Role-Based Access Control) 모델**로 전환했습니다.

**전환 날짜:** 2025-10-11  
**영향 범위:** admin_service 데이터베이스

---

## 변경 사항

### ❌ 제거된 테이블

| 테이블              | 상태       | 사유                 |
| ------------------- | ---------- | -------------------- |
| `admin.admin_users` | **삭제됨** | admins 테이블로 대체 |

### ✅ 사용 중인 테이블 (RBAC)

| 테이블                   | 목적               | 레코드 수 |
| ------------------------ | ------------------ | --------- |
| `admin.admins`           | 관리자 계정 (메인) | 1         |
| `admin.roles`            | 역할 정의          | 4         |
| `admin.permissions`      | 권한 정의          | 27        |
| `admin.admin_roles`      | 관리자-역할 매핑   | 1         |
| `admin.role_permissions` | 역할-권한 매핑     | 58        |
| `admin.admin_sessions`   | 세션 관리          | 0         |
| `system.system_configs`  | 시스템 설정        | 23        |

---

## RBAC 구조

### 역할 (4개)

| Code            | Name                | Priority | 권한 개수 | 설명                      |
| --------------- | ------------------- | -------- | --------- | ------------------------- |
| **SUPER_ADMIN** | Super Administrator | 100      | **27개**  | 모든 권한                 |
| **ADMIN**       | Administrator       | 80       | 24개      | 대부분 권한 (system 제외) |
| **MODERATOR**   | Moderator           | 50       | 0개       | 향후 설정                 |
| **VIEWER**      | Viewer              | 10       | 7개       | 읽기 전용                 |

### 권한 카테고리 (7개)

| 카테고리    | 권한 개수 | 권한 목록                             |
| ----------- | --------- | ------------------------------------- |
| **admin**   | 4         | create, read, update, delete          |
| **users**   | 4         | create, read, update, delete          |
| **config**  | 4         | create, read, update, delete          |
| **partner** | 5         | create, read, update, delete, approve |
| **camera**  | 5         | create, read, update, delete, control |
| **system**  | 4         | read, update, restart, backup         |
| **audit**   | 1         | read                                  |

---

## Super Admin 계정

### 로그인 정보

| 항목               | 값                |
| ------------------ | ----------------- |
| **Email**          | ymhan@hogak.co.kr |
| **Password**       | kscore24!@        |
| **Display Name**   | Super Admin       |
| **Status**         | active            |
| **Is Super Admin** | true              |
| **Role**           | SUPER_ADMIN       |
| **Permissions**    | 27개 (전체)       |

⚠️ **보안 경고:** 첫 로그인 후 반드시 비밀번호를 변경하세요!

---

## 권한 확인 방법

### Super Admin의 모든 권한 조회

```sql
SELECT
  p.category,
  p.code,
  p.name
FROM admin.admins a
JOIN admin.admin_roles ar ON a.id = ar.admin_id
JOIN admin.roles r ON ar.role_id = r.id
JOIN admin.role_permissions rp ON r.id = rp.role_id
JOIN admin.permissions p ON rp.permission_id = p.id
WHERE a.email = 'ymhan@hogak.co.kr'
ORDER BY p.category, p.code;
```

### 특정 역할의 권한 조회

```sql
SELECT
  p.category,
  COUNT(*) as permission_count,
  STRING_AGG(p.code, ', ' ORDER BY p.code) as permissions
FROM admin.roles r
JOIN admin.role_permissions rp ON r.id = rp.role_id
JOIN admin.permissions p ON rp.permission_id = p.id
WHERE r.code = 'ADMIN'
GROUP BY p.category;
```

### 권한 체크 함수

```sql
-- 관리자가 특정 권한을 가지고 있는지 확인
SELECT EXISTS (
  SELECT 1
  FROM admin.admins a
  JOIN admin.admin_roles ar ON a.id = ar.admin_id
  JOIN admin.roles r ON ar.role_id = r.id
  JOIN admin.role_permissions rp ON r.id = rp.role_id
  JOIN admin.permissions p ON rp.permission_id = p.id
  WHERE a.email = 'ymhan@hogak.co.kr'
    AND p.code = 'partner.approve'
) as has_permission;
```

---

## 마이그레이션 가이드

### 기존 시스템에서 전환 시

**1단계: 기존 데이터 백업**

```bash
docker exec sololite-postgres-master pg_dump -U postgres admin_service > admin_service_backup.sql
```

**2단계: 시드 데이터 실행**

```bash
cd /home/onyxsard/workspace/sololite/backend
pnpm seed:admin
```

**3단계: 기존 admin_users 데이터 마이그레이션 (필요시)**

```sql
-- admin_users에서 admins로 데이터 이전
INSERT INTO admin.admins (
  email, display_name, password_hash, status, is_super_admin
)
SELECT
  email,
  CONCAT(first_name, ' ', last_name) as display_name,
  password as password_hash,
  CASE WHEN is_active THEN 'active' ELSE 'inactive' END,
  CASE WHEN role = 'SUPER_ADMIN' THEN true ELSE false END
FROM admin.admin_users_backup;

-- 역할 할당
INSERT INTO admin.admin_roles (admin_id, role_id)
SELECT
  a.id,
  r.id
FROM admin.admins a
CROSS JOIN admin.roles r
WHERE a.is_super_admin = true AND r.code = 'SUPER_ADMIN';
```

**4단계: admin_users 테이블 제거**

```sql
DROP TABLE IF EXISTS admin.admin_users CASCADE;
```

---

## 새로운 관리자 추가 방법

### 1. 관리자 계정 생성

```sql
INSERT INTO admin.admins (
  email, display_name, password_hash, password_algo, status
) VALUES (
  'newadmin@example.com',
  'New Admin',
  '$2b$10$...', -- bcrypt hash
  'bcrypt',
  'pending' -- 승인 대기
);
```

### 2. 역할 할당

```sql
-- 새 관리자에게 ADMIN 역할 부여
INSERT INTO admin.admin_roles (admin_id, role_id)
SELECT
  a.id,
  r.id
FROM admin.admins a, admin.roles r
WHERE a.email = 'newadmin@example.com'
  AND r.code = 'ADMIN';
```

### 3. 승인 처리

```sql
UPDATE admin.admins
SET
  status = 'active',
  approved_by = (SELECT id FROM admin.admins WHERE email = 'ymhan@hogak.co.kr'),
  approved_at = NOW()
WHERE email = 'newadmin@example.com';
```

---

## API 변경 사항

### 이전 (admin_users)

```typescript
// ❌ Deprecated
const user = await adminUserRepository.findOne({
  where: { username: 'root' },
});

// 권한 확인
if (user.permissions.admin.includes('create')) {
  // ...
}
```

### 현재 (admins + RBAC)

```typescript
// ✅ 새로운 방식
const admin = await adminRepository.findOne({
  where: { email: 'ymhan@hogak.co.kr' },
  relations: [
    'adminRoles',
    'adminRoles.role',
    'adminRoles.role.rolePermissions',
    'adminRoles.role.rolePermissions.permission',
  ],
});

// 권한 확인
const hasPermission = admin.adminRoles.some((ar) =>
  ar.role.rolePermissions.some((rp) => rp.permission.code === 'partner.approve'),
);
```

---

## 시스템 설정

### 생성된 기본 설정 (23개)

#### System (3개)

- `system.name`: SoloLite API System
- `system.version`: 1.0.0
- `system.maintenance_mode`: false

#### Security (4개)

- `security.password_min_length`: 8
- `security.password_require_special_char`: true
- `security.session_timeout`: 3600
- `security.max_login_attempts`: 5

#### API (4개)

- `api.rate_limit_enabled`: true
- `api.rate_limit_per_hour`: 1000
- `api.default_page_size`: 10
- `api.max_page_size`: 100

#### Email (2개)

- `email.enabled`: false
- `email.from_address`: noreply@sololite.com

#### Partner (2개)

- `partner.auto_approve`: false
- `partner.default_quota`: {"api_calls_per_day": 10000, "bandwidth_per_month_gb": 100}

#### File (2개)

- `file.max_upload_size_mb`: 100
- `file.allowed_extensions`: ["jpg", "jpeg", "png", "pdf", "doc", "docx", "xls", "xlsx"]

#### Monitoring (2개)

- `monitoring.enabled`: true
- `monitoring.log_retention_days`: 90

---

## 테스트

### 로그인 테스트

```bash
curl -X POST http://localhost:3009/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ymhan@hogak.co.kr",
    "password": "kscore24!@"
  }'
```

### 권한 조회 테스트

```sql
-- Super Admin 권한 확인
SELECT COUNT(*) as total_permissions
FROM admin.admins a
JOIN admin.admin_roles ar ON a.id = ar.admin_id
JOIN admin.roles r ON ar.role_id = r.id
JOIN admin.role_permissions rp ON r.id = rp.role_id
WHERE a.email = 'ymhan@hogak.co.kr';
-- 결과: 27
```

---

## 롤백 방법

만약 문제가 발생하면:

```bash
# 1. 백업에서 복원
docker exec -i sololite-postgres-master psql -U postgres admin_service < admin_service_backup.sql

# 2. 시드 재실행
pnpm seed:admin
```

---

## 관련 문서

- **DB 스키마 명세서**: [DATABASE-SCHEMA-ADMIN.md](./DATABASE-SCHEMA-ADMIN.md)
- **초기 설정 가이드**: [INITIAL-SETUP.md](./INITIAL-SETUP.md)
- **파트너 API 가이드**: [PARTNER-API-GUIDE.md](./PARTNER-API-GUIDE.md)

---

## 주요 개선 사항

### 보안

- ✅ MFA 지원 준비 (mfa_secret, mfa_enabled)
- ✅ 계정 잠금 기능 (failed_login_attempts, locked_until)
- ✅ 비밀번호 만료 정책 (password_expires_at)
- ✅ 승인 프로세스 (status, approved_by, approved_at)

### 권한 관리

- ✅ 세밀한 권한 제어 (27개 개별 권한)
- ✅ 역할 기반 권한 할당
- ✅ 권한 상속 및 재사용
- ✅ 권한 변경 시 역할만 수정

### 확장성

- ✅ 새로운 역할 추가 용이
- ✅ 새로운 권한 정의 간편
- ✅ 역할-권한 매핑 유연함
- ✅ 엔터프라이즈급 보안 정책 지원

---

_마지막 업데이트: 2025-10-11_  
_상태: 완료_
