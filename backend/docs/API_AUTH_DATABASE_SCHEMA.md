# API Auth Service - Database Schema

## 개요

api-auth 서비스의 데이터베이스 스키마 문서입니다. 사용자 인증, 권한 관리, 보안 정책, 감사 로그까지 포괄적인 인증 및 보안 시스템을 지원하는 **3개 스키마의 15개 테이블**로 구성되어 있습니다.

## 스키마 구조

### 📁 스키마별 구성

| 스키마 | 목적 | 테이블 수 | 주요 테이블 |
|--------|------|-----------|-------------|
| `auth` | 인증 핵심 기능 | 8개 | users, user_sessions, roles, permissions, cameras, camera_credentials, user_roles, role_permissions |
| `security` | 보안 관련 | 5개 | api_keys, revoked_tokens, login_attempts, ip_access_control, security_policies |
| `audit` | 감사 로그 | 2개 | audit_logs |

## 테이블 목록

| 순번 | 스키마 | 테이블명 | 목적 | 주요 관계 |
|------|--------|----------|------|----------|
| 1 | `auth` | `users` | 사용자 정보 | user_sessions, user_roles, cameras |
| 2 | `auth` | `user_sessions` | 사용자 세션 | users |
| 3 | `auth` | `user_roles` | 사용자-역할 매핑 | users, roles |
| 4 | `auth` | `roles` | 역할 정의 | user_roles, role_permissions |
| 5 | `auth` | `permissions` | 권한 정의 | role_permissions |
| 6 | `auth` | `role_permissions` | 역할-권한 매핑 | roles, permissions |
| 7 | `auth` | `cameras` | 카메라 정보 | camera_credentials |
| 8 | `auth` | `camera_credentials` | 카메라 인증 정보 | cameras |
| 9 | `security` | `api_keys` | API 키 관리 | users |
| 10 | `security` | `revoked_tokens` | 폐기된 토큰 | 독립 |
| 11 | `security` | `login_attempts` | 로그인 시도 기록 | users |
| 12 | `security` | `ip_access_control` | IP 접근 제어 | 독립 |
| 13 | `security` | `security_policies` | 보안 정책 | 독립 |
| 14 | `audit` | `audit_logs` | 감사 로그 | 독립 |
| 15 | `audit` | `audit_logs` | 감사 로그 | 독립 |

## 테이블 관계도

```
📁 auth 스키마:
users (1) ──→ (N) user_sessions
users (1) ──→ (N) user_roles
users (1) ──→ (N) cameras
users (1) ──→ (N) login_attempts

roles (1) ──→ (N) user_roles
roles (1) ──→ (N) role_permissions

permissions (1) ──→ (N) role_permissions

cameras (1) ──→ (N) camera_credentials

📁 security 스키마:
users ──→ api_keys
users ──→ revoked_tokens
users ──→ login_attempts

📁 audit 스키마:
audit_logs (독립 테이블)
```

## 상세 테이블 구조

### 1. `auth.users` - 사용자 정보

시스템 사용자의 기본 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `email` | text | 이메일 주소 | user@example.com |
| `password_hash` | text | 비밀번호 해시 | $2b$10$... |
| `first_name` | text | 이름 | 홍길동 |
| `last_name` | text | 성 | 김 |
| `phone` | text | 전화번호 | +82-10-1234-5678 |
| `status` | enum | 사용자 상태 | active, inactive, locked, suspended |
| `email_verified` | boolean | 이메일 인증 여부 | true |
| `phone_verified` | boolean | 전화번호 인증 여부 | false |
| `last_login_at` | timestamp | 마지막 로그인 시간 | 2024-01-15 10:30:00 |
| `locked_until` | timestamp | 계정 잠금 해제 시간 | null |
| `failed_login_count` | integer | 실패한 로그인 횟수 | 0 |
| `metadata` | jsonb | 추가 메타데이터 | {"department": "IT", "level": "senior"} |

#### 인덱스
- `partner_id` 인덱스
- `email` 인덱스
- `status` 인덱스
- `last_login_at` 인덱스

### 2. `auth.user_sessions` - 사용자 세션

사용자의 활성 세션을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `user_id` | uuid | 사용자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `session_token_hash` | text | 세션 토큰 해시 | $2b$10$... |
| `refresh_token_hash` | text | 리프레시 토큰 해시 | $2b$10$... |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `expires_at` | timestamp | 만료 시간 | 2024-01-16 10:30:00 |
| `last_accessed_at` | timestamp | 마지막 접근 시간 | 2024-01-15 10:30:00 |
| `is_active` | boolean | 활성 상태 | true |

#### 인덱스
- `user_id` 인덱스
- `session_token_hash` 인덱스
- `expires_at` 인덱스

### 3. `auth.roles` - 역할 정의

시스템의 역할을 정의하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `code` | text | 역할 코드 | ADMIN, USER, VIEWER |
| `name` | text | 역할 이름 | 관리자, 사용자, 조회자 |
| `description` | text | 역할 설명 | 시스템 관리자 권한 |
| `is_system_role` | boolean | 시스템 역할 여부 | true |
| `priority` | integer | 우선순위 | 100 |

#### 인덱스
- `code` 유니크 인덱스

### 4. `auth.permissions` - 권한 정의

시스템의 권한을 정의하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `code` | text | 권한 코드 | user.create, camera.read |
| `name` | text | 권한 이름 | 사용자 생성, 카메라 조회 |
| `description` | text | 권한 설명 | 새로운 사용자를 생성할 수 있는 권한 |
| `resource` | text | 리소스 | user, camera, partner |
| `action` | text | 액션 | create, read, update, delete |

#### 인덱스
- `code` 유니크 인덱스
- `resource` 인덱스
- `action` 인덱스

### 5. `auth.cameras` - 카메라 정보

카메라 디바이스의 기본 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `user_id` | uuid | 사용자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `camera_key` | text | 카메라 키 | CAM-001 |
| `name` | text | 카메라 이름 | 로비 카메라 |
| `model` | text | 카메라 모델 | Axis M3045-V |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `port` | integer | 포트 | 8080 |
| `status` | enum | 디바이스 상태 | active, inactive, maintenance |
| `location` | text | 설치 위치 | 1층 로비 |
| `metadata` | jsonb | 추가 메타데이터 | {"resolution": "1920x1080"} |

#### 인덱스
- `partner_id` 인덱스
- `user_id` 인덱스
- `camera_key` 유니크 인덱스
- `status` 인덱스

### 6. `auth.camera_credentials` - 카메라 인증 정보

카메라의 인증 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `camera_id` | uuid | 카메라 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `username` | text | 사용자명 | admin |
| `password_hash` | text | 비밀번호 해시 | $2b$10$... |
| `auth_type` | enum | 인증 타입 | basic, digest, bearer |
| `is_active` | boolean | 활성 상태 | true |
| `active_from` | timestamp | 활성화 시작 시간 | 2024-01-01 00:00:00 |
| `active_until` | timestamp | 활성화 종료 시간 | 2024-12-31 23:59:59 |

#### 인덱스
- `camera_id` 인덱스
- `is_active` 인덱스

### 7. `security.api_keys` - API 키 관리

API 키의 생성, 관리, 사용 추적을 담당하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `owner_type` | enum | 소유자 타입 | user, partner |
| `owner_id` | uuid | 소유자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `key_id` | text | 키 ID | pk_live_1234567890abcdef |
| `key_secret_hash` | text | 키 시크릿 해시 | $2b$10$... |
| `scopes` | text[] | 권한 범위 | ['read', 'write', 'admin'] |
| `is_active` | boolean | 활성화 상태 | true |
| `expires_at` | timestamp | 만료 시간 | 2024-12-31 23:59:59 |
| `last_used_at` | timestamp | 마지막 사용 시간 | 2024-01-15 10:30:00 |
| `usage_count` | integer | 사용 횟수 | 1500 |

#### 인덱스
- `owner_type + owner_id` 인덱스
- `is_active` 인덱스
- `expires_at` 인덱스

### 8. `security.revoked_tokens` - 폐기된 토큰

폐기된 JWT 토큰을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `jti` | text | JWT ID | 123e4567-e89b-12d3-a456-426614174000 |
| `user_id` | uuid | 사용자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `reason` | text | 폐기 사유 | user_logout, security_breach |
| `revoked_at` | timestamp | 폐기 시간 | 2024-01-15 10:30:00 |
| `expires_at` | timestamp | 토큰 만료 시간 | 2024-01-16 10:30:00 |

#### 인덱스
- `jti` 유니크 인덱스
- `user_id` 인덱스
- `revoked_at` 인덱스

### 9. `security.login_attempts` - 로그인 시도 기록

사용자의 로그인 시도를 추적하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `user_id` | uuid | 사용자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `email` | text | 이메일 주소 | user@example.com |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `success` | boolean | 성공 여부 | false |
| `failure_reason` | text | 실패 사유 | Invalid password |
| `attempted_at` | timestamp | 시도 시간 | 2024-01-15 10:30:00 |

#### 인덱스
- `user_id` 인덱스
- `email` 인덱스
- `ip_address` 인덱스
- `attempted_at` 인덱스

### 10. `security.ip_access_control` - IP 접근 제어

IP 주소 기반 접근 제어를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `name` | text | 규칙 이름 | Office Network |
| `ip_address` | text | 단일 IP 주소 | 192.168.1.100 |
| `ip_range` | text | IP 범위 | 192.168.1.0/24 |
| `type` | enum | 제어 타입 | whitelist, blacklist |
| `is_active` | boolean | 활성 상태 | true |
| `description` | text | 설명 | 사무실 네트워크 허용 |

#### 인덱스
- `ip_address` 인덱스
- `ip_range` 인덱스
- `type` 인덱스

### 11. `security.security_policies` - 보안 정책

시스템의 보안 정책을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `name` | text | 정책 이름 | password-policy-2024 |
| `type` | enum | 정책 타입 | password, session, api |
| `config` | jsonb | 정책 설정 | {"minLength": 8, "requireSpecialChar": true} |
| `is_active` | boolean | 활성 상태 | true |
| `effective_from` | timestamp | 적용 시작 시간 | 2024-01-01 00:00:00 |
| `effective_until` | timestamp | 적용 종료 시간 | 2024-12-31 23:59:59 |

#### 인덱스
- `type` 인덱스
- `is_active` 인덱스

### 12. `audit.audit_logs` - 감사 로그

모든 중요한 작업을 추적하는 감사 로그 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `actor_type` | text | 행위자 타입 | user, system, admin |
| `actor_id` | uuid | 행위자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `action` | text | 수행된 작업 | user.login, user.create |
| `target_type` | text | 대상 타입 | user, camera, partner |
| `target_id` | uuid | 대상 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `old_values` | jsonb | 변경 전 값 | {"status": "active"} |
| `new_values` | jsonb | 변경 후 값 | {"status": "inactive"} |
| `metadata` | jsonb | 추가 메타데이터 | {"reason": "security"} |

#### 인덱스
- `actor_type + actor_id` 인덱스
- `action` 인덱스
- `target_type + target_id` 인덱스
- `created_at` 인덱스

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

### 🔐 인증 및 보안
- **다중 인증**: 이메일, 전화번호 인증 지원
- **세션 관리**: 안전한 세션 토큰 관리
- **권한 제어**: 역할 기반 접근 제어 (RBAC)
- **보안 정책**: 유연한 보안 정책 설정

### 🚨 보안 모니터링
- **로그인 추적**: 모든 로그인 시도 기록
- **IP 제어**: IP 기반 접근 제어
- **토큰 관리**: 폐기된 토큰 추적
- **실시간 모니터링**: 의심스러운 활동 감지

## 성능 최적화

### 인덱스 전략
- **복합 인덱스**: 자주 함께 조회되는 컬럼들에 대한 복합 인덱스
- **부분 인덱스**: 특정 조건의 데이터에 대한 부분 인덱스
- **JSON 인덱스**: JSONB 필드에 대한 GIN 인덱스

### 쿼리 최적화
- **파티셔닝**: 대용량 테이블에 대한 파티셔닝 고려
- **캐싱**: 자주 조회되는 권한 정보에 대한 캐싱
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
**작성자**: 한영민
