# 📊 Saga Service 데이터베이스 스키마 명세서

## 개요

**데이터베이스:** `saga_service`  
**PostgreSQL 버전:** 16-alpine  
**스키마 개수:** 1개 (saga)  
**테이블 개수:** 1개

---

## 📋 목차

- [스키마 구조](#스키마-구조)
- [Saga 스키마](#saga-스키마)
- [Enum 정의](#enum-정의)
- [인덱스 전략](#인덱스-전략)
- [사용 예시](#사용-예시)

---

## 스키마 구조

```text
saga_service
└── saga (분산 트랜잭션 관리)
    └── saga_states          - Saga 상태 추적
```

---

## Saga 스키마

### 1. saga_states (Saga 상태) - 중앙 집중식 트랜잭션 관리 ⭐

**목적:** 분산 마이크로서비스 간 트랜잭션 상태 관리 (Saga Pattern)

| 컬럼             | 타입         | Null | 기본값             | 설명                      |
| ---------------- | ------------ | ---- | ------------------ | ------------------------- |
| `id`             | uuid         | NO   | uuid_generate_v4() | 기본키                    |
| `saga_id`        | varchar(255) | NO   | -                  | Saga 고유 식별자 (UNIQUE) |
| `status`         | enum         | NO   | 'pending'          | Saga 상태                 |
| `current_step`   | integer      | NO   | 0                  | 현재 실행 중인 단계       |
| `executed_steps` | text[]       | NO   | '{}'               | 실행 완료된 단계 목록     |
| `data`           | jsonb        | YES  | -                  | Saga 실행 데이터          |
| `error`          | text         | YES  | -                  | 에러 메시지               |
| `metadata`       | jsonb        | YES  | -                  | 추가 메타데이터           |
| `created_at`     | timestamp    | NO   | now()              | 생성 시간                 |
| `updated_at`     | timestamp    | NO   | now()              | 수정 시간                 |
| `deleted_at`     | timestamp    | YES  | -                  | 삭제 시간 (Soft Delete)   |

**인덱스:**

- PK: `saga_states_pkey` (id)
- UNIQUE: `UQ_e084e65f2ebc8f7f0cf3544dc9a` (saga_id)
- INDEX: `IDX_e084e65f2ebc8f7f0cf3544dc9` (saga_id) - UNIQUE
- INDEX: `IDX_c707d2bbf2290a58023d4f9b16` (status)
- INDEX: `IDX_1c1f773901119f0163eab016fb` (created_at)
- INDEX: `idx_saga_states_status_created` (status, created_at)

**Trigger:**

- `update_saga_states_updated_at`: updated_at 자동 갱신

**특징:**

- ✅ **중앙 집중식 관리**: 모든 분산 트랜잭션을 한 곳에서 관리
- ✅ **단계별 추적**: executed_steps 배열로 완료된 단계 기록
- ✅ **보상 트랜잭션**: 실패 시 rollback 가능
- ✅ **재시도 로직**: 상태 기반 재실행

---

## Enum 정의

### saga_states_status_enum

#### Saga 실행 상태

| 값          | 설명                          |
| ----------- | ----------------------------- |
| `pending`   | 대기 중 - 아직 시작되지 않음  |
| `running`   | 실행 중 - Saga 진행 중        |
| `completed` | 완료 - 모든 단계 성공         |
| `failed`    | 실패 - 에러 발생 (보상 필요)  |
| `cancelled` | 취소됨 - 사용자/시스템이 취소 |

---

## 인덱스 전략

### 1. 고성능 조회

- `(saga_id)` UNIQUE - Saga 중복 방지 및 빠른 조회
- `(status)` - 상태별 Saga 검색
- `(status, created_at)` - 상태별 최근 Saga 조회
- `(created_at)` - 시간순 정렬

### 2. 실시간 모니터링

```sql
-- 실행 중인 Saga 조회
SELECT saga_id, current_step, executed_steps,
       (NOW() - created_at) as duration
FROM saga.saga_states
WHERE status = 'running'
ORDER BY created_at DESC;

-- 실패한 Saga 조회 (보상 필요)
SELECT saga_id, error, data, executed_steps
FROM saga.saga_states
WHERE status = 'failed'
  AND deleted_at IS NULL
ORDER BY created_at DESC;
```

---

## 사용 예시

### 1. Saga 시작

```sql
INSERT INTO saga.saga_states (
  saga_id, status, current_step, data
) VALUES (
  'user-registration-001', 'pending', 0,
  '{
    "userId": "user-uuid",
    "email": "user@example.com",
    "steps": ["createUser", "createSession", "sendEmail"]
  }'::jsonb
);
```

### 2. Saga 진행 (단계 완료)

```sql
UPDATE saga.saga_states
SET status = 'running',
    current_step = 1,
    executed_steps = ARRAY['createUser'],
    updated_at = NOW()
WHERE saga_id = 'user-registration-001';
```

### 3. Saga 완료

```sql
UPDATE saga.saga_states
SET status = 'completed',
    current_step = 3,
    executed_steps = ARRAY['createUser', 'createSession', 'sendEmail'],
    updated_at = NOW()
WHERE saga_id = 'user-registration-001';
```

### 4. Saga 실패 및 보상

```sql
-- 실패 기록
UPDATE saga.saga_states
SET status = 'failed',
    error = 'Email service unavailable',
    updated_at = NOW()
WHERE saga_id = 'user-registration-001';

-- 보상 트랜잭션 실행
-- executed_steps를 역순으로 실행하여 롤백
-- ['createUser', 'createSession'] → 역순으로 보상
```

---

## Saga Pattern 예시

### 사용자 등록 Saga

```typescript
// Step 1: Create User (Auth Service)
// Step 2: Create Session (Auth Service)
// Step 3: Send Welcome Email (Notification Service)

// 보상 트랜잭션:
// Compensation 3: Cancel Email (Idempotent)
// Compensation 2: Delete Session
// Compensation 1: Delete User
```

### 파트너 승인 Saga

```typescript
// Step 1: Update Partner Status (Partner Service)
// Step 2: Grant Permissions (Partner Service)
// Step 3: Send Approval Email (Notification Service)
// Step 4: Create Audit Log (Audit Service)

// 보상 트랜잭션:
// Compensation 4: Delete Audit Log
// Compensation 3: Cancel Email
// Compensation 2: Revoke Permissions
// Compensation 1: Revert Partner Status
```

---

## 모니터링 및 정리

### 1. 실패한 Saga 재시도

```sql
-- 3회 미만 재시도한 실패 Saga
SELECT saga_id, error,
       COALESCE((metadata->>'retry_count')::int, 0) as retry_count
FROM saga.saga_states
WHERE status = 'failed'
  AND COALESCE((metadata->>'retry_count')::int, 0) < 3
  AND created_at > NOW() - INTERVAL '1 hour';
```

### 2. 장시간 실행 중인 Saga 알림

```sql
-- 10분 이상 실행 중인 Saga
SELECT saga_id, current_step, executed_steps,
       (NOW() - created_at) as duration
FROM saga.saga_states
WHERE status = 'running'
  AND created_at < NOW() - INTERVAL '10 minutes';
```

### 3. 완료된 Saga 정리 (30일 이상)

```sql
DELETE FROM saga.saga_states
WHERE status IN ('completed', 'cancelled')
  AND created_at < NOW() - INTERVAL '30 days';
```

---

## 성능 최적화

### 1. 파티셔닝 (미래)

```sql
-- 상태별 파티셔닝
CREATE TABLE saga.saga_states_completed
  PARTITION OF saga.saga_states
  FOR VALUES IN ('completed');

CREATE TABLE saga.saga_states_failed
  PARTITION OF saga.saga_states
  FOR VALUES IN ('failed');
```

### 2. 통계 쿼리

```sql
-- 성공률 통계
SELECT
  status,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
FROM saga.saga_states
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY status;

-- 평균 실행 시간
SELECT
  AVG(EXTRACT(EPOCH FROM (updated_at - created_at))) as avg_duration_seconds
FROM saga.saga_states
WHERE status = 'completed'
  AND created_at > NOW() - INTERVAL '24 hours';
```

---

## 보안 고려사항

### 1. 데이터 암호화

- `data` 필드에 민감한 정보 저장 시 암호화 권장
- `error` 필드에 민감한 정보 노출 주의

### 2. 접근 제어

- Saga Service만 이 테이블에 직접 접근
- 다른 서비스는 gRPC API를 통해서만 접근

---

## 트러블슈팅

### 문제: Saga가 'running'에서 멈춤

```sql
-- 타임아웃된 Saga 강제 실패 처리
UPDATE saga.saga_states
SET status = 'failed',
    error = 'Timeout: Saga exceeded maximum execution time',
    updated_at = NOW()
WHERE status = 'running'
  AND created_at < NOW() - INTERVAL '1 hour';
```

### 문제: 중복 Saga 실행

```sql
-- saga_id의 UNIQUE 제약으로 방지됨
-- 재시도 시 새로운 saga_id 생성 필요
```

---

**Last Updated:** 2025-10-11  
**Version:** 1.0.0  
**Database Version:** PostgreSQL 16.10
