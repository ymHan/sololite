# 👥 Admin Service 데이터베이스 스키마

**버전:** 1.0  
**최종 업데이트:** 2025-10-11  
**데이터베이스:** admin_service (PostgreSQL 16.10)

---

## 📑 목차

1. [개요](#개요)
2. [스키마 구성](#스키마-구성)
3. [admin 스키마](#admin-스키마)
4. [security 스키마](#security-스키마)
5. [audit 스키마](#audit-스키마)
6. [system 스키마](#system-스키마)
7. [데이터 타입 및 열거형](#데이터-타입-및-열거형)
8. [관계도](#관계도)
9. [사용 예시](#사용-예시)

---

## 개요

Admin Service는 시스템 관리자 계정, 역할/권한 관리, 보안 정책, 감사 로그 등 백오피스 관리에 필요한 모든 데이터를 관리합니다.

### 주요 기능

- 👤 **관리자 계정 관리**: 관리자 생성, 인증, 세션 관리
- 🔐 **역할 기반 접근 제어 (RBAC)**: 역할, 권한, 매핑 관리
- 🔒 **보안 관리**: API 키, 로그인 시도, IP 제어, 보안 정책
- 📝 **감사 로그**: 모든 관리 작업 추적
- ⚙️ **시스템 설정**: 전역 시스템 구성 관리

---

## 스키마 구성

Admin Service는 4개의 스키마로 구성되어 있으며, 총 12개의 테이블을 포함합니다:

| 스키마       | 테이블 수 | 설명                                    |
| ------------ | --------- | --------------------------------------- |
| **admin**    | 6개       | 관리자, 역할, 권한 관련 핵심 데이터     |
| **security** | 4개       | 보안 정책, API 키, 로그인 시도, IP 제어 |
| **audit**    | 1개       | 관리 작업 감사 로그                     |
| **system**   | 1개       | 시스템 전역 설정                        |

---

## admin 스키마

관리자 계정 및 역할/권한 관리에 관련된 핵심 테이블들입니다.

### 1. admins (관리자) ⭐

시스템 관리자 계정 정보를 관리합니다.

**테이블명:** `admin.admins`

#### 컬럼 구성

| 컬럼명               | 타입         | 제약                       | 설명                          |
| -------------------- | ------------ | -------------------------- | ----------------------------- |
| id                   | uuid         | PK, NOT NULL               | 관리자 고유 ID                |
| created_at           | timestamptz  | NOT NULL, DEFAULT now()    | 생성 시각                     |
| updated_at           | timestamptz  | NOT NULL, DEFAULT now()    | 수정 시각                     |
| deleted_at           | timestamptz  | NULL                       | 소프트 삭제 시각              |
| email                | text         | NOT NULL, UNIQUE           | 이메일 (로그인 ID)            |
| password_hash        | text         | NOT NULL                   | 비밀번호 해시 (bcrypt)        |
| name                 | text         | NOT NULL                   | 관리자 이름                   |
| phone                | text         | NULL                       | 전화번호                      |
| status               | admin_status | NOT NULL, DEFAULT 'active' | 계정 상태                     |
| last_login_at        | timestamptz  | NULL                       | 마지막 로그인 시각            |
| last_login_ip        | inet         | NULL                       | 마지막 로그인 IP              |
| failed_login_count   | integer      | DEFAULT 0                  | 연속 로그인 실패 횟수         |
| locked_until         | timestamptz  | NULL                       | 계정 잠금 해제 시각           |
| must_change_password | boolean      | DEFAULT false              | 비밀번호 변경 강제 여부       |
| password_changed_at  | timestamptz  | NULL                       | 마지막 비밀번호 변경 시각     |
| created_by           | uuid         | NULL                       | 생성자 ID (FK → admin.admins) |
| approved_by          | uuid         | NULL                       | 승인자 ID (FK → admin.admins) |
| approved_at          | timestamptz  | NULL                       | 승인 시각                     |
| notes                | text         | NULL                       | 메모                          |

#### 인덱스

- `admins_pkey`: PRIMARY KEY (id)
- `admins_email_key`: UNIQUE (email)
- `idx_admins_email`: (email)
- `idx_admins_status`: (status)
- `idx_admins_deleted_at`: (deleted_at)

#### 외래 키

- `admins_created_by_fkey`: created_by → admin.admins(id) ON DELETE SET NULL
- `admins_approved_by_fkey`: approved_by → admin.admins(id) ON DELETE SET NULL

#### 제약 조건

- `admins_email_check`: email 형식 검증 (LIKE '%@%')
- `admins_name_length_check`: name 길이 >= 1

#### Enum: admin_status

- `active`: 활성
- `inactive`: 비활성
- `locked`: 잠김 (로그인 실패 초과)
- `suspended`: 정지
- `pending`: 승인 대기

---

### 2. roles (역할)

관리자 역할을 정의합니다.

**테이블명:** `admin.roles`

#### 컬럼 구성

| 컬럼명      | 타입        | 제약                    | 설명                          |
| ----------- | ----------- | ----------------------- | ----------------------------- |
| id          | uuid        | PK, NOT NULL            | 역할 고유 ID                  |
| created_at  | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| updated_at  | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                     |
| deleted_at  | timestamptz | NULL                    | 소프트 삭제 시각              |
| code        | text        | NOT NULL, UNIQUE        | 역할 코드 (예: SUPER_ADMIN)   |
| name        | text        | NOT NULL                | 역할 이름                     |
| description | text        | NULL                    | 역할 설명                     |
| is_system   | boolean     | DEFAULT false           | 시스템 기본 역할 여부         |
| level       | integer     | DEFAULT 0               | 역할 레벨 (높을수록 강력)     |
| created_by  | uuid        | NULL                    | 생성자 ID (FK → admin.admins) |

#### 인덱스

- `roles_pkey`: PRIMARY KEY (id)
- `roles_code_key`: UNIQUE (code)
- `idx_roles_deleted_at`: (deleted_at)
- `idx_roles_is_system`: (is_system)

#### 외래 키

- `roles_created_by_fkey`: created_by → admin.admins(id) ON DELETE SET NULL

#### 제약 조건

- `roles_code_length_check`: code 길이 >= 1
- `roles_name_length_check`: name 길이 >= 1

---

### 3. permissions (권한)

시스템 권한을 정의합니다.

**테이블명:** `admin.permissions`

#### 컬럼 구성

| 컬럼명      | 타입        | 제약                    | 설명                           |
| ----------- | ----------- | ----------------------- | ------------------------------ |
| id          | uuid        | PK, NOT NULL            | 권한 고유 ID                   |
| created_at  | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                      |
| updated_at  | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                      |
| deleted_at  | timestamptz | NULL                    | 소프트 삭제 시각               |
| code        | text        | NOT NULL, UNIQUE        | 권한 코드 (예: user:read)      |
| name        | text        | NOT NULL                | 권한 이름                      |
| description | text        | NULL                    | 권한 설명                      |
| resource    | text        | NULL                    | 리소스 (예: user, partner)     |
| action      | text        | NULL                    | 액션 (예: read, write, delete) |
| is_system   | boolean     | DEFAULT false           | 시스템 기본 권한 여부          |
| created_by  | uuid        | NULL                    | 생성자 ID (FK → admin.admins)  |

#### 인덱스

- `permissions_pkey`: PRIMARY KEY (id)
- `permissions_code_key`: UNIQUE (code)
- `idx_permissions_deleted_at`: (deleted_at)
- `idx_permissions_resource_action`: (resource, action)

#### 외래 키

- `permissions_created_by_fkey`: created_by → admin.admins(id) ON DELETE SET NULL

#### 제약 조건

- `permissions_code_length_check`: code 길이 >= 1
- `permissions_name_length_check`: name 길이 >= 1

---

### 4. role_permissions (역할-권한 매핑)

역할과 권한의 다대다 관계를 관리합니다.

**테이블명:** `admin.role_permissions`

#### 컬럼 구성

| 컬럼명        | 타입        | 제약                    | 설명                             |
| ------------- | ----------- | ----------------------- | -------------------------------- |
| id            | uuid        | PK, NOT NULL            | 고유 ID                          |
| created_at    | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                        |
| role_id       | uuid        | NOT NULL                | 역할 ID (FK → admin.roles)       |
| permission_id | uuid        | NOT NULL                | 권한 ID (FK → admin.permissions) |
| granted_by    | uuid        | NULL                    | 부여자 ID (FK → admin.admins)    |

#### 인덱스

- `role_permissions_pkey`: PRIMARY KEY (id)
- `role_permissions_role_permission_key`: UNIQUE (role_id, permission_id)
- `idx_role_permissions_role_id`: (role_id)
- `idx_role_permissions_permission_id`: (permission_id)

#### 외래 키

- `role_permissions_role_id_fkey`: role_id → admin.roles(id) ON DELETE CASCADE
- `role_permissions_permission_id_fkey`: permission_id → admin.permissions(id) ON DELETE CASCADE
- `role_permissions_granted_by_fkey`: granted_by → admin.admins(id) ON DELETE SET NULL

---

### 5. admin_roles (관리자-역할 매핑)

관리자와 역할의 다대다 관계를 관리합니다.

**테이블명:** `admin.admin_roles`

#### 컬럼 구성

| 컬럼명      | 타입        | 제약                    | 설명                          |
| ----------- | ----------- | ----------------------- | ----------------------------- |
| id          | uuid        | PK, NOT NULL            | 고유 ID                       |
| created_at  | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| admin_id    | uuid        | NOT NULL                | 관리자 ID (FK → admin.admins) |
| role_id     | uuid        | NOT NULL                | 역할 ID (FK → admin.roles)    |
| assigned_by | uuid        | NULL                    | 할당자 ID (FK → admin.admins) |
| assigned_at | timestamptz | DEFAULT now()           | 할당 시각                     |

#### 인덱스

- `admin_roles_pkey`: PRIMARY KEY (id)
- `admin_roles_admin_role_key`: UNIQUE (admin_id, role_id)
- `idx_admin_roles_admin_id`: (admin_id)
- `idx_admin_roles_role_id`: (role_id)

#### 외래 키

- `admin_roles_admin_id_fkey`: admin_id → admin.admins(id) ON DELETE CASCADE
- `admin_roles_role_id_fkey`: role_id → admin.roles(id) ON DELETE CASCADE
- `admin_roles_assigned_by_fkey`: assigned_by → admin.admins(id) ON DELETE SET NULL

---

### 6. admin_sessions (관리자 세션)

관리자 로그인 세션을 관리합니다.

**테이블명:** `admin.admin_sessions`

#### 컬럼 구성

| 컬럼명        | 타입        | 제약                    | 설명                          |
| ------------- | ----------- | ----------------------- | ----------------------------- |
| id            | uuid        | PK, NOT NULL            | 세션 고유 ID                  |
| created_at    | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| updated_at    | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                     |
| admin_id      | uuid        | NOT NULL                | 관리자 ID (FK → admin.admins) |
| token         | text        | NOT NULL, UNIQUE        | 세션 토큰 (JWT or UUID)       |
| refresh_token | text        | NULL                    | 리프레시 토큰                 |
| ip_address    | inet        | NULL                    | 로그인 IP                     |
| user_agent    | text        | NULL                    | User Agent                    |
| expires_at    | timestamptz | NOT NULL                | 만료 시각                     |
| is_active     | boolean     | DEFAULT true            | 활성 여부                     |
| revoked_at    | timestamptz | NULL                    | 폐기 시각                     |
| revoked_by    | uuid        | NULL                    | 폐기자 ID (FK → admin.admins) |

#### 인덱스

- `admin_sessions_pkey`: PRIMARY KEY (id)
- `admin_sessions_token_key`: UNIQUE (token)
- `idx_admin_sessions_admin_id`: (admin_id)
- `idx_admin_sessions_is_active`: (is_active)
- `idx_admin_sessions_expires_at`: (expires_at)

#### 외래 키

- `admin_sessions_admin_id_fkey`: admin_id → admin.admins(id) ON DELETE CASCADE
- `admin_sessions_revoked_by_fkey`: revoked_by → admin.admins(id) ON DELETE SET NULL

---

## security 스키마

관리자 보안 관련 테이블들입니다.

### 1. admin_api_keys (관리자 API 키)

관리자용 API 키를 관리합니다.

**테이블명:** `security.admin_api_keys`

#### 컬럼 구성

| 컬럼명       | 타입        | 제약                    | 설명                          |
| ------------ | ----------- | ----------------------- | ----------------------------- |
| id           | uuid        | PK, NOT NULL            | 고유 ID                       |
| created_at   | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| updated_at   | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                     |
| deleted_at   | timestamptz | NULL                    | 소프트 삭제 시각              |
| admin_id     | uuid        | NOT NULL                | 관리자 ID (FK → admin.admins) |
| key_hash     | text        | NOT NULL                | API 키 해시                   |
| name         | text        | NOT NULL                | API 키 이름                   |
| description  | text        | NULL                    | 설명                          |
| scopes       | text[]      | NULL                    | 권한 범위 배열                |
| last_used_at | timestamptz | NULL                    | 마지막 사용 시각              |
| expires_at   | timestamptz | NULL                    | 만료 시각                     |
| is_active    | boolean     | DEFAULT true            | 활성 여부                     |
| ip_whitelist | inet[]      | NULL                    | IP 화이트리스트               |

#### 인덱스

- `admin_api_keys_pkey`: PRIMARY KEY (id)
- `idx_admin_api_keys_admin_id`: (admin_id)
- `idx_admin_api_keys_is_active`: (is_active)
- `idx_admin_api_keys_deleted_at`: (deleted_at)

#### 외래 키

- `admin_api_keys_admin_id_fkey`: admin_id → admin.admins(id) ON DELETE CASCADE

---

### 2. admin_login_attempts (관리자 로그인 시도)

관리자 로그인 시도 내역을 기록합니다.

**테이블명:** `security.admin_login_attempts`

#### 컬럼 구성

| 컬럼명         | 타입        | 제약                    | 설명                          |
| -------------- | ----------- | ----------------------- | ----------------------------- |
| id             | uuid        | PK, NOT NULL            | 고유 ID                       |
| attempted_at   | timestamptz | NOT NULL, DEFAULT now() | 시도 시각                     |
| email          | text        | NOT NULL                | 시도한 이메일                 |
| ip_address     | inet        | NULL                    | 시도 IP                       |
| user_agent     | text        | NULL                    | User Agent                    |
| success        | boolean     | NOT NULL                | 성공 여부                     |
| failure_reason | text        | NULL                    | 실패 사유                     |
| admin_id       | uuid        | NULL                    | 관리자 ID (FK → admin.admins) |

#### 인덱스

- `admin_login_attempts_pkey`: PRIMARY KEY (id)
- `idx_admin_login_attempts_email`: (email)
- `idx_admin_login_attempts_attempted_at`: (attempted_at DESC)
- `idx_admin_login_attempts_success`: (success)
- `idx_admin_login_attempts_admin_id`: (admin_id)

#### 외래 키

- `admin_login_attempts_admin_id_fkey`: admin_id → admin.admins(id) ON DELETE SET NULL

---

### 3. ip_access_control (IP 접근 제어)

관리자 IP 화이트리스트/블랙리스트를 관리합니다.

**테이블명:** `security.ip_access_control`

#### 컬럼 구성

| 컬럼명      | 타입        | 제약                    | 설명                             |
| ----------- | ----------- | ----------------------- | -------------------------------- |
| id          | uuid        | PK, NOT NULL            | 고유 ID                          |
| created_at  | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                        |
| updated_at  | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                        |
| deleted_at  | timestamptz | NULL                    | 소프트 삭제 시각                 |
| ip_address  | inet        | NOT NULL                | IP 주소 or CIDR                  |
| rule_type   | text        | NOT NULL                | 규칙 타입 (whitelist, blacklist) |
| description | text        | NULL                    | 설명                             |
| is_active   | boolean     | DEFAULT true            | 활성 여부                        |
| created_by  | uuid        | NULL                    | 생성자 ID (FK → admin.admins)    |

#### 인덱스

- `ip_access_control_pkey`: PRIMARY KEY (id)
- `idx_ip_access_control_ip_address`: (ip_address)
- `idx_ip_access_control_rule_type`: (rule_type)
- `idx_ip_access_control_is_active`: (is_active)
- `idx_ip_access_control_deleted_at`: (deleted_at)

#### 외래 키

- `ip_access_control_created_by_fkey`: created_by → admin.admins(id) ON DELETE SET NULL

#### 제약 조건

- `ip_access_control_rule_type_check`: rule_type IN ('whitelist', 'blacklist')

---

### 4. security_policies (보안 정책)

시스템 보안 정책을 정의합니다.

**테이블명:** `security.security_policies`

#### 컬럼 구성

| 컬럼명       | 타입        | 제약                    | 설명                          |
| ------------ | ----------- | ----------------------- | ----------------------------- |
| id           | uuid        | PK, NOT NULL            | 고유 ID                       |
| created_at   | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| updated_at   | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                     |
| policy_key   | text        | NOT NULL, UNIQUE        | 정책 키 (예: password_policy) |
| policy_value | jsonb       | NOT NULL                | 정책 값 (JSON)                |
| description  | text        | NULL                    | 설명                          |
| is_active    | boolean     | DEFAULT true            | 활성 여부                     |
| updated_by   | uuid        | NULL                    | 수정자 ID (FK → admin.admins) |

#### 인덱스

- `security_policies_pkey`: PRIMARY KEY (id)
- `security_policies_policy_key_key`: UNIQUE (policy_key)
- `idx_security_policies_is_active`: (is_active)

#### 외래 키

- `security_policies_updated_by_fkey`: updated_by → admin.admins(id) ON DELETE SET NULL

#### 제약 조건

- `security_policies_policy_key_check`: policy_key 길이 >= 1

---

## audit 스키마

관리 작업 감사 로그를 관리합니다.

### 1. admin_audit_logs (관리 감사 로그)

모든 관리 작업을 감사합니다.

**테이블명:** `audit.admin_audit_logs`

#### 컬럼 구성

| 컬럼명        | 타입        | 제약                    | 설명                          |
| ------------- | ----------- | ----------------------- | ----------------------------- |
| id            | uuid        | PK, NOT NULL            | 고유 ID                       |
| created_at    | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| admin_id      | uuid        | NULL                    | 관리자 ID (FK → admin.admins) |
| action        | text        | NOT NULL                | 수행 작업                     |
| resource_type | text        | NULL                    | 리소스 타입                   |
| resource_id   | uuid        | NULL                    | 리소스 ID                     |
| changes       | jsonb       | NULL                    | 변경 내역 (JSON)              |
| ip_address    | inet        | NULL                    | IP 주소                       |
| user_agent    | text        | NULL                    | User Agent                    |
| request_id    | text        | NULL                    | 요청 ID                       |
| status        | text        | NULL                    | 작업 결과 상태                |
| error_message | text        | NULL                    | 오류 메시지                   |

#### 인덱스

- `admin_audit_logs_pkey`: PRIMARY KEY (id)
- `idx_admin_audit_logs_admin_id`: (admin_id)
- `idx_admin_audit_logs_action`: (action)
- `idx_admin_audit_logs_created_at`: (created_at DESC)
- `idx_admin_audit_logs_resource`: (resource_type, resource_id)

#### 외래 키

- `admin_audit_logs_admin_id_fkey`: admin_id → admin.admins(id) ON DELETE SET NULL

#### 제약 조건

- `admin_audit_logs_action_check`: action 길이 >= 1

---

## system 스키마

시스템 전역 설정을 관리합니다.

### 1. system_configs (시스템 설정)

시스템 전역 설정 값을 저장합니다.

**테이블명:** `system.system_configs`

#### 컬럼 구성

| 컬럼명       | 타입        | 제약                    | 설명                                   |
| ------------ | ----------- | ----------------------- | -------------------------------------- |
| id           | uuid        | PK, NOT NULL            | 고유 ID                                |
| created_at   | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                              |
| updated_at   | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                              |
| config_key   | text        | NOT NULL, UNIQUE        | 설정 키                                |
| config_value | jsonb       | NOT NULL                | 설정 값 (JSON)                         |
| config_type  | text        | NULL                    | 설정 타입 (string, number, boolean 등) |
| description  | text        | NULL                    | 설명                                   |
| is_public    | boolean     | DEFAULT false           | 공개 설정 여부                         |
| is_encrypted | boolean     | DEFAULT false           | 암호화 여부                            |
| updated_by   | uuid        | NULL                    | 수정자 ID (FK → admin.admins)          |

#### 인덱스

- `system_configs_pkey`: PRIMARY KEY (id)
- `system_configs_config_key_key`: UNIQUE (config_key)
- `idx_system_configs_is_public`: (is_public)

#### 외래 키

- `system_configs_updated_by_fkey`: updated_by → admin.admins(id) ON DELETE SET NULL

#### 제약 조건

- `system_configs_config_key_check`: config_key 길이 >= 1

---

## 데이터 타입 및 열거형

### 1. admin_status (관리자 상태)

```sql
CREATE TYPE admin_status AS ENUM (
    'active',     -- 활성
    'inactive',   -- 비활성
    'locked',     -- 잠김
    'suspended',  -- 정지
    'pending'     -- 승인 대기
);
```

---

## 관계도

### 핵심 관계

```
admin.admins (1) ────< (N) admin.admin_roles
admin.roles (1) ────< (N) admin.admin_roles
admin.roles (1) ────< (N) admin.role_permissions
admin.permissions (1) ────< (N) admin.role_permissions
admin.admins (1) ────< (N) admin.admin_sessions
admin.admins (1) ────< (N) security.admin_api_keys
admin.admins (1) ────< (N) security.admin_login_attempts
admin.admins (1) ────< (N) audit.admin_audit_logs
admin.admins (1) ────< (N) security.ip_access_control (created_by)
admin.admins (1) ────< (N) security.security_policies (updated_by)
admin.admins (1) ────< (N) system.system_configs (updated_by)
```

### 자기 참조 관계

```
admin.admins.created_by → admin.admins.id
admin.admins.approved_by → admin.admins.id
```

---

## 사용 예시

### 1. 관리자 생성 및 역할 할당

```sql
-- 1) 관리자 생성
INSERT INTO admin.admins (
    id, email, password_hash, name, phone, status
) VALUES (
    gen_random_uuid(),
    'admin@example.com',
    '$2b$10$...', -- bcrypt hash
    '홍길동',
    '010-1234-5678',
    'active'
);

-- 2) 역할 할당
INSERT INTO admin.admin_roles (
    id, admin_id, role_id, assigned_by
) VALUES (
    gen_random_uuid(),
    (SELECT id FROM admin.admins WHERE email = 'admin@example.com'),
    (SELECT id FROM admin.roles WHERE code = 'SUPER_ADMIN'),
    (SELECT id FROM admin.admins WHERE email = 'system@example.com')
);
```

### 2. 역할별 권한 조회

```sql
-- 특정 관리자의 모든 권한 조회
SELECT DISTINCT p.code, p.name, p.description
FROM admin.admins a
JOIN admin.admin_roles ar ON a.id = ar.admin_id
JOIN admin.roles r ON ar.role_id = r.id
JOIN admin.role_permissions rp ON r.id = rp.role_id
JOIN admin.permissions p ON rp.permission_id = p.id
WHERE a.email = 'admin@example.com'
    AND a.deleted_at IS NULL
    AND r.deleted_at IS NULL
    AND p.deleted_at IS NULL
ORDER BY p.code;
```

### 3. 로그인 실패 횟수 확인

```sql
-- 최근 1시간 내 로그인 실패 횟수
SELECT
    email,
    COUNT(*) as failure_count,
    MAX(attempted_at) as last_attempt
FROM security.admin_login_attempts
WHERE success = false
    AND attempted_at > now() - interval '1 hour'
GROUP BY email
HAVING COUNT(*) >= 5
ORDER BY failure_count DESC;
```

### 4. 감사 로그 조회

```sql
-- 특정 관리자의 최근 작업 이력
SELECT
    al.created_at,
    a.email,
    al.action,
    al.resource_type,
    al.resource_id,
    al.status,
    al.ip_address
FROM audit.admin_audit_logs al
JOIN admin.admins a ON al.admin_id = a.id
WHERE al.admin_id = 'xxx-xxx-xxx-xxx'
    AND al.created_at > now() - interval '7 days'
ORDER BY al.created_at DESC
LIMIT 100;
```

### 5. 보안 정책 조회

```sql
-- 패스워드 정책 조회
SELECT policy_value
FROM security.security_policies
WHERE policy_key = 'password_policy'
    AND is_active = true;

-- 예시 policy_value:
{
  "min_length": 8,
  "require_uppercase": true,
  "require_lowercase": true,
  "require_number": true,
  "require_special": true,
  "max_age_days": 90,
  "history_count": 5
}
```

---

## 버전 이력

| 버전 | 날짜       | 변경 내역      |
| ---- | ---------- | -------------- |
| 1.0  | 2025-10-11 | 초기 문서 생성 |

---

**작성자:** Cursor AI Assistant  
**문서 기반:** DATABASE-SCHEMA-ADMIN.sql (1157 lines)  
**엔티티 파일:** backend/libs/entities/admin-service/\*.entity.ts
