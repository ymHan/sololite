# BullMQ Service ERD (Entity Relationship Diagram)

## 데이터베이스 관계도

```mermaid
erDiagram
    channels {
        UUID id PK
        UUID partner_id
        VARCHAR channel_key UK
        VARCHAR name
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        TIMESTAMPTZ deleted_at
    }
    
    recording_reservations {
        UUID id PK
        UUID partner_id
        VARCHAR channel_key FK
        TIMESTAMPTZ start_time
        TIMESTAMPTZ end_time
        VARCHAR job_id UK
        reservation_status status
        BOOLEAN overlay_required
        TEXT cancel_reason
        UUID created_by
        VARCHAR created_by_type
        UUID updated_by
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        TIMESTAMPTZ deleted_at
    }
    
    reservation_logs {
        UUID id PK
        TIMESTAMPTZ created_at
        UUID reservation_id FK
        reservation_status status
        TEXT message
        VARCHAR error_code
        JSONB metadata
        TIMESTAMPTZ updated_at
        TIMESTAMPTZ deleted_at
    }
    
    queue_settings {
        UUID id PK
        VARCHAR queue_name UK
        INTEGER max_concurrency
        INTEGER retry_attempts
        INTEGER retry_delay_ms
        INTEGER remove_on_complete
        INTEGER remove_on_fail
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        TIMESTAMPTZ deleted_at
    }
    
    job_metadata {
        UUID id PK
        VARCHAR job_id UK
        UUID reservation_id FK
        VARCHAR queue_name
        VARCHAR job_type
        INTEGER priority
        INTEGER delay_ms
        JSONB job_data
        INTEGER progress
        JSONB result_data
        JSONB error_data
        TIMESTAMPTZ started_at
        TIMESTAMPTZ completed_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        TIMESTAMPTZ deleted_at
    }
    
    queue_statistics {
        UUID id PK
        VARCHAR queue_name
        DATE date
        INTEGER total_jobs
        INTEGER completed_jobs
        INTEGER failed_jobs
        INTEGER cancelled_jobs
        INTEGER avg_processing_time_ms
        INTEGER max_processing_time_ms
        INTEGER min_processing_time_ms
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
    
    %% 관계 정의
    channels ||--o{ recording_reservations : "channel_key"
    recording_reservations ||--o{ reservation_logs : "reservation_id"
    recording_reservations ||--o| job_metadata : "reservation_id"
    queue_settings ||--o{ queue_statistics : "queue_name"
```

## 테이블 관계 설명

### 1. 핵심 관계 (Core Relationships)

#### channels → recording_reservations (1:N)
- **관계**: `channels.channel_key` → `recording_reservations.channel_key`
- **제약조건**: Foreign Key with CASCADE DELETE
- **설명**: 하나의 채널은 여러 개의 녹화 예약을 가질 수 있습니다.

#### recording_reservations → reservation_logs (1:N)
- **관계**: `recording_reservations.id` → `reservation_logs.reservation_id`
- **설명**: 하나의 예약은 여러 개의 상태 변경 로그를 가질 수 있습니다.

#### recording_reservations → job_metadata (1:1)
- **관계**: `recording_reservations.id` → `job_metadata.reservation_id`
- **제약조건**: Foreign Key with CASCADE DELETE
- **설명**: 하나의 예약은 하나의 작업 메타데이터를 가집니다.

### 2. 설정 및 통계 관계 (Configuration & Statistics)

#### queue_settings → queue_statistics (1:N)
- **관계**: `queue_settings.queue_name` → `queue_statistics.queue_name`
- **설명**: 하나의 큐 설정은 여러 개의 일일 통계를 가질 수 있습니다.

## ENUM 타입

### reservation_status
```
waiting → queued → processing → completed
   ↓         ↓         ↓
cancelled  failed   failed
```

## 주요 특징

### 1. Soft Delete 패턴
모든 테이블에 `deleted_at` 컬럼이 있어 논리적 삭제를 지원합니다.

### 2. 자동 타임스탬프
- `created_at`: 레코드 생성 시 자동 설정
- `updated_at`: 레코드 수정 시 트리거를 통해 자동 갱신

### 3. 상태 추적 시스템
- `recording_reservations.status`: 현재 상태
- `reservation_logs`: 상태 변경 이력 자동 기록

### 4. 작업 큐 통합
- `job_id`: BullMQ 작업 ID 연결
- `job_metadata`: 작업 상세 정보 및 진행률 추적

### 5. 성능 모니터링
- `queue_statistics`: 큐별 일일 통계 자동 수집
- 처리 시간, 성공/실패율 등 성능 지표 제공

## 인덱스 전략

### 1. 조회 최적화
- `partner_id`: 파트너별 조회
- `status`: 상태별 조회
- `start_time`, `end_time`: 시간 범위 조회

### 2. 중복 방지
- `UNIQUE(channel_key, start_time)`: 동일 채널 동시 예약 방지
- `EXCLUDE` 제약조건: 시간 중복 방지

### 3. 성능 모니터링
- 복합 인덱스: `(partner_id, status, start_time)`
- 통계 조회: `(queue_name, date)`

## 트리거 시스템

### 1. 자동 로깅
- 상태 변경 시 `reservation_logs`에 자동 기록

### 2. 진행률 업데이트
- 상태 변경에 따른 `job_metadata.progress` 자동 갱신

### 3. 통계 집계
- 상태 변경 시 `queue_statistics` 자동 업데이트

## 데이터 흐름

```
1. 채널 생성 (channels)
   ↓
2. 녹화 예약 생성 (recording_reservations)
   ↓
3. 작업 큐에 추가 (job_metadata)
   ↓
4. 상태 변경 추적 (reservation_logs)
   ↓
5. 통계 업데이트 (queue_statistics)
```

이 ERD는 Solo Lite의 Queue Service 데이터베이스 구조를 시각적으로 표현하며, 테이블 간의 관계와 데이터 흐름을 명확하게 보여줍니다.
