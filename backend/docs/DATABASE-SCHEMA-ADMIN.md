# 📊 Admin Service 데이터베이스 스키마 명세서

## 개요

**데이터베이스:** `admin_service`  
**PostgreSQL 버전:** 16-alpine  
**스키마 개수:** 4개 (admin, system, audit, security)  
**테이블 개수:** 12개

---

## 📋 목차

- [스키마 구조](#스키마-구조)
- [Admin 스키마](#admin-스키마)
- [System 스키마](#system-스키마)
- [Audit 스키마](#audit-스키마)
- [Security 스키마](#security-스키마)
- [관계도](#관계도)
- [인덱스 전략](#인덱스-전략)

---

## 스키마 구조

```text
admin_service
├── admin (관리자 및 역할 관리)
│   ├── admins            - 관리자 계정 (RBAC 메인)
│   ├── admin_roles       - 관리자-역할 매핑
│   ├── admin_sessions    - 세션 관리
│   ├── roles             - 역할 정의
│   ├── permissions       - 권한 정의
│   └── role_permissions  - 역할-권한 매핑
│
├── system (시스템 설정)
│   └── system_configs    - 시스템 설정 (Key-Value)
│
├── audit (감사 로그)
│   └── admin_audit_logs  - 관리자 활동 로그
│
└── security (보안)
    ├── admin_api_keys        - API 키 관리
    ├── admin_login_attempts  - 로그인 시도 기록
    ├── ip_access_control     - IP 접근 제어
    └── security_policies     - 보안 정책
```

---

## Admin 스키마

### 1. admins (관리자 계정) - 메인 테이블 ⭐

**목적:** RBAC 기반 관리자 계정 관리 (보안 강화)

| 컬럼                    | 타입         | Null | 기본값             | 설명                        |
| ----------------------- | ------------ | ---- | ------------------ | --------------------------- |
| `id`                    | uuid         | NO   | uuid_generate_v4() | 기본키                      |
| `email`                 | citext       | NO   | -                  | 이메일 (대소문자 구분 없음) |
| `display_name`          | varchar(100) | NO   | -                  | 표시 이름                   |
| `status`                | varchar(20)  | YES  | 'pending'          | 상태                        |
| `password_hash`         | text         | NO   | -                  | 해시된 비밀번호             |
| `password_algo`         | varchar(32)  | YES  | 'bcrypt'           | 해시 알고리즘               |
| `password_updated_at`   | timestamptz  | YES  | now()              | 비밀번호 변경 시간          |
| `password_expires_at`   | timestamptz  | YES  | -                  | 비밀번호 만료 시간          |
| `last_login_at`         | timestamptz  | YES  | -                  | 마지막 로그인               |
| `last_login_ip`         | inet         | YES  | -                  | 마지막 로그인 IP            |
| `mfa_secret`            | text         | YES  | -                  | MFA Secret                  |
| `mfa_enabled`           | boolean      | YES  | false              | MFA 활성화                  |
| `failed_login_attempts` | integer      | YES  | 0                  | 실패한 로그인 시도          |
| `locked_until`          | timestamptz  | YES  | -                  | 잠금 해제 시간              |
| `is_super_admin`        | boolean      | YES  | false              | Super Admin 여부            |
| `created_by`            | uuid         | YES  | -                  | 생성자 ID                   |
| `approved_by`           | uuid         | YES  | -                  | 승인자 ID                   |
| `approved_at`           | timestamptz  | YES  | -                  | 승인 시간                   |
| `created_at`            | timestamptz  | YES  | now()              | 생성 시간                   |
| `updated_at`            | timestamptz  | YES  | now()              | 수정 시간                   |
| `deleted_at`            | timestamptz  | YES  | -                  | 삭제 시간                   |

**인덱스:**

- PK: `admins_pkey` (id)
- UNIQUE: email
- INDEX: email, last_login, status

**제약조건:**

- status CHECK: pending, active, inactive, locked, suspended

**외래키:**

- created_by → admins(id)
- approved_by → admins(id)

**Trigger:**

- `trg_admins_updated`: updated_at 자동 갱신

**특징:**

- ✅ MFA 지원
- ✅ 계정 잠금 기능
- ✅ 비밀번호 만료 정책
- ✅ 승인 프로세스
- ✅ RBAC 모델 (roles + permissions)

---

### 2. roles (역할 정의)

**목적:** 시스템 역할 정의

| 컬럼             | 타입         | Null | 기본값             | 설명               |
| ---------------- | ------------ | ---- | ------------------ | ------------------ |
| `id`             | uuid         | NO   | uuid_generate_v4() | 기본키             |
| `code`           | varchar(64)  | NO   | -                  | 역할 코드 (UNIQUE) |
| `name`           | varchar(100) | NO   | -                  | 역할 이름          |
| `description`    | text         | YES  | -                  | 설명               |
| `is_system_role` | boolean      | YES  | false              | 시스템 역할 여부   |
| `priority`       | integer      | YES  | 0                  | 우선순위           |
| `created_by`     | uuid         | YES  | -                  | 생성자 ID          |
| `created_at`     | timestamptz  | YES  | now()              | 생성 시간          |
| `updated_at`     | timestamptz  | YES  | now()              | 수정 시간          |
| `deleted_at`     | timestamptz  | YES  | -                  | 삭제 시간          |

**인덱스:**

- PK: `roles_pkey` (id)
- UNIQUE: code
- INDEX: code, priority

---

### 3. permissions (권한 정의)

**목적:** 세부 권한 정의

| 컬럼                   | 타입         | Null | 기본값             | 설명               |
| ---------------------- | ------------ | ---- | ------------------ | ------------------ |
| `id`                   | uuid         | NO   | uuid_generate_v4() | 기본키             |
| `code`                 | varchar(128) | NO   | -                  | 권한 코드 (UNIQUE) |
| `name`                 | varchar(100) | NO   | -                  | 권한 이름          |
| `description`          | text         | YES  | -                  | 설명               |
| `category`             | varchar(64)  | YES  | -                  | 카테고리           |
| `is_system_permission` | boolean      | YES  | false              | 시스템 권한 여부   |
| `created_by`           | uuid         | YES  | -                  | 생성자 ID          |
| `created_at`           | timestamptz  | YES  | now()              | 생성 시간          |
| `updated_at`           | timestamptz  | YES  | now()              | 수정 시간          |
| `deleted_at`           | timestamptz  | YES  | -                  | 삭제 시간          |

**인덱스:**

- PK: `permissions_pkey` (id)
- UNIQUE: code
- INDEX: category, code

---

### 4. admin_roles (관리자-역할 매핑)

**목적:** 관리자에게 역할 할당

| 컬럼          | 타입        | Null | 기본값             | 설명      |
| ------------- | ----------- | ---- | ------------------ | --------- |
| `id`          | uuid        | NO   | uuid_generate_v4() | 기본키    |
| `admin_id`    | uuid        | NO   | -                  | 관리자 ID |
| `role_id`     | uuid        | NO   | -                  | 역할 ID   |
| `assigned_by` | uuid        | YES  | -                  | 할당자 ID |
| `created_at`  | timestamptz | YES  | now()              | 생성 시간 |

**인덱스:**

- PK: `admin_roles_pkey` (id)
- UNIQUE: (admin_id, role_id) 조합

**외래키:**

- admin_id → admins(id) ON DELETE CASCADE
- role_id → roles(id) ON DELETE CASCADE

---

### 5. admin_sessions (세션 관리)

**목적:** 관리자 로그인 세션 추적

| 컬럼                 | 타입         | Null | 기본값             | 설명               |
| -------------------- | ------------ | ---- | ------------------ | ------------------ |
| `id`                 | uuid         | NO   | uuid_generate_v4() | 기본키             |
| `admin_id`           | uuid         | NO   | -                  | 관리자 ID          |
| `session_token_hash` | text         | NO   | -                  | 세션 토큰 해시     |
| `refresh_token_hash` | text         | YES  | -                  | 리프레시 토큰 해시 |
| `last_seen_at`       | timestamptz  | YES  | now()              | 마지막 활동 시간   |
| `expires_at`         | timestamptz  | NO   | -                  | 만료 시간          |
| `user_agent`         | text         | YES  | -                  | User Agent         |
| `user_agent_hash`    | text         | YES  | -                  | User Agent 해시    |
| `ip_address`         | inet         | YES  | -                  | IP 주소            |
| `country_code`       | varchar(2)   | YES  | -                  | 국가 코드          |
| `city`               | varchar(100) | YES  | -                  | 도시               |
| `is_mobile`          | boolean      | YES  | false              | 모바일 여부        |
| `device_fingerprint` | text         | YES  | -                  | 디바이스 지문      |
| `created_at`         | timestamptz  | YES  | now()              | 생성 시간          |
| `updated_at`         | timestamptz  | YES  | now()              | 수정 시간          |
| `deleted_at`         | timestamptz  | YES  | -                  | 삭제 시간          |

**인덱스:**

- PK: `admin_sessions_pkey` (id)
- INDEX: admin_id, expires_at, ip_address

**외래키:**

- admin_id → admins(id) ON DELETE CASCADE

---

## System 스키마

### 6. system_configs (시스템 설정)

**목적:** 전역 시스템 설정 관리 (Key-Value)

| 컬럼           | 타입         | Null | 기본값            | 설명                                    |
| -------------- | ------------ | ---- | ----------------- | --------------------------------------- |
| `id`           | uuid         | NO   | gen_random_uuid() | 기본키                                  |
| `config_key`   | varchar(100) | NO   | -                 | 설정 키 (UNIQUE)                        |
| `category`     | varchar(50)  | NO   | -                 | 카테고리                                |
| `config_value` | text         | NO   | -                 | 설정 값                                 |
| `description`  | text         | YES  | -                 | 설명                                    |
| `value_type`   | varchar(50)  | YES  | 'string'          | 값 타입 (string, number, boolean, json) |
| `is_encrypted` | boolean      | YES  | false             | 암호화 여부                             |
| `is_active`    | boolean      | YES  | true              | 활성 상태                               |
| `version`      | integer      | YES  | 1                 | 버전                                    |
| `updated_by`   | uuid         | YES  | -                 | 수정자 ID                               |
| `created_at`   | timestamptz  | YES  | now()             | 생성 시간                               |
| `updated_at`   | timestamptz  | YES  | now()             | 수정 시간                               |
| `deleted_at`   | timestamptz  | YES  | -                 | 삭제 시간                               |

**인덱스:**

- PK: `system_configs_pkey` (id)
- UNIQUE: config_key
- INDEX: category, config_key

**카테고리:**

- `system`: 시스템 설정
- `security`: 보안 정책
- `api`: API 설정
- `email`: 이메일 설정
- `partner`: 파트너 정책
- `file`: 파일 업로드 설정
- `monitoring`: 모니터링 설정

---

## Audit 스키마

### 7. admin_audit_logs (관리자 감사 로그)

**목적:** 모든 관리자 활동 추적 및 감사

| 컬럼            | 타입         | Null | 기본값             | 설명        |
| --------------- | ------------ | ---- | ------------------ | ----------- |
| `id`            | uuid         | NO   | uuid_generate_v4() | 기본키      |
| `user_id`       | uuid         | NO   | -                  | 사용자 ID   |
| `username`      | varchar(100) | NO   | -                  | 사용자명    |
| `action`        | varchar(100) | NO   | -                  | 수행 작업   |
| `resource_type` | varchar(100) | NO   | -                  | 리소스 타입 |
| `resource_id`   | uuid         | YES  | -                  | 리소스 ID   |
| `old_values`    | text         | YES  | -                  | 변경 전 값  |
| `new_values`    | text         | YES  | -                  | 변경 후 값  |
| `ip_address`    | varchar(45)  | NO   | -                  | IP 주소     |
| `user_agent`    | text         | YES  | -                  | User Agent  |
| `description`   | varchar(500) | YES  | -                  | 설명        |
| `is_success`    | boolean      | YES  | false              | 성공 여부   |
| `error_message` | text         | YES  | -                  | 에러 메시지 |
| `created_at`    | timestamptz  | YES  | now()              | 생성 시간   |
| `updated_at`    | timestamptz  | YES  | now()              | 수정 시간   |
| `deleted_at`    | timestamptz  | YES  | -                  | 삭제 시간   |

**인덱스:**

- PK: `admin_audit_logs_pkey` (id)
- INDEX: user_id, action, (resource_type, resource_id), ip_address

**주요 Action 예시:**

- CREATE_ADMIN_USER
- UPDATE_ADMIN_USER
- DELETE_ADMIN_USER
- UPDATE_SYSTEM_CONFIG
- APPROVE_PARTNER
- LOGIN_SUCCESS
- LOGIN_FAILED

---

## Security 스키마

### 8. admin_api_keys (관리자 API 키)

**목적:** 관리자용 API 키 관리

| 컬럼             | 타입         | Null | 기본값             | 설명                     |
| ---------------- | ------------ | ---- | ------------------ | ------------------------ |
| `id`             | uuid         | NO   | uuid_generate_v4() | 기본키                   |
| `admin_id`       | uuid         | NO   | -                  | 관리자 ID                |
| `name`           | varchar(100) | NO   | -                  | API 키 이름              |
| `api_key_hash`   | text         | NO   | -                  | API 키 해시              |
| `api_key_prefix` | varchar(10)  | NO   | -                  | API 키 프리픽스 (표시용) |
| `scopes`         | text[]       | YES  | {}                 | 권한 범위 배열           |
| `expires_at`     | timestamptz  | YES  | -                  | 만료 시간                |
| `last_used_at`   | timestamptz  | YES  | -                  | 마지막 사용 시간         |
| `last_used_ip`   | inet         | YES  | -                  | 마지막 사용 IP           |
| `usage_count`    | bigint       | YES  | 0                  | 사용 횟수                |
| `is_active`      | boolean      | YES  | true               | 활성 상태                |
| `created_at`     | timestamptz  | YES  | now()              | 생성 시간                |
| `updated_at`     | timestamptz  | YES  | now()              | 수정 시간                |
| `deleted_at`     | timestamptz  | YES  | -                  | 삭제 시간                |

**인덱스:**

- PK: `admin_api_keys_pkey` (id)
- INDEX: admin_id, is_active

**외래키:**

- admin_id → admins(id) ON DELETE CASCADE

---

### 9. admin_login_attempts (로그인 시도 기록)

**목적:** 로그인 시도 추적 및 보안 분석

| 컬럼              | 타입         | Null | 기본값             | 설명                |
| ----------------- | ------------ | ---- | ------------------ | ------------------- |
| `id`              | uuid         | NO   | uuid_generate_v4() | 기본키              |
| `admin_id`        | uuid         | YES  | -                  | 관리자 ID (성공 시) |
| `email`           | citext       | YES  | -                  | 이메일              |
| `success`         | boolean      | NO   | -                  | 성공 여부           |
| `result`          | varchar(50)  | NO   | -                  | 결과 코드           |
| `ip_address`      | inet         | YES  | -                  | IP 주소             |
| `user_agent`      | text         | YES  | -                  | User Agent          |
| `user_agent_hash` | text         | YES  | -                  | User Agent 해시     |
| `country_code`    | varchar(2)   | YES  | -                  | 국가 코드           |
| `city`            | varchar(100) | YES  | -                  | 도시                |
| `mfa_attempted`   | boolean      | YES  | false              | MFA 시도 여부       |
| `mfa_success`     | boolean      | YES  | false              | MFA 성공 여부       |
| `error_code`      | varchar(64)  | YES  | -                  | 에러 코드           |
| `error_message`   | text         | YES  | -                  | 에러 메시지         |
| `sessionid`       | uuid         | YES  | -                  | 세션 ID             |
| `risk_score`      | integer      | YES  | 0                  | 위험 점수 (0-100)   |
| `isblocked`       | boolean      | YES  | false              | 차단 여부           |
| `created_at`      | timestamptz  | YES  | now()              | 생성 시간           |
| `updated_at`      | timestamptz  | YES  | now()              | 수정 시간           |
| `deleted_at`      | timestamptz  | YES  | -                  | 삭제 시간           |

**인덱스:**

- PK: `admin_login_attempts_pkey` (id)
- INDEX: admin_id, email, ip_address, result

**제약조건:**

- result CHECK: success, invalid_credentials, account_locked, account_suspended, mfa_required, mfa_invalid, rate_limited, ip_blocked, session_expired

**외래키:**

- admin_id → admins(id)

---

### 10. ip_access_control (IP 접근 제어)

**목적:** IP 기반 화이트리스트/블랙리스트 관리

| 컬럼         | 타입        | Null | 기본값             | 설명                            |
| ------------ | ----------- | ---- | ------------------ | ------------------------------- |
| `id`         | uuid        | NO   | uuid_generate_v4() | 기본키                          |
| `ip_address` | inet        | NO   | -                  | 단일 IP 주소                    |
| `ip_range`   | cidr        | YES  | -                  | IP 범위 (CIDR)                  |
| `accesstype` | varchar(20) | NO   | -                  | 접근 타입 (whitelist/blacklist) |
| `reason`     | text        | YES  | -                  | 이유                            |
| `expires_at` | timestamptz | YES  | -                  | 만료 시간                       |
| `is_active`  | boolean     | YES  | true               | 활성 상태                       |
| `created_by` | uuid        | YES  | -                  | 생성자 ID                       |
| `created_at` | timestamptz | YES  | now()              | 생성 시간                       |
| `updated_at` | timestamptz | YES  | now()              | 수정 시간                       |
| `deleted_at` | timestamptz | YES  | -                  | 삭제 시간                       |

**인덱스:**

- PK: `ip_access_control_pkey` (id)
- INDEX: ip_address, accesstype

**제약조건:**

- accesstype CHECK: whitelist, blacklist

---

### 11. security_policies (보안 정책)

**목적:** 시스템 보안 정책 정의

| 컬럼          | 타입         | Null | 기본값             | 설명               |
| ------------- | ------------ | ---- | ------------------ | ------------------ |
| `id`          | uuid         | NO   | uuid_generate_v4() | 기본키             |
| `name`        | varchar(100) | NO   | -                  | 정책 이름 (UNIQUE) |
| `description` | text         | YES  | -                  | 설명               |
| `policytype`  | varchar(64)  | NO   | -                  | 정책 타입          |
| `config`      | jsonb        | YES  | {}                 | 정책 설정 (JSON)   |
| `is_active`   | boolean      | YES  | true               | 활성 상태          |
| `created_by`  | uuid         | YES  | -                  | 생성자 ID          |
| `created_at`  | timestamptz  | YES  | now()              | 생성 시간          |
| `updated_at`  | timestamptz  | YES  | now()              | 수정 시간          |
| `deleted_at`  | timestamptz  | YES  | -                  | 삭제 시간          |

**인덱스:**

- PK: `security_policies_pkey` (id)
- UNIQUE: name

**정책 타입 예시:**

- password_policy
- session_policy
- mfa_policy
- rate_limit_policy

---

## 관계도

```text
┌─────────────────────────────────────────────────────────────┐
│                      Admin Service ERD                      │
└─────────────────────────────────────────────────────────────┘

admin.admins (RBAC 메인)
    ├─ 1:N → admin.admin_roles
    ├─ 1:N → admin.admin_sessions
    ├─ 1:N → security.admin_api_keys
    ├─ 1:N → security.admin_login_attempts
    └─ Self Reference (created_by, approved_by)

admin.roles
    ├─ 1:N → admin.admin_roles
    └─ 1:N → admin.role_permissions

admin.permissions
    └─ 1:N → admin.role_permissions

admin.role_permissions (Many-to-Many)
    ├─ N:1 → admin.roles
    └─ N:1 → admin.permissions
```

---

## 인덱스 전략

### 성능 최적화를 위한 인덱스

#### 자주 조회되는 컬럼

- `email` (UNIQUE, INDEX) - 로그인
- `username` (UNIQUE, INDEX) - 로그인
- `role` (INDEX) - 권한 검사
- `is_active` (INDEX) - 활성 사용자 필터

#### 조인에 사용되는 외래키

- `admin_id` (모든 관계 테이블)
- `role_id`, `permission_id` (권한 시스템)

#### 범위 검색용

- `created_at`, `updated_at` - 시간 범위 검색
- `expires_at` - 만료 세션 정리
- `last_login_at` - 비활성 사용자 추적

---

## 시드 데이터 매핑

### admins 테이블 (Super Admin 계정)

**사용 목적:** 초기 Super Admin 계정 생성 (RBAC 모델)

**시드 → DB 매핑:**

| Seed 필드      | DB 컬럼        | 예시 값             |
| -------------- | -------------- | ------------------- |
| email          | email          | `ymhan@hogak.co.kr` |
| display_name   | display_name   | `Super Admin`       |
| password_hash  | password_hash  | `$2b$10$...`        |
| password_algo  | password_algo  | `bcrypt`            |
| status         | status         | `active`            |
| is_super_admin | is_super_admin | `true`              |

### roles 테이블 (역할 정의)

| code        | name                | priority | 설명             |
| ----------- | ------------------- | -------- | ---------------- |
| SUPER_ADMIN | Super Administrator | 100      | 시스템 모든 권한 |
| ADMIN       | Administrator       | 80       | 관리자 권한      |
| MODERATOR   | Moderator           | 50       | 중간 관리자 권한 |
| VIEWER      | Viewer              | 10       | 읽기 전용 권한   |

### permissions 테이블 (권한 정의)

27개 권한 생성:

- **admin**: create, read, update, delete
- **users**: create, read, update, delete
- **config**: create, read, update, delete
- **partner**: create, read, update, delete, approve
- **camera**: create, read, update, delete, control
- **system**: read, update, restart, backup
- **audit**: read

### system_configs 테이블 (시스템 설정)

**시드 → DB 매핑:**

| Seed 필드   | Entity 필드 | DB 컬럼      | 예시 값               |
| ----------- | ----------- | ------------ | --------------------- |
| configKey   | configKey   | config_key   | `system.name`         |
| configValue | configValue | config_value | `SoloLite API System` |
| valueType   | valueType   | value_type   | `string`              |
| category    | category    | category     | `system`              |
| description | description | description  | `시스템 이름`         |

---

## 사용 예시

### 1. Super Admin 계정 확인

```sql
SELECT email, display_name, is_super_admin, status
FROM admin.admins
WHERE is_super_admin = true;
```

### 2. 관리자 및 역할 조회

```sql
SELECT
  a.email,
  a.display_name,
  r.code as role_code,
  r.name as role_name
FROM admin.admins a
LEFT JOIN admin.admin_roles ar ON a.id = ar.admin_id
LEFT JOIN admin.roles r ON ar.role_id = r.id
WHERE a.deleted_at IS NULL
ORDER BY a.created_at DESC;
```

### 3. 시스템 설정 조회

```sql
SELECT config_key, config_value, value_type, category
FROM system.system_configs
WHERE category = 'security' AND is_active = true
ORDER BY config_key;
```

### 4. 최근 로그인 시도 (실패)

```sql
SELECT email, result, ip_address, created_at
FROM security.admin_login_attempts
WHERE success = false
ORDER BY created_at DESC
LIMIT 10;
```

### 5. 감사 로그 조회

```sql
SELECT username, action, resource_type, is_success, created_at
FROM audit.admin_audit_logs
WHERE user_id = 'some-uuid'
ORDER BY created_at DESC
LIMIT 50;
```

---

## 데이터베이스 설정

### 연결 정보

```bash
# 환경 변수
DB_ADMIN_NAME=admin_service
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres123
```

### Docker 명령어

```bash
# 접속
docker exec -it sololite-postgres-master psql -U postgres -d admin_service

# 백업
docker exec sololite-postgres-master pg_dump -U postgres admin_service > backup.sql

# 복원
docker exec -i sololite-postgres-master psql -U postgres admin_service < backup.sql
```

---

## 마이그레이션 & 시드

### 초기 설정 순서

```bash
# 1. 데이터베이스 생성
docker exec sololite-postgres-master psql -U postgres -c "CREATE DATABASE admin_service;"

# 2. 마이그레이션 실행
pnpm migration:admin:run

# 3. 시드 데이터 실행
pnpm seed:admin
```

### 확인

```bash
# 테이블 확인
docker exec sololite-postgres-master psql -U postgres -d admin_service -c "\dt admin.*"

# 데이터 확인
docker exec sololite-postgres-master psql -U postgres -d admin_service -c "SELECT username, email, role FROM admin.admin_users;"
```

---

## 주의사항

### ⚠️ RBAC 모델 사용

**현재 구조:**

- **`admin.admins`**: 관리자 계정 (메인)
- **`admin.roles`**: 역할 정의 (SUPER_ADMIN, ADMIN, MODERATOR, VIEWER)
- **`admin.permissions`**: 세부 권한 정의
- **`admin.admin_roles`**: 관리자-역할 매핑
- **`admin.role_permissions`**: 역할-권한 매핑

**권한 확인 방법:**

```sql
-- 특정 관리자의 모든 권한 조회
SELECT DISTINCT p.code, p.name, p.category
FROM admin.admins a
JOIN admin.admin_roles ar ON a.id = ar.admin_id
JOIN admin.roles r ON ar.role_id = r.id
JOIN admin.role_permissions rp ON r.id = rp.role_id
JOIN admin.permissions p ON rp.permission_id = p.id
WHERE a.email = 'ymhan@hogak.co.kr';
```

---

## Soft Delete 정책

모든 테이블에 `deleted_at` 컬럼:

- NULL: 활성 데이터
- NOT NULL: 삭제된 데이터 (복구 가능)

**쿼리 시 주의:**

```sql
-- 활성 데이터만
WHERE deleted_at IS NULL

-- 삭제된 데이터 포함
-- deleted_at 조건 없음
```

---

## 타임스탬프 자동 관리

### Trigger 함수

모든 테이블에 `set_updated_at()` 트리거:

- UPDATE 시 `updated_at` 자동 갱신
- 수동으로 설정할 필요 없음

---

_마지막 업데이트: 2025-10-11_  
_데이터베이스: admin_service_  
_PostgreSQL: 16-alpine_
