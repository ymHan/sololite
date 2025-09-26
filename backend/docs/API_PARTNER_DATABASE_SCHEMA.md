# API Partner Service - Database Schema

## 개요

api-partner 서비스의 데이터베이스 스키마 문서입니다. 파트너 조직 관리, API 키 인증, 권한 제어, 사용량 추적, 감사 로그까지 포괄적인 파트너 관리 시스템을 지원하는 **2개 스키마의 6개 테이블**로 구성되어 있습니다.

## 스키마 구조

### 📁 스키마별 구성

| 스키마 | 목적 | 테이블 수 | 주요 테이블 |
|--------|------|-----------|-------------|
| `partner` | 파트너 핵심 기능 | 5개 | partners, partner_settings, partner_permissions, partner_usage, api_keys |
| `audit` | 감사 로그 | 1개 | partner_audit_logs |

## 테이블 목록

| 순번 | 스키마 | 테이블명 | 목적 | 주요 관계 |
|------|--------|----------|------|----------|
| 1 | `partner` | `partners` | 파트너 조직 정보 | partner_settings, partner_permissions, partner_usage, api_keys |
| 2 | `partner` | `partner_settings` | 파트너별 설정 | partners |
| 3 | `partner` | `partner_permissions` | 파트너별 권한 | partners |
| 4 | `partner` | `partner_usage` | 파트너별 사용량 추적 | partners |
| 5 | `partner` | `api_keys` | API 키 관리 | partners |
| 6 | `audit` | `partner_audit_logs` | 감사 로그 | partners |

## 테이블 관계도

```
📁 partner 스키마:
partners (1) ──→ (N) partner_settings
partners (1) ──→ (N) partner_permissions
partners (1) ──→ (N) partner_usage
partners (1) ──→ (N) api_keys

📁 audit 스키마:
partners ──→ partner_audit_logs
```

## 상세 테이블 구조

### 1. `partner.partners` - 파트너 조직 정보

파트너 조직의 기본 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `name` | text | 파트너 조직명 | ABC Security Corp |
| `description` | text | 파트너 설명 | 보안 솔루션 전문 업체 |
| `contact_email` | text | 연락처 이메일 | contact@abcsecurity.com |
| `contact_phone` | text | 연락처 전화번호 | +82-2-1234-5678 |
| `api_key` | text | API 키 | pk_live_1234567890abcdef |
| `is_active` | boolean | 활성화 상태 | true |
| `max_devices` | integer | 최대 디바이스 수 | 1000 |
| `max_storage_gb` | integer | 최대 스토리지 용량 (GB) | 10000 |
| `subscription_plan` | text | 구독 플랜 | enterprise |
| `billing_address` | jsonb | 청구 주소 | {"street": "123 Main St", "city": "Seoul"} |
| `metadata` | jsonb | 추가 메타데이터 | {"industry": "security", "size": "large"} |

#### 인덱스
- `api_key` 인덱스
- `is_active` 인덱스

### 2. `partner.partner_settings` - 파트너별 설정

파트너별로 다른 설정값을 저장하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `setting_key` | text | 설정 키 | max_concurrent_streams |
| `setting_value` | jsonb | 설정 값 | {"value": 50, "unit": "streams"} |
| `description` | text | 설정 설명 | 최대 동시 스트림 수 |

#### 인덱스
- `partner_id` 인덱스
- `setting_key` 인덱스
- `partner_id + setting_key` 유니크 제약

### 3. `partner.partner_permissions` - 파트너별 권한

파트너별로 세밀한 권한을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `permission_key` | text | 권한 키 | camera.create |
| `is_granted` | boolean | 권한 부여 여부 | true |
| `conditions` | jsonb | 권한 조건 | {"max_devices": 100} |
| `expires_at` | timestamp | 권한 만료 시간 | 2024-12-31 23:59:59 |

#### 인덱스
- `partner_id` 인덱스
- `permission_key` 인덱스
- `is_granted` 인덱스
- `partner_id + permission_key` 유니크 제약

### 4. `partner.partner_usage` - 파트너별 사용량 추적

파트너별로 월별 사용량을 추적하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `month` | date | 사용량 월 | 2024-01-01 |
| `device_count` | integer | 디바이스 수 | 150 |
| `storage_used_gb` | integer | 사용된 스토리지 (GB) | 2500 |
| `api_calls_count` | integer | API 호출 수 | 100000 |
| `bandwidth_used_gb` | integer | 사용된 대역폭 (GB) | 5000 |
| `cost_usd` | numeric(10,2) | 비용 (USD) | 1250.50 |

#### 인덱스
- `partner_id` 인덱스
- `month` 인덱스
- `partner_id + month` 유니크 제약

### 5. `partner.api_keys` - API 키 관리

API 키의 생성, 관리, 사용 추적을 담당하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `owner_type` | enum | 소유자 타입 | partner, user |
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
- `last_used_at` 인덱스

### 6. `audit.partner_audit_logs` - 감사 로그

파트너 관련 모든 작업을 추적하는 감사 로그 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `action` | text | 수행된 작업 | create, update, delete, login |
| `actor_id` | uuid | 작업 수행자 ID | 456e7890-e12c-34d5-b678-901234567890 |
| `actor_type` | text | 수행자 타입 | admin, partner, system |
| `resource_type` | text | 리소스 타입 | partner, api_key, setting |
| `resource_id` | uuid | 리소스 ID | 789e0123-e45f-67g8-h901-234567890123 |
| `old_values` | jsonb | 변경 전 값 | {"name": "Old Name"} |
| `new_values` | jsonb | 변경 후 값 | {"name": "New Name"} |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `metadata` | jsonb | 추가 메타데이터 | {"reason": "update"} |

#### 인덱스
- `partner_id` 인덱스
- `action` 인덱스
- `actor_id` 인덱스
- `created_at` 인덱스

### 7. `saga.saga_states` - 분산 트랜잭션 상태

분산 트랜잭션의 상태를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `saga_id` | uuid | 사가 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `saga_type` | text | 사가 타입 | partner_creation |
| `current_step` | text | 현재 단계 | create_partner |
| `status` | text | 상태 | running, completed, failed |
| `payload` | jsonb | 페이로드 데이터 | {"partner_id": "..."} |
| `compensation_data` | jsonb | 보상 데이터 | {"steps": [...]} |
| `error_message` | text | 오류 메시지 | Database connection failed |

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

### 🔐 API 키 보안
- **키 분리**: 키 ID와 시크릿을 분리하여 보안 강화
- **해시 저장**: 시크릿은 해시로 저장하여 원본 보호
- **스코프 제어**: 세밀한 권한 범위 제어
- **만료 관리**: 키 만료 시간 관리

### 📈 사용량 추적
- **월별 집계**: 월별 사용량 추적 및 과금
- **다차원 메트릭**: 디바이스, 스토리지, API 호출 등 다양한 메트릭
- **비용 계산**: 사용량 기반 비용 자동 계산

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
- **용량 모니터링**: 디스크 사용량 및 테이블 크기 모니터링
- **오류 모니터링**: 데이터베이스 오류 및 예외 모니터링

### 확장성
- **수평 확장**: 읽기 전용 복제본 추가
- **수직 확장**: 서버 리소스 증설
- **샤딩**: 대용량 데이터에 대한 샤딩 고려

---

**문서 버전**: 2.1  
**최종 업데이트**: 2025-09-26  
**작성자**: 한영민민
