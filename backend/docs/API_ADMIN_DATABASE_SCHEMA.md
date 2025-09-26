# API Admin Service - Database Schema

## 개요

api-admin 서비스의 데이터베이스 스키마 문서입니다. 관리자 계정 관리, 시스템 설정, 보안 정책, 감사 로그까지 포괄적인 관리자 시스템을 지원하는 **4개 스키마의 16개 테이블**로 구성되어 있습니다.

## 스키마 구조

### 📁 스키마별 구성

| 스키마 | 목적 | 테이블 수 | 주요 테이블 |
|--------|------|-----------|-------------|
| `admin` | 관리자 핵심 기능 | 8개 | admins, admin_users, admin_sessions, roles, permissions, admin_roles, role_permissions, partners |
| `security` | 보안 관련 | 5개 | admin_api_keys, api_keys, admin_login_attempts, ip_access_control, security_policies |
| `audit` | 감사 로그 | 2개 | admin_audit_logs, audit_logs |
| `system` | 시스템 설정 | 1개 | system_configs |
## 테이블 목록

| 순번 | 스키마 | 테이블명 | 목적 | 주요 관계 |
|------|--------|----------|------|----------|
| 1 | `admin` | `admins` | 관리자 계정 정보 | admin_sessions, admin_api_keys |
| 2 | `admin` | `admin_users` | 관리자 사용자 정보 | admin_sessions, admin_roles |
| 3 | `admin` | `admin_sessions` | 관리자 세션 | admins, admin_users |
| 4 | `admin` | `admin_roles` | 관리자-역할 매핑 | admin_users, roles |
| 5 | `admin` | `roles` | 역할 정의 | admin_roles, role_permissions |
| 6 | `admin` | `permissions` | 권한 정의 | role_permissions |
| 7 | `admin` | `role_permissions` | 역할-권한 매핑 | roles, permissions |
| 8 | `admin` | `partners` | 파트너 정보 | 독립 |
| 9 | `security` | `admin_api_keys` | 관리자 API 키 | admins |
| 10 | `security` | `api_keys` | 일반 API 키 | 독립 |
| 11 | `security` | `admin_login_attempts` | 관리자 로그인 시도 | admins |
| 12 | `security` | `ip_access_control` | IP 접근 제어 | 독립 |
| 13 | `security` | `security_policies` | 보안 정책 | 독립 |
| 14 | `audit` | `admin_audit_logs` | 관리자 감사 로그 | admins |
| 15 | `audit` | `audit_logs` | 일반 감사 로그 | 독립 |
| 16 | `system` | `system_configs` | 시스템 설정 | 독립 |
| 17 | `saga` | `saga_states` | 분산 트랜잭션 상태 | 독립 |

## 테이블 관계도

```
📁 admin 스키마:
admins (1) ──→ (N) admin_sessions
admins (1) ──→ (N) admin_api_keys
admins (1) ──→ (N) admin_login_attempts

admin_users (1) ──→ (N) admin_sessions
admin_users (1) ──→ (N) admin_roles

roles (1) ──→ (N) admin_roles
roles (1) ──→ (N) role_permissions

permissions (1) ──→ (N) role_permissions

📁 security 스키마:
admins ──→ admin_api_keys
admins ──→ admin_login_attempts

📁 audit 스키마:
admins ──→ admin_audit_logs

📁 system 스키마:
system_configs (독립 테이블)
```

## 상세 테이블 구조

### 1. `admin.admins` - 관리자 계정 정보

시스템 관리자의 기본 계정 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `email` | text | 이메일 주소 | admin@example.com |
| `password_hash` | text | 비밀번호 해시 | $2b$10$... |
| `first_name` | text | 이름 | 관리자 |
| `last_name` | text | 성 | 김 |
| `phone` | text | 전화번호 | +82-10-1234-5678 |
| `status` | enum | 계정 상태 | active, inactive, locked |
| `role` | text | 관리자 역할 | super_admin, admin, operator |
| `last_login_at` | timestamp | 마지막 로그인 시간 | 2024-01-15 10:30:00 |
| `failed_login_count` | integer | 실패한 로그인 횟수 | 0 |
| `locked_until` | timestamp | 계정 잠금 해제 시간 | null |
| `two_factor_enabled` | boolean | 2FA 활성화 여부 | true |
| `metadata` | jsonb | 추가 메타데이터 | {"department": "IT"} |

#### 인덱스
- `email` 유니크 인덱스
- `status` 인덱스
- `last_login_at` 인덱스

### 2. `admin.admin_users` - 관리자 사용자 정보

관리자 사용자의 상세 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `username` | text | 사용자명 | admin_user |
| `email` | text | 이메일 주소 | admin@example.com |
| `password_hash` | text | 비밀번호 해시 | $2b$10$... |
| `first_name` | text | 이름 | 관리자 |
| `last_name` | text | 성 | 김 |
| `role` | text | 사용자 역할 | admin, operator, viewer |
| `is_active` | boolean | 활성 상태 | true |
| `last_login_at` | timestamp | 마지막 로그인 시간 | 2024-01-15 10:30:00 |
| `permissions` | jsonb | 권한 설정 | {"can_create": true, "can_delete": false} |

#### 인덱스
- `username` 유니크 인덱스
- `email` 유니크 인덱스
- `role` 인덱스
- `is_active` 인덱스

### 3. `admin.admin_sessions` - 관리자 세션

관리자의 활성 세션을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `admin_id` | uuid | 관리자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `session_token` | text | 세션 토큰 | eyJhbGciOiJIUzI1NiIs... |
| `refresh_token` | text | 리프레시 토큰 | eyJhbGciOiJIUzI1NiIs... |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `expires_at` | timestamp | 만료 시간 | 2024-01-16 10:30:00 |
| `last_accessed_at` | timestamp | 마지막 접근 시간 | 2024-01-15 10:30:00 |
| `is_active` | boolean | 활성 상태 | true |

#### 인덱스
- `admin_id` 인덱스
- `session_token` 인덱스
- `expires_at` 인덱스

### 4. `admin.roles` - 역할 정의

시스템의 역할을 정의하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `code` | text | 역할 코드 | SUPER_ADMIN, ADMIN, OPERATOR |
| `name` | text | 역할 이름 | 최고 관리자, 관리자, 운영자 |
| `description` | text | 역할 설명 | 시스템 전체 관리 권한 |
| `level` | integer | 역할 레벨 | 100, 50, 10 |
| `is_system_role` | boolean | 시스템 역할 여부 | true |
| `permissions` | jsonb | 권한 목록 | ["user.create", "user.read"] |

#### 인덱스
- `code` 유니크 인덱스
- `level` 인덱스

### 5. `admin.permissions` - 권한 정의

시스템의 권한을 정의하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `code` | text | 권한 코드 | user.create, user.read, user.update |
| `name` | text | 권한 이름 | 사용자 생성, 사용자 조회, 사용자 수정 |
| `description` | text | 권한 설명 | 새로운 사용자를 생성할 수 있는 권한 |
| `resource` | text | 리소스 | user, partner, system |
| `action` | text | 액션 | create, read, update, delete |
| `is_system_permission` | boolean | 시스템 권한 여부 | true |

#### 인덱스
- `code` 유니크 인덱스
- `resource` 인덱스
- `action` 인덱스

### 6. `security.admin_api_keys` - 관리자 API 키

관리자용 API 키를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `admin_id` | uuid | 관리자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `key_name` | text | 키 이름 | Admin API Key |
| `key_id` | text | 키 ID | ak_live_1234567890abcdef |
| `key_secret_hash` | text | 키 시크릿 해시 | $2b$10$... |
| `scopes` | text[] | 권한 범위 | ['admin.read', 'admin.write'] |
| `is_active` | boolean | 활성화 상태 | true |
| `expires_at` | timestamp | 만료 시간 | 2024-12-31 23:59:59 |
| `last_used_at` | timestamp | 마지막 사용 시간 | 2024-01-15 10:30:00 |
| `usage_count` | integer | 사용 횟수 | 500 |

#### 인덱스
- `admin_id` 인덱스
- `key_id` 유니크 인덱스
- `is_active` 인덱스

### 7. `security.admin_login_attempts` - 관리자 로그인 시도

관리자의 로그인 시도를 추적하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `admin_id` | uuid | 관리자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `email` | text | 이메일 주소 | admin@example.com |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `success` | boolean | 성공 여부 | false |
| `failure_reason` | text | 실패 사유 | Invalid password |
| `attempted_at` | timestamp | 시도 시간 | 2024-01-15 10:30:00 |
| `location` | text | 접속 위치 | Seoul, South Korea |

#### 인덱스
- `admin_id` 인덱스
- `email` 인덱스
- `ip_address` 인덱스
- `attempted_at` 인덱스

### 8. `security.ip_access_control` - IP 접근 제어

IP 주소 기반 접근 제어를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `ip_range` | text | IP 범위 | 192.168.1.0/24 |
| `rule_name` | text | 규칙 이름 | Office Network |
| `rule_type` | enum | 규칙 타입 | whitelist, blacklist |
| `is_active` | boolean | 활성 상태 | true |
| `description` | text | 설명 | 사무실 네트워크 허용 |
| `created_by` | uuid | 생성자 ID | 123e4567-e89b-12d3-a456-426614174000 |

#### 인덱스
- `ip_address` 인덱스
- `ip_range` 인덱스
- `rule_type` 인덱스

### 9. `security.security_policies` - 보안 정책

시스템의 보안 정책을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `name` | text | 정책 이름 | password-policy-2024 |
| `policy_type` | enum | 정책 타입 | password, session, api, ip |
| `config` | jsonb | 정책 설정 | {"minLength": 8, "requireSpecialChar": true} |
| `is_active` | boolean | 활성 상태 | true |
| `effective_from` | timestamp | 적용 시작 시간 | 2024-01-01 00:00:00 |
| `effective_until` | timestamp | 적용 종료 시간 | 2024-12-31 23:59:59 |
| `priority` | integer | 우선순위 | 100 |

#### 인덱스
- `policy_type` 인덱스
- `is_active` 인덱스
- `priority` 인덱스

### 10. `audit.admin_audit_logs` - 관리자 감사 로그

관리자의 모든 작업을 추적하는 감사 로그 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `user_id` | uuid | 사용자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `action` | text | 수행된 작업 | user.create, user.update, user.delete |
| `resource_type` | text | 리소스 타입 | user, partner, system |
| `resource_id` | uuid | 리소스 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `old_values` | jsonb | 변경 전 값 | {"status": "active"} |
| `new_values` | jsonb | 변경 후 값 | {"status": "inactive"} |
| `metadata` | jsonb | 추가 메타데이터 | {"reason": "security"} |

#### 인덱스
- `user_id + action` 인덱스
- `resource_type + resource_id` 인덱스
- `created_at` 인덱스
- `ip_address` 인덱스

### 11. `system.system_configs` - 시스템 설정

시스템의 전역 설정을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `config_key` | text | 설정 키 | system.max_users |
| `config_value` | jsonb | 설정 값 | {"value": 1000, "type": "integer"} |
| `category` | text | 설정 카테고리 | system, security, notification |
| `description` | text | 설정 설명 | 시스템 최대 사용자 수 |
| `is_active` | boolean | 활성 상태 | true |
| `version` | integer | 설정 버전 | 1 |
| `created_by` | uuid | 생성자 ID | 123e4567-e89b-12d3-a456-426614174000 |

#### 인덱스
- `config_key` 유니크 인덱스
- `category` 인덱스
- `is_active` 인덱스

## 데이터베이스 설계 원칙

### 🏗️ 스키마 기반 설계
- **논리적 분리**: 기능별로 스키마를 분리하여 관리 용이성 향상
- **확장성**: 새로운 기능 추가 시 적절한 스키마에 배치
- **권한 관리**: 스키마별로 세밀한 권한 제어 가능

### 📊 정규화 및 관계
- **정규화**: 3NF 수준의 정규화로 데이터 중복 최소화
- **외래키**: 참조 무결성을 위한 적절한 외래키 설정
- **인덱스**: 성능 최적화를 위한 전략적 인덱스 배치

### 🔒 보안 및 무결성
- **소프트 삭제**: `deleted_at` 필드를 통한 논리적 삭제
- **감사 추적**: 모든 변경사항의 완전한 감사 로그
- **제약조건**: 데이터 무결성을 위한 CHECK 제약조건 활용

### 🔐 관리자 보안
- **다중 인증**: 이메일, 전화번호, 2FA 지원
- **세션 관리**: 안전한 세션 토큰 관리
- **권한 제어**: 역할 기반 접근 제어 (RBAC)
- **IP 제어**: IP 기반 접근 제어

### 🚨 보안 모니터링
- **로그인 추적**: 모든 로그인 시도 기록
- **작업 추적**: 모든 관리자 작업 감사 로그
- **실시간 모니터링**: 의심스러운 활동 감지
- **정책 관리**: 유연한 보안 정책 설정

## 성능 최적화

### 인덱스 전략
- **복합 인덱스**: 자주 함께 조회되는 컬럼들에 대한 복합 인덱스
- **부분 인덱스**: 특정 조건의 데이터에 대한 부분 인덱스
- **JSON 인덱스**: JSONB 필드에 대한 GIN 인덱스

### 쿼리 최적화
- **파티셔닝**: 대용량 테이블에 대한 파티셔닝 고려
- **캐싱**: 자주 조회되는 설정값에 대한 캐싱
- **연결 풀링**: 데이터베이스 연결 풀 최적화

## 운영 가이드

### 백업 전략
- **정기 백업**: 일일/주간 백업 스케줄
- **증분 백업**: 변경된 데이터만 백업
- **복구 테스트**: 정기적인 복구 테스트

### 모니터링
- **성능 모니터링**: 쿼리 성능 및 응답 시간 모니터링
- **보안 모니터링**: 로그인 시도 및 보안 이벤트 모니터링
- **용량 모니터링**: 디스크 사용량 및 테이블 크기 모니터링

### 확장성
- **수평 확장**: 읽기 전용 복제본 추가
- **수직 확장**: 서버 리소스 증설
- **샤딩**: 대용량 데이터에 대한 샤딩 고려

---

**문서 버전**: 2.1  
**최종 업데이트**: 2025-09-26  
**작성자**: 한영민민
