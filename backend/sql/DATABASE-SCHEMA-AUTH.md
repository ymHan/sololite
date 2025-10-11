# 📊 Auth Service 데이터베이스 스키마 명세서

## 개요

**데이터베이스:** `auth_service`  
**PostgreSQL 버전:** 16-alpine  
**스키마 개수:** 3개 (auth, security, audit)  
**테이블 개수:** 14개

---

## 📋 목차

- [스키마 구조](#스키마-구조)
- [Auth 스키마](#auth-스키마)
- [Security 스키마](#security-스키마)
- [Audit 스키마](#audit-스키마)
- [Enum 정의](#enum-정의)
- [뷰 정의](#뷰-정의)
- [관계도](#관계도)

---

## 스키마 구조

```text
auth_service
├── auth (사용자 및 권한 관리)
│   ├── users                - 사용자 계정
│   ├── user_roles           - 사용자-역할 매핑
│   ├── user_sessions        - 세션 관리
│   ├── roles                - 역할 정의
│   ├── permissions          - 권한 정의
│   ├── role_permissions     - 역할-권한 매핑
│   ├── cameras              - 카메라 장치
│   └── camera_credentials   - 카메라 인증 정보
│
├── security (보안)
│   ├── api_keys             - API 키 관리
│   ├── revoked_tokens       - 폐기된 JWT 토큰
│   ├── login_attempts       - 로그인 시도 기록
│   ├── ip_access_control    - IP 접근 제어
│   └── security_policies    - 보안 정책
│
└── audit (감사 로그)
    └── audit_logs           - 감사 로그 (파티션)
```

---

## Auth 스키마

### 1. users (사용자) - 메인 테이블 ⭐

**목적:** RBAC 기반 사용자 계정 관리

| 컬럼                    | 타입        | Null | 기본값            | 설명                        |
| ----------------------- | ----------- | ---- | ----------------- | --------------------------- |
| `id`                    | uuid        | NO   | gen_random_uuid() | 기본키                      |
| `partner_id`            | uuid        | YES  | -                 | 파트너 ID (파트너 사용자)   |
| `email`                 | citext      | NO   | -                 | 이메일 (대소문자 구분 없음) |
| `phone`                 | text        | YES  | -                 | 전화번호                    |
| `password_hash`         | text        | YES  | -                 | 해시된 비밀번호             |
| `password_algo`         | text        | YES  | 'bcrypt'          | 해시 알고리즘               |
| `display_name`          | text        | YES  | -                 | 표시 이름                   |
| `status`                | enum        | NO   | 'active'          | 사용자 상태                 |
| `is_system`             | boolean     | NO   | false             | 시스템 계정 여부            |
| `mfa_secret`            | text        | YES  | -                 | MFA Secret                  |
| `mfa_enabled`           | boolean     | NO   | false             | MFA 활성화                  |
| `failed_login_attempts` | integer     | NO   | 0                 | 실패한 로그인 시도          |
| `locked_until`          | timestamptz | YES  | -                 | 잠금 해제 시간              |
| `password_changed_at`   | timestamptz | YES  | -                 | 비밀번호 변경 시간          |
| `password_expires_at`   | timestamptz | YES  | -                 | 비밀번호 만료 시간          |
| `last_login_at`         | timestamptz | YES  | -                 | 마지막 로그인 시간          |
| `last_login_ip`         | inet        | YES  | -                 | 마지막 로그인 IP            |
| `created_at`            | timestamptz | NO   | now()             | 생성 시간                   |
| `updated_at`            | timestamptz | NO   | now()             | 수정 시간                   |
| `deleted_at`            | timestamptz | YES  | -                 | 삭제 시간 (Soft Delete)     |

**제약조건:**

- CHECK: email 형식 검증 (`^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$`)
- CHECK: failed_attempts ≤ 10
- CHECK: 파트너 사용자는 partner_id 필수
- CHECK: active 상태면 password_hash 필수

---

### 2. user_sessions (세션)

**목적:** JWT 세션 관리 및 추적

| 컬럼            | 타입        | Null | 기본값            | 설명                   |
| --------------- | ----------- | ---- | ----------------- | ---------------------- |
| `id`            | uuid        | NO   | gen_random_uuid() | 기본키                 |
| `user_id`       | uuid        | NO   | -                 | 사용자 ID (FK)         |
| `refresh_token` | text        | NO   | -                 | Refresh Token (UNIQUE) |
| `ip_address`    | inet        | YES  | -                 | 로그인 IP              |
| `user_agent`    | text        | YES  | -                 | User-Agent             |
| `expires_at`    | timestamptz | NO   | -                 | 만료 시간              |
| `created_at`    | timestamptz | NO   | now()             | 생성 시간              |
| `updated_at`    | timestamptz | NO   | now()             | 수정 시간              |
| `deleted_at`    | timestamptz | YES  | -                 | 삭제 시간              |

**외래키:**

- user_id → users(id) ON DELETE CASCADE

---

### 3. cameras (카메라)

**목적:** 파트너 소속 카메라 장치 관리

| 컬럼               | 타입        | Null | 기본값            | 설명               |
| ------------------ | ----------- | ---- | ----------------- | ------------------ |
| `id`               | uuid        | NO   | gen_random_uuid() | 기본키             |
| `partner_id`       | uuid        | NO   | -                 | 파트너 ID          |
| `camera_key`       | text        | NO   | -                 | 카메라 키 (UNIQUE) |
| `model`            | text        | YES  | -                 | 모델명             |
| `serial_number`    | text        | YES  | -                 | 시리얼 번호        |
| `firmware_version` | text        | YES  | -                 | 펌웨어 버전        |
| `status`           | enum        | NO   | 'active'          | 카메라 상태        |
| `last_seen_at`     | timestamptz | YES  | -                 | 마지막 확인 시간   |
| `note`             | text        | YES  | -                 | 메모               |
| `metadata`         | jsonb       | YES  | -                 | 메타데이터         |
| `created_at`       | timestamptz | NO   | now()             | 생성 시간          |
| `updated_at`       | timestamptz | NO   | now()             | 수정 시간          |
| `deleted_at`       | timestamptz | YES  | -                 | 삭제 시간          |

**제약조건:**

- CHECK: camera*key 형식 (`^[A-Za-z0-9*-]+$`)
- CHECK: status ∈ {active, inactive, revoked, maintenance}

---

### 4. roles & permissions (역할 및 권한)

**RBAC 구조:**

```text
users ←→ user_roles ←→ roles ←→ role_permissions ←→ permissions
```

**roles 테이블:**

- `code`: 역할 코드 (예: `partner_basic`, `partner_premium`)
- `name`: 역할 이름
- `is_system_role`: 시스템 기본 역할 여부

**permissions 테이블:**

- `code`: 권한 코드 (예: `camera.read`, `stream.start`)
- `category`: 권한 카테고리
- `is_system_permission`: 시스템 기본 권한 여부

---

## Security 스키마

### 1. api_keys (API 키)

**목적:** API Key 기반 인증

| 컬럼                  | 타입        | Null | 기본값            | 설명             |
| --------------------- | ----------- | ---- | ----------------- | ---------------- |
| `id`                  | uuid        | NO   | gen_random_uuid() | 기본키           |
| `owner_id`            | uuid        | YES  | -                 | 소유자 ID        |
| `owner_type`          | enum        | NO   | 'user'            | 소유자 타입      |
| `key_id`              | text        | NO   | -                 | Key ID (UNIQUE)  |
| `key_secret_hash`     | text        | NO   | -                 | Secret 해시      |
| `name`                | text        | YES  | -                 | API 키 이름      |
| `scopes`              | text[]      | NO   | '{}'              | 권한 범위        |
| `is_active`           | boolean     | NO   | true              | 활성화 상태      |
| `expires_at`          | timestamptz | YES  | -                 | 만료 시간        |
| `usage_count`         | bigint      | NO   | 0                 | 사용 횟수        |
| `rate_limit_per_hour` | integer     | YES  | -                 | 시간당 요청 제한 |
| `last_used_at`        | timestamptz | YES  | -                 | 마지막 사용 시간 |
| `last_used_ip`        | inet        | YES  | -                 | 마지막 사용 IP   |
| `created_at`          | timestamp   | NO   | now()             | 생성 시간        |
| `updated_at`          | timestamp   | NO   | now()             | 수정 시간        |
| `deleted_at`          | timestamp   | YES  | -                 | 삭제 시간        |

---

### 2. revoked_tokens (폐기된 토큰)

**목적:** 로그아웃/탈취된 JWT 토큰 블랙리스트

| 컬럼            | 타입        | Null | 기본값            | 설명            |
| --------------- | ----------- | ---- | ----------------- | --------------- |
| `id`            | uuid        | NO   | gen_random_uuid() | 기본키          |
| `token_jti`     | text        | NO   | -                 | JWT ID (UNIQUE) |
| `user_id`       | uuid        | YES  | -                 | 사용자 ID       |
| `revoke_reason` | enum        | NO   | -                 | 폐기 사유       |
| `expires_at`    | timestamptz | NO   | -                 | 토큰 만료 시간  |
| `created_at`    | timestamptz | NO   | now()             | 폐기 시간       |

**자동 정리:**

```sql
-- 만료된 토큰 자동 정리 함수
DELETE FROM security.revoked_tokens
WHERE expires_at < NOW() AND deleted_at IS NULL;
```

---

### 3. login_attempts (로그인 시도)

**목적:** Brute Force 공격 방어

| 컬럼             | 타입        | Null | 기본값            | 설명          |
| ---------------- | ----------- | ---- | ----------------- | ------------- |
| `id`             | uuid        | NO   | gen_random_uuid() | 기본키        |
| `email`          | citext      | NO   | -                 | 시도한 이메일 |
| `ip_address`     | inet        | NO   | -                 | 접속 IP       |
| `success`        | boolean     | NO   | false             | 성공 여부     |
| `failure_reason` | text        | YES  | -                 | 실패 사유     |
| `user_agent`     | text        | YES  | -                 | User-Agent    |
| `created_at`     | timestamptz | NO   | now()             | 시도 시간     |

**인덱스:**

- `(email, created_at)` - 이메일별 로그인 시도 추적
- `(ip_address, created_at)` - IP별 시도 패턴 분석

---

## Audit 스키마

### audit_logs (감사 로그) - 파티션 테이블 ⭐

**목적:** 모든 중요 액션 감사 추적

| 컬럼            | 타입        | Null | 기본값  | 설명            |
| --------------- | ----------- | ---- | ------- | --------------- |
| `id`            | bigint      | NO   | nextval | 기본키 (순번)   |
| `actor_type`    | enum        | NO   | -       | 수행자 타입     |
| `actor_id`      | text        | YES  | -       | 수행자 ID       |
| `action`        | enum        | NO   | -       | 액션 타입       |
| `target_type`   | text        | YES  | -       | 대상 타입       |
| `target_id`     | text        | YES  | -       | 대상 ID         |
| `resource_type` | text        | YES  | -       | 리소스 타입     |
| `resource_id`   | text        | YES  | -       | 리소스 ID       |
| `ip_address`    | inet        | YES  | -       | IP 주소         |
| `user_agent`    | text        | YES  | -       | User-Agent      |
| `success`       | boolean     | NO   | true    | 성공 여부       |
| `error_message` | text        | YES  | -       | 에러 메시지     |
| `meta`          | jsonb       | YES  | -       | 추가 메타데이터 |
| `created_at`    | timestamptz | NO   | now()   | 생성 시간       |

**파티셔닝:**

- RANGE 파티셔닝 (created_at 기준)
- 월별 또는 분기별 파티션 생성 권장

---

## Enum 정의

### user_status

| 값          | 설명                 |
| ----------- | -------------------- |
| `active`    | 활성                 |
| `inactive`  | 비활성               |
| `locked`    | 잠김 (로그인 실패)   |
| `suspended` | 정지 (관리자가 차단) |
| `pending`   | 승인 대기            |

### device_status (카메라 상태)

| 값            | 설명        |
| ------------- | ----------- |
| `active`      | 활성        |
| `inactive`    | 비활성      |
| `revoked`     | 폐기됨      |
| `maintenance` | 유지보수 중 |

### credential_status (인증 정보 상태)

| 값         | 설명        |
| ---------- | ----------- |
| `active`   | 활성        |
| `rotating` | 로테이션 중 |
| `revoked`  | 폐기됨      |
| `expired`  | 만료됨      |

### action_type (액션 타입)

| 값       | 설명           |
| -------- | -------------- |
| `login`  | 로그인         |
| `logout` | 로그아웃       |
| `create` | 생성           |
| `update` | 수정           |
| `delete` | 삭제           |
| `grant`  | 권한 부여      |
| `revoke` | 권한 회수      |
| `rotate` | 인증 정보 갱신 |

---

## 뷰 정의

### 1. user_permissions (사용자 권한 뷰)

**목적:** 사용자의 모든 권한을 한 번에 조회

```sql
SELECT DISTINCT
  u.id, u.email, u.display_name,
  r.code as role_code, r.name as role_name,
  p.code as permission_code, p.name as permission_name
FROM auth.users u
LEFT JOIN auth.user_roles ur ON u.id = ur.user_id
LEFT JOIN auth.roles r ON ur.role_id = r.id
LEFT JOIN auth.role_permissions rp ON r.id = rp.role_id
LEFT JOIN auth.permissions p ON rp.permission_id = p.id
WHERE u.status = 'active'
  AND (ur.expires_at IS NULL OR ur.expires_at > NOW());
```

---

### 2. active_cameras (활성 카메라 뷰)

**목적:** 활성화된 카메라와 유효한 인증 정보 조회

```sql
SELECT c.*, cc.username, cc.credential_status
FROM auth.cameras c
LEFT JOIN auth.camera_credentials cc
  ON c.id = cc.camera_id
  AND cc.status = 'active'
  AND (cc.active_until IS NULL OR cc.active_until > NOW())
WHERE c.status = 'active'
  AND c.deleted_at IS NULL;
```

---

## 관계도

```text
┌──────────────────┐
│  users           │
│  ──────────────  │
│  • id (PK)       │
│  • partner_id    │
│  • email (UNIQUE)│
└────────┬─────────┘
         │
         │ 1:N
         ├─────────────────┬──────────────┐
         ▼                 ▼              ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ user_sessions│  │ user_roles   │  │ login_attempts│
│  ──────────  │  │  ──────────  │  │  ────────────│
│  • user_id   │  │  • user_id   │  │  • email     │
│  • token     │  │  • role_id   │  │  • success   │
└──────────────┘  └──────┬───────┘  └──────────────┘
                         │
                         │ N:N
                         ▼
                  ┌──────────────┐
                  │ roles        │
                  │  ──────────  │
                  │  • code      │
                  └──────┬───────┘
                         │
                         │ N:N
                         ▼
                  ┌──────────────────┐
                  │ role_permissions │
                  │  ──────────────  │
                  │  • permission_id │
                  └──────┬───────────┘
                         │
                         ▼
                  ┌──────────────┐
                  │ permissions  │
                  │  ──────────  │
                  │  • code      │
                  └──────────────┘
```

---

## 사용 예시

### 1. 사용자 생성

```sql
INSERT INTO auth.users (
  email, password_hash, display_name, partner_id
) VALUES (
  'user@partner.com', '$2b$10$...', 'John Doe', 'partner-uuid'
);
```

### 2. 역할 부여

```sql
-- 1. 역할 생성
INSERT INTO auth.roles (code, name)
VALUES ('partner_basic', 'Partner Basic');

-- 2. 권한 생성
INSERT INTO auth.permissions (code, name, category)
VALUES ('camera.read', 'Read Camera', 'camera');

-- 3. 역할에 권한 부여
INSERT INTO auth.role_permissions (role_id, permission_id)
VALUES ('role-uuid', 'permission-uuid');

-- 4. 사용자에게 역할 부여
INSERT INTO auth.user_roles (user_id, role_id)
VALUES ('user-uuid', 'role-uuid');
```

### 3. 세션 생성 (로그인)

```sql
INSERT INTO auth.user_sessions (
  user_id, refresh_token, ip_address, user_agent, expires_at
) VALUES (
  'user-uuid', 'refresh-token-xyz', '192.168.1.100',
  'Mozilla/5.0...', NOW() + INTERVAL '7 days'
);
```

### 4. 로그인 시도 기록

```sql
INSERT INTO security.login_attempts (
  email, ip_address, success, user_agent
) VALUES (
  'user@example.com', '192.168.1.100', false, 'curl/7.68.0'
);
```

---

## 보안 고려사항

### 1. 비밀번호 정책

```sql
-- 비밀번호 90일 만료
UPDATE auth.users
SET password_expires_at = password_changed_at + INTERVAL '90 days'
WHERE password_changed_at IS NOT NULL;
```

### 2. 로그인 실패 잠금

```sql
-- 5회 실패 시 30분 잠금
UPDATE auth.users
SET failed_login_attempts = failed_login_attempts + 1,
    locked_until = CASE
      WHEN failed_login_attempts + 1 >= 5
      THEN NOW() + INTERVAL '30 minutes'
      ELSE locked_until
    END
WHERE email = 'user@example.com';
```

### 3. 세션 정리

```sql
-- 만료된 세션 자동 삭제
DELETE FROM auth.user_sessions
WHERE expires_at < NOW() AND deleted_at IS NULL;
```

---

## 성능 최적화

### 1. 파티셔닝 (감사 로그)

```sql
CREATE TABLE audit.audit_logs_2025_10
  PARTITION OF audit.audit_logs
  FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
```

### 2. 통계 쿼리

```sql
-- 일별 로그인 성공률
SELECT DATE(created_at) as date,
       COUNT(*) as total_attempts,
       SUM(CASE WHEN success THEN 1 ELSE 0 END) as successful,
       ROUND(SUM(CASE WHEN success THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) as success_rate
FROM security.login_attempts
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- 사용자별 권한 통계
SELECT u.email, COUNT(DISTINCT p.id) as permission_count
FROM auth.users u
JOIN auth.user_roles ur ON u.id = ur.user_id
JOIN auth.role_permissions rp ON ur.role_id = rp.role_id
JOIN auth.permissions p ON rp.permission_id = p.id
WHERE u.status = 'active'
GROUP BY u.email
ORDER BY permission_count DESC;
```

---

**Last Updated:** 2025-10-11  
**Version:** 1.0.0  
**Database Version:** PostgreSQL 16.10
