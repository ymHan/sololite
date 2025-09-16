# BullMQ Service 데이터베이스 스키마 명세서

## 개요
Solo Lite의 Queue Service는 녹화 예약 관리를 위한 데이터베이스 스키마입니다. BullMQ를 활용한 작업 큐 시스템과 녹화 예약 관리 기능을 제공합니다.

## 확장 기능 (Extensions)
- `pgcrypto`: UUID 생성용
- `btree_gist`: 시간 범위 중복 체크를 위한 GiST 인덱스

## ENUM 타입

### reservation_status
예약 상태를 나타내는 ENUM 타입입니다.

| 값 | 설명 |
|---|---|
| `waiting` | 예약만 등록된 상태 |
| `queued` | 큐에 작업이 들어간 상태 |
| `processing` | 실제 녹화 중 |
| `completed` | 녹화 완료 |
| `failed` | 오류로 실패 |
| `cancelled` | 취소됨 |

## 테이블 명세

### 1. channels
채널 단위로 예약을 관리하는 테이블입니다.

| 컬럼명 | 타입 | 제약조건 | 설명 |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | 채널 PK |
| `partner_id` | UUID | NOT NULL | 소속 파트너 UUID |
| `channel_key` | VARCHAR(100) | NOT NULL, UNIQUE | 채널 고유 키 |
| `name` | VARCHAR(255) | NOT NULL | 채널 이름 (예: "경기장 1번 카메라") |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | 활성화 여부 |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 생성 시각 |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 수정 시각 |
| `deleted_at` | TIMESTAMPTZ | NULL | soft delete 시각 |

**인덱스:**
- `idx_queue_channels_partner_id`: partner_id 컬럼
- `idx_queue_channels_deleted`: deleted_at 컬럼

**트리거:**
- `trg_queue_channels_update`: updated_at 자동 갱신

### 2. recording_reservations
녹화 예약을 관리하는 핵심 테이블입니다.

| 컬럼명 | 타입 | 제약조건 | 설명 |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | 예약 PK |
| `partner_id` | UUID | NOT NULL | 소속 파트너 |
| `channel_key` | VARCHAR(100) | NOT NULL | 채널 키 (FK) |
| `start_time` | TIMESTAMPTZ | NOT NULL | 녹화 시작 시각 |
| `end_time` | TIMESTAMPTZ | NOT NULL | 녹화 종료 시각 |
| `job_id` | VARCHAR(100) | NULL | BullMQ 등 큐 잡 ID |
| `status` | reservation_status | NOT NULL, DEFAULT 'waiting' | 예약 상태 |
| `overlay_required` | BOOLEAN | NOT NULL, DEFAULT false | 오버레이 필요 여부 |
| `cancel_reason` | TEXT | NULL | 취소 사유 (취소 시만) |
| `created_by` | UUID | NULL | 생성 주체 ID |
| `created_by_type` | VARCHAR(20) | NULL | 생성 주체 타입 (user/system 등) |
| `updated_by` | UUID | NULL | 마지막 수정 주체 |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 생성 시각 |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 수정 시각 |
| `deleted_at` | TIMESTAMPTZ | NULL | soft delete 시각 |

**제약조건:**
- `UNIQUE(channel_key, start_time)`: 동일 채널, 동일 시작 시각 예약 불가
- `chk_time_order`: 시작 시간 < 종료 시간
- `no_time_overlap`: 동일 채널 중복 시간 예약 금지 (GiST 인덱스 사용)

**외래키:**
- `fk_queue_reservations_channel_key`: channels.channel_key 참조

**인덱스:**
- `idx_queue_reservations_partner_id`: partner_id 컬럼
- `idx_queue_reservations_status`: status 컬럼
- `idx_queue_reservations_time`: start_time, end_time DESC
- `idx_queue_reservations_job_id_unique`: job_id (UNIQUE, NULL 제외)
- `idx_queue_reservations_partner_status_time`: 복합 인덱스
- `idx_queue_reservations_deleted`: deleted_at 컬럼

**트리거:**
- `trg_queue_reservations_update`: updated_at 자동 갱신
- `trg_queue_log_status_change`: 상태 변경 시 로그 자동 기록
- `trg_update_job_progress`: 작업 진행률 자동 업데이트
- `trg_update_daily_stats`: 일일 통계 자동 업데이트

### 3. reservation_logs
예약 상태 변경 이력을 추적하는 테이블입니다.

| 컬럼명 | 타입 | 제약조건 | 설명 |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | 로그 PK |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 로그 생성 시각 |
| `reservation_id` | UUID | NOT NULL | 예약 FK |
| `status` | reservation_status | NOT NULL | 상태 값 |
| `message` | TEXT | NULL | 상태 변경 메시지 |
| `error_code` | VARCHAR(50) | NULL | 오류 코드 (실패 시) |
| `metadata` | JSONB | NULL | 추가 메타데이터 (JSON) |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 수정 시각 |
| `deleted_at` | TIMESTAMPTZ | NULL | soft delete 시각 |

**인덱스:**
- `idx_queue_logs_reservation_id`: reservation_id 컬럼
- `idx_queue_logs_status`: status 컬럼
- `idx_queue_logs_deleted`: deleted_at 컬럼

**트리거:**
- `trg_queue_res_logs_update`: updated_at 자동 갱신

### 4. queue_settings
BullMQ 큐별 설정을 관리하는 테이블입니다.

| 컬럼명 | 타입 | 제약조건 | 설명 |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | 설정 PK |
| `queue_name` | VARCHAR(100) | NOT NULL, UNIQUE | 큐 이름 (예: 'recording') |
| `max_concurrency` | INTEGER | NOT NULL, DEFAULT 1 | 최대 동시 작업 수 |
| `retry_attempts` | INTEGER | NOT NULL, DEFAULT 3 | 재시도 횟수 |
| `retry_delay_ms` | INTEGER | NOT NULL, DEFAULT 2000 | 재시도 지연 시간 (ms) |
| `remove_on_complete` | INTEGER | NOT NULL, DEFAULT 100 | 완료된 작업 보관 개수 |
| `remove_on_fail` | INTEGER | NOT NULL, DEFAULT 50 | 실패한 작업 보관 개수 |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | 활성화 여부 |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 생성 시각 |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 수정 시각 |
| `deleted_at` | TIMESTAMPTZ | NULL | soft delete 시각 |

**기본 데이터:**
- `recording` 큐 설정이 자동으로 삽입됩니다.

**인덱스:**
- `idx_queue_settings_queue_name`: queue_name 컬럼
- `idx_queue_settings_deleted`: deleted_at 컬럼

**트리거:**
- `trg_queue_settings_update`: updated_at 자동 갱신

### 5. job_metadata
BullMQ 작업의 메타데이터 및 확장 정보를 저장하는 테이블입니다.

| 컬럼명 | 타입 | 제약조건 | 설명 |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | 메타데이터 PK |
| `job_id` | VARCHAR(100) | NOT NULL, UNIQUE | BullMQ Job ID |
| `reservation_id` | UUID | NOT NULL | 예약 FK |
| `queue_name` | VARCHAR(100) | NOT NULL | 큐 이름 |
| `job_type` | VARCHAR(50) | NOT NULL, DEFAULT 'recording' | 작업 타입 |
| `priority` | INTEGER | NOT NULL, DEFAULT 0 | 우선순위 (높을수록 우선) |
| `delay_ms` | INTEGER | NOT NULL, DEFAULT 0 | 지연 시간 (ms) |
| `job_data` | JSONB | NOT NULL, DEFAULT '{}' | 작업 데이터 |
| `progress` | INTEGER | NOT NULL, DEFAULT 0 | 진행률 (0-100) |
| `result_data` | JSONB | NULL | 결과 데이터 |
| `error_data` | JSONB | NULL | 오류 데이터 |
| `started_at` | TIMESTAMPTZ | NULL | 시작 시각 |
| `completed_at` | TIMESTAMPTZ | NULL | 완료 시각 |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 생성 시각 |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 수정 시각 |
| `deleted_at` | TIMESTAMPTZ | NULL | soft delete 시각 |

**외래키:**
- `fk_job_metadata_reservation_id`: recording_reservations.id 참조

**인덱스:**
- `idx_job_metadata_job_id`: job_id 컬럼
- `idx_job_metadata_reservation_id`: reservation_id 컬럼
- `idx_job_metadata_queue_name`: queue_name 컬럼
- `idx_job_metadata_job_type`: job_type 컬럼
- `idx_job_metadata_priority`: priority DESC
- `idx_job_metadata_deleted`: deleted_at 컬럼

**트리거:**
- `trg_job_metadata_update`: updated_at 자동 갱신

### 6. queue_statistics
큐별 일일 통계를 저장하는 성능 모니터링 테이블입니다.

| 컬럼명 | 타입 | 제약조건 | 설명 |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | 통계 PK |
| `queue_name` | VARCHAR(100) | NOT NULL | 큐 이름 |
| `date` | DATE | NOT NULL, DEFAULT CURRENT_DATE | 통계 날짜 |
| `total_jobs` | INTEGER | NOT NULL, DEFAULT 0 | 총 작업 수 |
| `completed_jobs` | INTEGER | NOT NULL, DEFAULT 0 | 완료된 작업 수 |
| `failed_jobs` | INTEGER | NOT NULL, DEFAULT 0 | 실패한 작업 수 |
| `cancelled_jobs` | INTEGER | NOT NULL, DEFAULT 0 | 취소된 작업 수 |
| `avg_processing_time_ms` | INTEGER | NOT NULL, DEFAULT 0 | 평균 처리 시간 (ms) |
| `max_processing_time_ms` | INTEGER | NOT NULL, DEFAULT 0 | 최대 처리 시간 (ms) |
| `min_processing_time_ms` | INTEGER | NOT NULL, DEFAULT 0 | 최소 처리 시간 (ms) |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 생성 시각 |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 수정 시각 |

**제약조건:**
- `UNIQUE(queue_name, date)`: 큐별 일일 통계 중복 방지

**인덱스:**
- `idx_queue_statistics_queue_date`: queue_name, date DESC
- `idx_queue_statistics_date`: date DESC

**트리거:**
- `trg_queue_statistics_update`: updated_at 자동 갱신

## 함수 및 트리거

### 공통 함수

#### set_updated_at()
모든 테이블의 `updated_at` 컬럼을 자동으로 갱신하는 함수입니다.

### 특화 함수

#### log_reservation_status_change()
예약 상태가 변경될 때 자동으로 로그를 기록하는 함수입니다.

#### update_job_progress()
예약 상태 변경에 따라 작업 진행률을 자동 업데이트하는 함수입니다.

**진행률 매핑:**
- `waiting`: 0%
- `queued`: 10%
- `processing`: 50%
- `completed`: 100%
- `failed`: 0%
- `cancelled`: 0%

#### update_daily_queue_statistics()
예약 상태 변경에 따라 일일 통계를 자동 업데이트하는 함수입니다.

## 주요 특징

1. **Soft Delete**: 모든 테이블에서 `deleted_at` 컬럼을 통한 논리적 삭제 지원
2. **자동 타임스탬프**: `created_at`, `updated_at` 자동 관리
3. **상태 추적**: 예약 상태 변경 이력 자동 기록
4. **중복 방지**: 동일 채널의 시간 중복 예약 방지
5. **성능 모니터링**: 큐별 일일 통계 자동 수집
6. **작업 진행률**: 실시간 작업 진행률 추적
7. **확장성**: JSONB를 활용한 메타데이터 저장

## 관계도

```
channels (1) ←→ (N) recording_reservations (1) ←→ (N) reservation_logs
                    ↓
                job_metadata (1) ←→ (1) recording_reservations
                    ↓
                queue_settings (1) ←→ (N) queue_statistics
```

## 사용 예시

### 예약 생성
```sql
INSERT INTO recording_reservations (partner_id, channel_key, start_time, end_time, overlay_required)
VALUES ('partner-uuid', 'channel-1', '2024-01-01 10:00:00+09', '2024-01-01 11:00:00+09', true);
```

### 상태 변경
```sql
UPDATE recording_reservations 
SET status = 'processing', job_id = 'job-123', updated_by = 'user-uuid'
WHERE id = 'reservation-uuid';
```

### 통계 조회
```sql
SELECT queue_name, date, total_jobs, completed_jobs, failed_jobs
FROM queue_statistics 
WHERE date >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY date DESC;
```
