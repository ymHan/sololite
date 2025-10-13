# 📊 Partner Service 데이터베이스 스키마 명세서

## 개요

**데이터베이스:** `partner_service`  
**PostgreSQL 버전:** 16-alpine  
**스키마 개수:** 2개 (partner, audit)  
**테이블 개수:** 5개

---

## 📋 목차

- [스키마 구조](#스키마-구조)
- [Partner 스키마](#partner-스키마)
- [Audit 스키마](#audit-스키마)
- [Enum 정의](#enum-정의)
- [함수 및 프로시저](#함수-및-프로시저)
- [관계도](#관계도)
- [인덱스 전략](#인덱스-전략)

---

## 스키마 구조

```text
partner_service
├── partner (파트너 관리)
│   ├── partners              - 파트너 조직
│   ├── partner_settings      - 파트너 설정
│   ├── partner_permissions   - 파트너 권한
│   └── partner_usage         - 파트너 사용량 (월별)
│
└── audit (감사 로그)
    └── partner_audit_logs    - 파트너 활동 로그
```

---

## Partner 스키마

### 1. partners (파트너 조직) - 메인 테이블 ⭐

**목적:** 외부 파트너 조직 및 API Key 관리

| 컬럼                 | 타입         | Null | 기본값            | 설명                    |
| -------------------- | ------------ | ---- | ----------------- | ----------------------- |
| `id`                 | uuid         | NO   | gen_random_uuid() | 기본키                  |
| `name`               | varchar(255) | NO   | -                 | 파트너 이름             |
| `description`        | text         | YES  | -                 | 파트너 설명             |
| `type`               | enum         | YES  | 'ORGANIZATION'    | 파트너 타입             |
| `status`             | enum         | YES  | 'PENDING'         | 파트너 상태             |
| `contact_email`      | varchar(255) | YES  | -                 | 담당자 이메일           |
| `contact_phone`      | varchar(50)  | YES  | -                 | 담당자 전화번호         |
| `address`            | text         | YES  | -                 | 주소                    |
| `website`            | varchar(255) | YES  | -                 | 웹사이트 URL            |
| `city`               | varchar(100) | YES  | -                 | 도시                    |
| `country`            | varchar(100) | YES  | -                 | 국가                    |
| `api_key`            | char(64)     | NO   | -                 | API Key (UNIQUE)        |
| `api_key_expires_at` | timestamptz  | YES  | -                 | API Key 만료 시간       |
| `is_active`          | boolean      | YES  | true              | 활성화 상태             |
| `created_by`         | uuid         | YES  | -                 | 생성자 ID               |
| `updated_by`         | uuid         | YES  | -                 | 수정자 ID               |
| `created_at`         | timestamptz  | YES  | now()             | 생성 시간               |
| `updated_at`         | timestamptz  | YES  | now()             | 수정 시간               |
| `deleted_at`         | timestamptz  | YES  | -                 | 삭제 시간 (Soft Delete) |

**인덱스:**

- PK: `partners_pkey` (id)
- UNIQUE: `partners_api_key_key` (api_key)
- INDEX: `idx_partners_api_key` (api_key)
- INDEX: `idx_partners_is_active` (is_active)

**특징:**

- ✅ **API Key 기반 인증**: 64자 고유 키
- ✅ **만료 관리**: api_key_expires_at으로 키 갱신 강제
- ✅ **타입별 분류**: ORGANIZATION, INDIVIDUAL, ENTERPRISE 등
- ✅ **승인 프로세스**: PENDING → ACTIVE 워크플로우

---

### 2. partner_settings (파트너 설정)

**목적:** 파트너별 커스텀 설정 관리 (Key-Value)

| 컬럼            | 타입         | Null | 기본값            | 설명           |
| --------------- | ------------ | ---- | ----------------- | -------------- |
| `id`            | uuid         | NO   | gen_random_uuid() | 기본키         |
| `partner_id`    | uuid         | NO   | -                 | 파트너 ID (FK) |
| `setting_key`   | varchar(100) | NO   | -                 | 설정 키        |
| `setting_value` | jsonb        | YES  | -                 | 설정 값 (JSON) |
| `created_at`    | timestamp    | NO   | now()             | 생성 시간      |
| `updated_at`    | timestamp    | NO   | now()             | 수정 시간      |
| `deleted_at`    | timestamp    | YES  | -                 | 삭제 시간      |

**인덱스:**

- PK: `partner_settings_pkey` (id)
- UNIQUE: `UQ_bb3ab9faf806cfc9efed31c021f` (partner_id, setting_key)
- INDEX: `IDX_43e166de56d428d545402567fd` (partner_id)
- INDEX: `IDX_2a978e936b5f229d258051af0c` (setting_key)
- INDEX: `IDX_9cbed12d9341e804fafc70b5ee` (deleted_at)

**Trigger:**

- `trg_partner_settings_update_timestamp`: updated_at 자동 갱신

---

### 3. partner_permissions (파트너 권한)

**목적:** 파트너별 API 접근 권한 관리

| 컬럼             | 타입         | Null | 기본값            | 설명           |
| ---------------- | ------------ | ---- | ----------------- | -------------- |
| `id`             | uuid         | NO   | gen_random_uuid() | 기본키         |
| `partner_id`     | uuid         | NO   | -                 | 파트너 ID (FK) |
| `permission_key` | varchar(100) | NO   | -                 | 권한 키        |
| `is_granted`     | boolean      | NO   | true              | 권한 부여 여부 |
| `created_at`     | timestamp    | NO   | now()             | 생성 시간      |
| `updated_at`     | timestamp    | NO   | now()             | 수정 시간      |
| `deleted_at`     | timestamp    | YES  | -                 | 삭제 시간      |

**인덱스:**

- PK: `partner_permissions_pkey` (id)
- UNIQUE: `UQ_9e2921918e4657121d588ef0738` (partner_id, permission_key)
- INDEX: `IDX_da803e51053e8c7d58ff91dbcc` (partner_id)
- INDEX: `IDX_3e50997c039c3f590e4daa2a2f` (permission_key)
- INDEX: `IDX_db615263e974dd022b60004d6b` (is_granted)
- INDEX: `IDX_27505e6d634c216d4b7f6371ab` (deleted_at)

**Trigger:**

- `trg_partner_permissions_update_timestamp`: updated_at 자동 갱신

**권한 예시:**

- `camera.read` - 카메라 조회
- `camera.stream` - 스트리밍 시작
- `file.upload` - 파일 업로드
- `analytics.read` - 분석 데이터 조회

---

### 4. partner_usage (파트너 사용량)

**목적:** 월별 파트너 리소스 사용량 추적

| 컬럼              | 타입          | Null | 기본값            | 설명                 |
| ----------------- | ------------- | ---- | ----------------- | -------------------- |
| `id`              | uuid          | NO   | gen_random_uuid() | 기본키               |
| `partner_id`      | uuid          | NO   | -                 | 파트너 ID (FK)       |
| `month`           | date          | NO   | -                 | 사용 월 (YYYY-MM-01) |
| `video_count`     | integer       | NO   | 0                 | 비디오 개수          |
| `storage_gb`      | numeric(10,2) | NO   | 0                 | 스토리지 사용량 (GB) |
| `api_calls_count` | integer       | NO   | 0                 | API 호출 횟수        |
| `created_at`      | timestamp     | NO   | now()             | 생성 시간            |
| `updated_at`      | timestamp     | NO   | now()             | 수정 시간            |
| `deleted_at`      | timestamp     | YES  | -                 | 삭제 시간            |

**인덱스:**

- PK: `partner_usage_pkey` (id)
- UNIQUE: `UQ_0ff995465f214c9c4564a3ebd6e` (partner_id, month)
- INDEX: `IDX_0ff995465f214c9c4564a3ebd6` (partner_id, month)
- INDEX: `IDX_0686b547c6026f3827ec6d3965` (partner_id)
- INDEX: `IDX_cfff33b48bf9512b35dbe2d371` (month)
- INDEX: `idx_partner_usage_month` (month)

**Trigger:**

- `trg_partner_usage_update_timestamp`: updated_at 자동 갱신

**특징:**

- ✅ **자동 집계**: `increment_partner_usage()` 함수로 실시간 업데이트
- ✅ **월별 통계**: 파트너별 월 사용량 추적
- ✅ **과금 기반**: video_count, storage_gb, api_calls_count

---

## Audit 스키마

### 1. partner_audit_logs (파트너 활동 로그)

**목적:** 파트너 관련 모든 활동 감사 추적

| 컬럼         | 타입         | Null | 기본값            | 설명                     |
| ------------ | ------------ | ---- | ----------------- | ------------------------ |
| `id`         | uuid         | NO   | gen_random_uuid() | 기본키                   |
| `partner_id` | uuid         | NO   | -                 | 파트너 ID                |
| `action`     | varchar(100) | NO   | -                 | 액션 (CREATE, UPDATE 등) |
| `actor_id`   | uuid         | YES  | -                 | 수행자 ID                |
| `old_values` | jsonb        | YES  | -                 | 변경 전 값               |
| `new_values` | jsonb        | YES  | -                 | 변경 후 값               |
| `ip_address` | inet         | YES  | -                 | IP 주소                  |
| `user_agent` | text         | YES  | -                 | User-Agent               |
| `created_at` | timestamp    | NO   | now()             | 생성 시간                |
| `updated_at` | timestamp    | NO   | now()             | 수정 시간                |
| `deleted_at` | timestamp    | YES  | -                 | 삭제 시간                |

**인덱스:**

- PK: `partner_audit_logs_pkey` (id)
- INDEX: `IDX_aef9f2234ddd53b69b736ff553` (partner_id)
- INDEX: `IDX_90d1ccd6669cfa699e7c57cb1c` (action)
- INDEX: `IDX_8462149656680b5d6fe9e2b85f` (actor_id)
- INDEX: `IDX_d58a7cc76363e70db0814c6d9f` (created_at)

---

## Enum 정의

### partner_type_enum

#### 파트너 조직 유형

| 값             | 설명        |
| -------------- | ----------- |
| `ORGANIZATION` | 기관        |
| `INDIVIDUAL`   | 개인        |
| `ENTERPRISE`   | 기업        |
| `GOVERNMENT`   | 정부 기관   |
| `NON_PROFIT`   | 비영리 단체 |

### partner_status_enum

#### 파트너 승인 상태

| 값          | 설명                  |
| ----------- | --------------------- |
| `PENDING`   | 승인 대기 중          |
| `ACTIVE`    | 활성 - 정상 사용 가능 |
| `INACTIVE`  | 비활성 - 일시 중지    |
| `SUSPENDED` | 정지 - 관리자가 차단  |

---

## 함수 및 프로시저

### 1. increment_partner_usage()

**목적:** 파트너 사용량 실시간 증가 (Upsert)

**파라미터:**

- `partner_id_param` (uuid) - 파트너 ID
- `video_count_inc` (integer) - 비디오 증가량 (default: 0)
- `storage_gb_inc` (numeric) - 스토리지 증가량 GB (default: 0)
- `api_calls_inc` (integer) - API 호출 증가량 (default: 0)

**사용 예시:**

```sql
-- API 호출 1회 증가
SELECT increment_partner_usage(
  '8730421c-c728-4b11-b513-2818c428a919'::uuid,
  0, 0, 1
);

-- 비디오 1개, 스토리지 2.5GB 증가
SELECT increment_partner_usage(
  '8730421c-c728-4b11-b513-2818c428a919'::uuid,
  1, 2.5, 0
);
```

**동작:**

- 해당 월 레코드가 없으면 INSERT
- 있으면 기존 값에 증가분 UPDATE

---

### 2. validate_partner_api_key()

**목적:** API Key 검증 및 파트너 정보 반환

**파라미터:**

- `api_key_param` (character) - 검증할 API Key

**반환:**

- `partner_id` (uuid)
- `partner_name` (varchar)
- `is_active` (boolean)
- `api_key_expires_at` (timestamptz)

**사용 예시:**

```sql
SELECT * FROM validate_partner_api_key('sk_abc123def456...');
```

**검증 조건:**

- ✅ API Key 일치
- ✅ deleted_at IS NULL
- ✅ is_active = TRUE
- ✅ 만료되지 않음 (api_key_expires_at > NOW())

---

## 관계도

```text
┌──────────────────────────┐
│  partner.partners        │
│  ──────────────────────  │
│  • id (PK)               │
│  • api_key (UNIQUE)      │
│  • status                │
│  • is_active             │
└──────────┬───────────────┘
           │
           │ 1:N
           ├───────────────────────────┐
           │                           │
           ▼                           ▼
┌──────────────────────┐   ┌──────────────────────┐
│ partner_settings     │   │ partner_permissions  │
│  ──────────────────  │   │  ──────────────────  │
│  • id (PK)           │   │  • id (PK)           │
│  • partner_id (FK)   │   │  • partner_id (FK)   │
│  • setting_key       │   │  • permission_key    │
│  • setting_value     │   │  • is_granted        │
└──────────────────────┘   └──────────────────────┘
           │
           │ 1:N
           ▼
┌──────────────────────┐
│  partner_usage       │
│  ──────────────────  │
│  • id (PK)           │
│  • partner_id (FK)   │
│  • month (UNIQUE)    │
│  • video_count       │
│  • storage_gb        │
│  • api_calls_count   │
└──────────────────────┘
           │
           │ 1:N
           ▼
┌──────────────────────────┐
│ audit.partner_audit_logs │
│  ──────────────────────  │
│  • id (PK)               │
│  • partner_id (FK)       │
│  • action                │
│  • old_values            │
│  • new_values            │
└──────────────────────────┘
```

---

## 인덱스 전략

### 1. API Key 검증 최적화

- `(api_key)` UNIQUE - 초고속 검증 (B-tree)
- `(is_active)` - 활성 파트너만 필터링

### 2. 설정 조회 최적화

- `(partner_id, setting_key)` UNIQUE - 특정 설정 빠른 조회
- `(setting_key)` - 동일 설정을 가진 파트너 검색

### 3. 권한 체크 최적화

- `(partner_id, permission_key)` UNIQUE - 권한 빠른 검증
- `(is_granted)` - 부여된 권한만 필터링

### 4. 사용량 집계 최적화

- `(partner_id, month)` UNIQUE - 월별 사용량 빠른 조회
- `(month)` - 특정 월 전체 파트너 사용량

---

## 사용 예시

### 1. 파트너 등록

```sql
INSERT INTO partner.partners (
  name, type, contact_email, contact_phone,
  api_key, status, created_by
) VALUES (
  '스카이라이프', 'ENTERPRISE', 'contact@skylife.com', '010-1234-5678',
  'sk_' || encode(gen_random_bytes(32), 'base64'),
  'PENDING', 'admin-uuid'
);
```

### 2. 파트너 승인

```sql
UPDATE partner.partners
SET status = 'ACTIVE',
    updated_by = 'admin-uuid',
    updated_at = NOW()
WHERE id = 'partner-uuid'
  AND status = 'PENDING';

-- 감사 로그 기록
INSERT INTO audit.partner_audit_logs (
  partner_id, action, actor_id, old_values, new_values
) VALUES (
  'partner-uuid', 'APPROVE', 'admin-uuid',
  '{"status": "PENDING"}'::jsonb,
  '{"status": "ACTIVE"}'::jsonb
);
```

### 3. 권한 부여

```sql
INSERT INTO partner.partner_permissions (
  partner_id, permission_key, is_granted
) VALUES
  ('partner-uuid', 'camera.read', true),
  ('partner-uuid', 'camera.stream', true),
  ('partner-uuid', 'file.upload', true);
```

### 4. 사용량 추적

```sql
-- API 호출 시마다 자동 증가
SELECT increment_partner_usage(
  'partner-uuid'::uuid,
  0, 0, 1  -- api_calls_inc = 1
);

-- 월별 사용량 조회
SELECT month, video_count, storage_gb, api_calls_count
FROM partner.partner_usage
WHERE partner_id = 'partner-uuid'
ORDER BY month DESC
LIMIT 12;
```

---

## 성능 최적화

### 1. 파티셔닝 전략 (미래)

```sql
-- 월별 파티셔닝 (사용량)
CREATE TABLE partner.partner_usage_2025_10
  PARTITION OF partner.partner_usage
  FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');

-- 날짜 기반 파티셔닝 (감사 로그)
CREATE TABLE audit.partner_audit_logs_2025_10
  PARTITION OF audit.partner_audit_logs
  FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
```

### 2. 통계 쿼리

```sql
-- Top 10 활성 파트너 (API 호출 기준)
SELECT p.name, pu.api_calls_count
FROM partner.partners p
JOIN partner.partner_usage pu ON p.id = pu.partner_id
WHERE pu.month = DATE_TRUNC('month', CURRENT_DATE)
  AND p.is_active = true
ORDER BY pu.api_calls_count DESC
LIMIT 10;

-- 파트너 타입별 사용량
SELECT type,
       COUNT(*) as partner_count,
       SUM(pu.api_calls_count) as total_api_calls
FROM partner.partners p
LEFT JOIN partner.partner_usage pu
  ON p.id = pu.partner_id
  AND pu.month = DATE_TRUNC('month', CURRENT_DATE)
WHERE p.is_active = true
GROUP BY type;
```

---

## 보안 고려사항

### 1. API Key 관리

```sql
-- API Key 재발급
UPDATE partner.partners
SET api_key = 'sk_' || encode(gen_random_bytes(32), 'base64'),
    api_key_expires_at = NOW() + INTERVAL '1 year',
    updated_at = NOW()
WHERE id = 'partner-uuid';

-- 감사 로그 기록
INSERT INTO audit.partner_audit_logs (
  partner_id, action, actor_id, new_values
) VALUES (
  'partner-uuid', 'API_KEY_REGENERATE', 'admin-uuid',
  '{"reason": "Security update"}'::jsonb
);
```

### 2. 권한 회수

```sql
-- 특정 권한 회수
UPDATE partner.partner_permissions
SET is_granted = false,
    updated_at = NOW()
WHERE partner_id = 'partner-uuid'
  AND permission_key = 'camera.stream';
```

---

## 마이그레이션 가이드

### API Key 만료 정책 추가

```sql
-- 기본 만료 시간 설정 (1년)
UPDATE partner.partners
SET api_key_expires_at = NOW() + INTERVAL '1 year'
WHERE api_key_expires_at IS NULL
  AND is_active = true;
```

### Quota 제한 추가

```sql
-- 설정에 Quota 추가
INSERT INTO partner.partner_settings (
  partner_id, setting_key, setting_value
) VALUES (
  'partner-uuid', 'quota',
  '{
    "video_count_max": 1000,
    "storage_gb_max": 100,
    "api_calls_per_day_max": 10000
  }'::jsonb
);
```

---

**Last Updated:** 2025-10-11  
**Version:** 1.0.0  
**Database Version:** PostgreSQL 16.10
