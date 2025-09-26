# Saga Service - Database Schema & Management Guide

## 개요

saga_service 데이터베이스는 모든 마이크로서비스의 분산 트랜잭션 상태를 관리하는 중앙 집중식 데이터베이스입니다. **1개 스키마의 1개 테이블**로 구성되어 있으며, Saga 패턴을 구현하여 마이크로서비스 간의 분산 트랜잭션을 안전하고 일관성 있게 처리합니다.

**중앙 집중식 Saga 관리**: 모든 분산 트랜잭션 상태는 `saga.saga_states` 테이블에서 중앙 집중식으로 관리됩니다.

## 스키마 구조

### 📁 스키마별 구성

| 스키마 | 목적 | 테이블 수 | 주요 테이블 |
|--------|------|-----------|-------------|
| `saga` | 분산 트랜잭션 상태 관리 | 1개 | saga_states |

## 테이블 목록

| 순번 | 스키마 | 테이블명 | 목적 | 주요 관계 |
|------|--------|----------|------|----------|
| 1 | `saga` | `saga_states` | 분산 트랜잭션 상태 관리 | 독립 |

## 상세 테이블 구조

### 1. `saga.saga_states` - 분산 트랜잭션 상태

모든 분산 트랜잭션의 상태를 관리하는 중앙 집중식 테이블입니다.

| 컬럼명 | 타입 | 제약조건 | 기본값 | 설명 |
|--------|------|----------|--------|------|
| `id` | `uuid` | PRIMARY KEY | `uuid_generate_v4()` | 고유 식별자 |
| `sagaId` | `varchar` | NOT NULL | - | Saga 식별자 |
| `currentStep` | `integer` | NOT NULL | `0` | 현재 실행 단계 |
| `executedSteps` | `text[]` | NOT NULL | `'{}'` | 실행된 단계 목록 |
| `status` | `saga_states_status_enum` | NOT NULL | `'pending'` | 상태 (pending, running, completed, failed, compensated) |
| `data` | `jsonb` | NULL | - | Saga 데이터 |
| `error` | `text` | NULL | - | 오류 메시지 |
| `metadata` | `jsonb` | NULL | - | 메타데이터 |
| `createdAt` | `timestamp` | NOT NULL | `now()` | 생성 시간 |
| `updatedAt` | `timestamp` | NOT NULL | `now()` | 수정 시간 |
| `deletedAt` | `timestamp` | NULL | - | 삭제 시간 (소프트 삭제) |

## 상태 열거형

### `saga_states_status_enum`

| 값 | 설명 |
|----|------|
| `pending` | 대기 중 |
| `running` | 실행 중 |
| `completed` | 완료 |
| `failed` | 실패 |
| `compensated` | 보상 완료 |

## 인덱스

| 인덱스명 | 컬럼 | 타입 | 설명 |
|----------|------|------|------|
| `PK_saga_states` | `id` | PRIMARY KEY | 기본 키 |
| `IDX_saga_states_sagaId` | `sagaId` | BTREE | Saga ID 검색 |
| `IDX_saga_states_status` | `status` | BTREE | 상태별 검색 |
| `IDX_saga_states_createdAt` | `createdAt` | BTREE | 생성 시간 검색 |

## 중앙 집중식 Saga 관리

### 🎯 설계 원칙

1. **단일 진실의 원천**: 모든 분산 트랜잭션 상태를 하나의 테이블에서 관리
2. **일관성 보장**: 중앙 집중식 관리를 통한 데이터 일관성 보장
3. **확장성**: 새로운 서비스 추가 시에도 동일한 Saga 관리 방식 적용
4. **모니터링**: 모든 트랜잭션 상태를 한 곳에서 모니터링 가능

### 🔄 트랜잭션 단계

1. **Pending**: 트랜잭션 시작, 초기 상태
2. **Running**: 트랜잭션 실행 중
3. **Completed**: 모든 단계 성공적으로 완료
4. **Failed**: 오류 발생, 보상 트랜잭션 필요
5. **Compensated**: 보상 트랜잭션 완료

### 📝 보상 트랜잭션

실패한 트랜잭션의 경우 `executedSteps`를 역순으로 실행하여 보상 트랜잭션을 수행합니다.

```json
{
  "executedSteps": ["create_partner", "send_welcome_email", "create_api_key"],
  "compensationSteps": ["delete_api_key", "delete_welcome_email", "delete_partner"]
}
```

### 상태 전이

```
pending → running → completed
   ↓         ↓
cancelled  failed → compensated
```

## 사용 예시

### 1. Saga 상태 생성

```sql
INSERT INTO saga.saga_states (sagaId, currentStep, status, data)
VALUES ('user-registration-saga-001', 0, 'pending', '{"userId": "123", "email": "user@example.com"}');
```

### 2. Saga 상태 업데이트

```sql
UPDATE saga.saga_states 
SET 
    currentStep = 1,
    executedSteps = ARRAY['validate-user', 'create-profile'],
    status = 'running',
    updatedAt = now()
WHERE sagaId = 'user-registration-saga-001';
```

### 3. Saga 상태 조회

```sql
SELECT 
    sagaId,
    currentStep,
    executedSteps,
    status,
    data,
    createdAt,
    updatedAt
FROM saga.saga_states 
WHERE status IN ('pending', 'running')
ORDER BY createdAt DESC;
```

### 4. 실패한 Saga 조회

```sql
SELECT 
    sagaId,
    error,
    data,
    createdAt
FROM saga.saga_states 
WHERE status = 'failed'
AND createdAt >= NOW() - INTERVAL '1 hour';
```

### 파트너 생성 Saga (TypeScript 예시)

```typescript
// 1. Saga 시작
const saga = await sagaService.createSaga({
  sagaId: 'partner_creation_001',
  steps: [
    'create_partner',
    'send_welcome_email', 
    'create_api_key',
    'setup_permissions'
  ],
  data: {
    partnerName: 'ABC Corp',
    email: 'contact@abc.com'
  }
});

// 2. 단계별 실행
await sagaService.executeStep(saga.id, 'create_partner');
await sagaService.executeStep(saga.id, 'send_welcome_email');
await sagaService.executeStep(saga.id, 'create_api_key');
await sagaService.executeStep(saga.id, 'setup_permissions');

// 3. 완료
await sagaService.completeSaga(saga.id);
```

### 오류 처리 및 보상

```typescript
// 오류 발생 시
try {
  await sagaService.executeStep(saga.id, 'create_api_key');
} catch (error) {
  // 보상 트랜잭션 실행
  await sagaService.compensateSaga(saga.id, error.message);
}
```

## 모니터링 및 관리

### 📊 상태별 통계

```sql
-- 상태별 Saga 수 조회
SELECT 
    status,
    COUNT(*) as count,
    AVG(EXTRACT(EPOCH FROM (updatedAt - createdAt))) as avg_duration_seconds
FROM saga.saga_states 
WHERE deletedAt IS NULL
GROUP BY status;
```

### 🚨 실패한 Saga 모니터링

```sql
-- 실패한 Saga 조회
SELECT 
    sagaId,
    error,
    executedSteps,
    createdAt,
    updatedAt
FROM saga.saga_states 
WHERE status = 'failed' 
AND deletedAt IS NULL
ORDER BY updatedAt DESC;
```

### 🔄 장기 실행 중인 Saga

```sql
-- 30분 이상 실행 중인 Saga 조회
SELECT 
    sagaId,
    currentStep,
    executedSteps,
    createdAt,
    updatedAt
FROM saga.saga_states 
WHERE status = 'running' 
AND updatedAt < NOW() - INTERVAL '30 minutes'
AND deletedAt IS NULL;
```

## 성능 최적화

### 1. 인덱스 활용
- **Saga ID 검색**: `IDX_saga_states_sagaId` 인덱스 활용
- **상태별 필터링**: `IDX_saga_states_status` 인덱스 활용
- **시간 범위 검색**: `IDX_saga_states_createdAt` 인덱스 활용

### 2. 인덱스 전략
- **복합 인덱스**: `(status, createdAt)` - 상태별 시간순 조회
- **부분 인덱스**: `WHERE status = 'running'` - 실행 중인 Saga만 인덱스
- **JSON 인덱스**: `data` 필드에 GIN 인덱스

### 3. 쿼리 최적화
- **페이지네이션**: LIMIT/OFFSET 사용
- **배치 처리**: 대량 데이터 처리 시 배치 단위로 분할
- **정기 정리**: 완료된 오래된 Saga 정리

### 4. 정리 작업
- **완료된 Saga**: 30일 후 자동 아카이빙
- **실패한 Saga**: 7일 후 자동 정리
- **취소된 Saga**: 1일 후 자동 정리

### 5. 모니터링
- **상태별 통계**: 각 상태별 Saga 수 모니터링
- **실행 시간**: Saga 실행 시간 추적
- **실패율**: 실패한 Saga 비율 모니터링

## 보안 고려사항

### 1. 접근 제어
- **읽기 전용**: 대부분의 서비스는 읽기 전용 접근
- **쓰기 권한**: Saga 오케스트레이터만 쓰기 권한
- **감사 로그**: 모든 상태 변경 로그 기록

### 2. 데이터 보호
- **민감 정보**: 민감한 데이터는 암호화 저장
- **접근 로그**: 데이터베이스 접근 로그 기록
- **백업**: 정기적인 데이터 백업

## 운영 가이드

### 백업 전략
- **실시간 백업**: 활성 Saga 상태 실시간 백업
- **정기 백업**: 일일 전체 백업
- **복구 테스트**: 정기적인 복구 테스트

### 모니터링
- **성능 모니터링**: Saga 실행 시간 및 성공률 모니터링
- **오류 모니터링**: 실패한 Saga 및 오류 패턴 분석
- **용량 모니터링**: 테이블 크기 및 성장률 모니터링

### 확장성
- **수평 확장**: 읽기 전용 복제본 추가
- **파티셔닝**: 날짜별 파티셔닝 고려
- **샤딩**: 서비스별 샤딩 고려

### 확장성 고려사항

#### 1. 수평 확장
- **샤딩**: Saga ID 기반 샤딩 고려
- **읽기 복제**: 읽기 전용 복제본 구성
- **로드 밸런싱**: 읽기 요청 분산

#### 2. 수직 확장
- **메모리 증설**: 인덱스 캐시 최적화
- **CPU 증설**: 복잡한 쿼리 처리
- **스토리지**: 대용량 데이터 저장

---

**문서 버전**: 2.2  
**최종 업데이트**: 2025-09-26  
**작성자**: 한영민