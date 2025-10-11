# 📊 BullMQ Service 데이터베이스 스키마 명세서

## 개요

**데이터베이스:** `bullmq_service`  
**PostgreSQL 버전:** 16-alpine  
**스키마 개수:** 3개 (queue, recording, monitoring)  
**테이블 개수:** 6개

---

## 📋 목차

- [스키마 구조](#스키마-구조)
- [Queue 스키마](#queue-스키마)
- [Recording 스키마](#recording-스키마)
- [Enum 정의](#enum-정의)
- [함수 및 트리거](#함수-및-트리거)
- [관계도](#관계도)
- [사용 예시](#사용-예시)
- [성능 최적화](#성능-최적화)
- [정리 및 유지보수](#정리-및-유지보수)

---

## 스키마 구조

```text
bullmq_service
├── queue (큐 관리)
│   ├── channels          - 채널 정의
│   ├── job_metadata      - 작업 메타데이터
│   ├── queue_settings    - 큐 설정
│   └── queue_statistics  - 큐 통계 (일별)
│
└── recording (녹화 관리)
    ├── recording_reservations - 녹화 예약
    └── reservation_logs       - 예약 상태 로그
```

---

## Queue 스키마

### 1. channels (채널 정의)

**목적:** 파트너별 녹화 채널 관리

| 컬럼          | 타입         | Null | 기본값            | 설명                    |
| ------------- | ------------ | ---- | ----------------- | ----------------------- |
| `id`          | uuid         | NO   | gen_random_uuid() | 기본키                  |
| `partner_id`  | uuid         | NO   | -                 | 파트너 ID               |
| `channel_key` | varchar(100) | NO   | -                 | 채널 키 (UNIQUE)        |
| `name`        | varchar(255) | NO   | -                 | 채널 이름               |
| `is_active`   | boolean      | NO   | true              | 활성화 상태             |
| `created_at`  | timestamptz  | NO   | CURRENT_TIMESTAMP | 생성 시간               |
| `updated_at`  | timestamptz  | NO   | CURRENT_TIMESTAMP | 수정 시간               |
| `deleted_at`  | timestamptz  | YES  | -                 | 삭제 시간 (Soft Delete) |

**인덱스:**

- PK: `channels_pkey` (id)
- UNIQUE: `channels_channel_key_key` (channel_key)
- INDEX: `idx_queue_channels_partner_id` (partner_id)
- INDEX: `idx_queue_channels_deleted` (deleted_at)

**Trigger:**

- `trg_queue_channels_update`: updated_at 자동 갱신

---

### 2. job_metadata (작업 메타데이터)

**목적:** BullMQ 작업의 상세 정보 및 진행 상태 추적

| 컬럼             | 타입         | Null | 기본값            | 설명                     |
| ---------------- | ------------ | ---- | ----------------- | ------------------------ |
| `id`             | uuid         | NO   | gen_random_uuid() | 기본키                   |
| `job_id`         | varchar(100) | NO   | -                 | BullMQ Job ID (UNIQUE)   |
| `reservation_id` | uuid         | NO   | -                 | 예약 ID (FK)             |
| `queue_name`     | varchar(100) | NO   | -                 | 큐 이름                  |
| `job_type`       | varchar(50)  | NO   | 'recording'       | 작업 타입                |
| `priority`       | integer      | NO   | 0                 | 우선순위 (높을수록 먼저) |
| `delay_ms`       | integer      | NO   | 0                 | 지연 시간 (ms)           |
| `job_data`       | jsonb        | NO   | '{}'              | 작업 데이터              |
| `progress`       | integer      | NO   | 0                 | 진행률 (0-100)           |
| `result_data`    | jsonb        | YES  | -                 | 실행 결과                |
| `error_data`     | jsonb        | YES  | -                 | 에러 정보                |
| `started_at`     | timestamptz  | YES  | -                 | 시작 시간                |
| `completed_at`   | timestamptz  | YES  | -                 | 완료 시간                |
| `created_at`     | timestamptz  | NO   | CURRENT_TIMESTAMP | 생성 시간                |
| `updated_at`     | timestamptz  | NO   | CURRENT_TIMESTAMP | 수정 시간                |
| `deleted_at`     | timestamptz  | YES  | -                 | 삭제 시간                |

**인덱스:**

- PK: `job_metadata_pkey` (id)
- UNIQUE: `job_metadata_job_id_key` (job_id)
- INDEX: `idx_job_metadata_job_id` (job_id)
- INDEX: `idx_job_metadata_reservation_id` (reservation_id)
- INDEX: `idx_job_metadata_queue_name` (queue_name)
- INDEX: `idx_job_metadata_job_type` (job_type)
- INDEX: `idx_job_metadata_priority` (priority DESC)
- INDEX: `idx_job_metadata_deleted` (deleted_at)

**외래키:**

- reservation_id → recording.recording_reservations(id) ON DELETE CASCADE

**Trigger:**

- `trg_job_metadata_update`: updated_at 자동 갱신

---

### 3. queue_settings (큐 설정)

**목적:** 큐별 동작 설정 관리

| 컬럼                 | 타입         | Null | 기본값            | 설명              |
| -------------------- | ------------ | ---- | ----------------- | ----------------- |
| `id`                 | uuid         | NO   | gen_random_uuid() | 기본키            |
| `queue_name`         | varchar(100) | NO   | -                 | 큐 이름 (UNIQUE)  |
| `max_concurrency`    | integer      | NO   | 1                 | 최대 동시 실행 수 |
| `retry_attempts`     | integer      | NO   | 3                 | 재시도 횟수       |
| `retry_delay_ms`     | integer      | NO   | 2000              | 재시도 지연 (ms)  |
| `remove_on_complete` | integer      | NO   | 100               | 완료 후 보관 개수 |
| `remove_on_fail`     | integer      | NO   | 50                | 실패 후 보관 개수 |
| `is_active`          | boolean      | NO   | true              | 큐 활성화 상태    |
| `created_at`         | timestamptz  | NO   | CURRENT_TIMESTAMP | 생성 시간         |
| `updated_at`         | timestamptz  | NO   | CURRENT_TIMESTAMP | 수정 시간         |
| `deleted_at`         | timestamptz  | YES  | -                 | 삭제 시간         |

**인덱스:**

- PK: `queue_settings_pkey` (id)
- UNIQUE: `queue_settings_queue_name_key` (queue_name)
- INDEX: `idx_queue_settings_queue_name` (queue_name)
- INDEX: `idx_queue_settings_deleted` (deleted_at)

**Trigger:**

- `trg_queue_settings_update`: updated_at 자동 갱신

---

### 4. queue_statistics (큐 통계)

**목적:** 일별 큐 성능 통계 집계

| 컬럼                     | 타입         | Null | 기본값            | 설명                |
| ------------------------ | ------------ | ---- | ----------------- | ------------------- |
| `id`                     | uuid         | NO   | gen_random_uuid() | 기본키              |
| `queue_name`             | varchar(100) | NO   | -                 | 큐 이름             |
| `date`                   | date         | NO   | CURRENT_DATE      | 통계 날짜           |
| `total_jobs`             | integer      | NO   | 0                 | 총 작업 수          |
| `completed_jobs`         | integer      | NO   | 0                 | 완료 작업 수        |
| `failed_jobs`            | integer      | NO   | 0                 | 실패 작업 수        |
| `cancelled_jobs`         | integer      | NO   | 0                 | 취소 작업 수        |
| `avg_processing_time_ms` | integer      | NO   | 0                 | 평균 처리 시간 (ms) |
| `max_processing_time_ms` | integer      | NO   | 0                 | 최대 처리 시간 (ms) |
| `min_processing_time_ms` | integer      | NO   | 0                 | 최소 처리 시간 (ms) |
| `created_at`             | timestamptz  | NO   | CURRENT_TIMESTAMP | 생성 시간           |
| `updated_at`             | timestamptz  | NO   | CURRENT_TIMESTAMP | 수정 시간           |

**인덱스:**

- PK: `queue_statistics_pkey` (id)
- UNIQUE: `queue_statistics_queue_name_date_key` (queue_name, date)
- INDEX: `idx_queue_statistics_queue_date` (queue_name, date DESC)
- INDEX: `idx_queue_statistics_date` (date DESC)

**Trigger:**

- `trg_queue_statistics_update`: updated_at 자동 갱신

**특징:**

- ✅ **자동 집계**: 트리거로 실시간 업데이트
- ✅ **일별 통계**: 날짜별 성능 추적
- ✅ **성능 모니터링**: 처리 시간 min/max/avg 추적

---

## Recording 스키마

### 1. recording_reservations (녹화 예약)

**목적:** 스케줄된 녹화 작업 관리 및 시간 충돌 방지

| 컬럼               | 타입         | Null | 기본값            | 설명               |
| ------------------ | ------------ | ---- | ----------------- | ------------------ |
| `id`               | uuid         | NO   | gen_random_uuid() | 기본키             |
| `partner_id`       | uuid         | NO   | -                 | 파트너 ID          |
| `channel_key`      | varchar(100) | NO   | -                 | 채널 키 (FK)       |
| `start_time`       | timestamptz  | NO   | -                 | 녹화 시작 시간     |
| `end_time`         | timestamptz  | NO   | -                 | 녹화 종료 시간     |
| `job_id`           | varchar(100) | YES  | -                 | BullMQ Job ID      |
| `status`           | enum         | NO   | 'waiting'         | 예약 상태          |
| `overlay_required` | boolean      | NO   | false             | 오버레이 필요 여부 |
| `cancel_reason`    | text         | YES  | -                 | 취소 사유          |
| `created_by`       | uuid         | YES  | -                 | 생성자 ID          |
| `created_by_type`  | varchar(20)  | YES  | -                 | 생성자 타입        |
| `updated_by`       | uuid         | YES  | -                 | 수정자 ID          |
| `created_at`       | timestamptz  | NO   | CURRENT_TIMESTAMP | 생성 시간          |
| `updated_at`       | timestamptz  | NO   | CURRENT_TIMESTAMP | 수정 시간          |
| `deleted_at`       | timestamptz  | YES  | -                 | 삭제 시간          |

**인덱스:**

- PK: `recording_reservations_pkey` (id)
- UNIQUE: `recording_reservations_channel_key_start_time_key` (channel_key, start_time)
- UNIQUE: `idx_queue_reservations_job_id_unique` (job_id) WHERE job_id IS NOT NULL
- EXCLUDE: `no_time_overlap` (channel_key, tstzrange(start_time, end_time)) - 시간 중복 방지
- INDEX: `idx_queue_reservations_partner_id` (partner_id)
- INDEX: `idx_queue_reservations_status` (status)
- INDEX: `idx_queue_reservations_time` (start_time DESC, end_time DESC)
- INDEX: `idx_queue_reservations_partner_status_time` (partner_id, status, start_time DESC)
- INDEX: `idx_queue_reservations_deleted` (deleted_at)

**제약조건:**

- CHECK: `chk_time_order` (start_time < end_time)

**외래키:**

- channel_key → queue.channels(channel_key) ON DELETE CASCADE

**Trigger:**

- `trg_queue_reservations_update`: updated_at 자동 갱신
- `trg_queue_log_status_change`: 상태 변경 시 로그 자동 생성
- `trg_update_daily_stats`: 통계 자동 업데이트
- `trg_update_job_progress`: job_metadata 진행률 자동 업데이트

**특징:**

- ✅ **시간 중복 방지**: EXCLUDE USING gist로 동일 채널 시간 중복 차단
- ✅ **자동 로깅**: 상태 변경 시 자동으로 reservation_logs에 기록
- ✅ **통계 집계**: 완료/실패 시 queue_statistics 자동 업데이트

---

### 2. reservation_logs (예약 상태 로그)

**목적:** 예약 상태 변경 이력 추적

| 컬럼             | 타입        | Null | 기본값            | 설명            |
| ---------------- | ----------- | ---- | ----------------- | --------------- |
| `id`             | uuid        | NO   | gen_random_uuid() | 기본키          |
| `reservation_id` | uuid        | NO   | -                 | 예약 ID (FK)    |
| `status`         | enum        | NO   | -                 | 변경된 상태     |
| `message`        | text        | YES  | -                 | 상태 메시지     |
| `error_code`     | varchar(50) | YES  | -                 | 에러 코드       |
| `metadata`       | jsonb       | YES  | -                 | 추가 메타데이터 |
| `created_at`     | timestamptz | NO   | CURRENT_TIMESTAMP | 생성 시간       |
| `updated_at`     | timestamptz | NO   | CURRENT_TIMESTAMP | 수정 시간       |
| `deleted_at`     | timestamptz | YES  | -                 | 삭제 시간       |

**인덱스:**

- PK: `reservation_logs_pkey` (id)
- INDEX: `idx_queue_logs_reservation_id` (reservation_id)
- INDEX: `idx_queue_logs_status` (status)
- INDEX: `idx_reservation_logs_timeline` (reservation_id, created_at)
- INDEX: `idx_queue_logs_deleted` (deleted_at)

**Trigger:**

- `trg_queue_res_logs_update`: updated_at 자동 갱신

---

## Enum 정의

### reservation_status

#### 녹화 예약 상태

| 값           | 설명                        |
| ------------ | --------------------------- |
| `waiting`    | 대기 중 - 시작 시간 전      |
| `queued`     | 큐에 추가됨 - 실행 대기     |
| `processing` | 처리 중 - 녹화 진행 중      |
| `completed`  | 완료 - 녹화 성공            |
| `failed`     | 실패 - 에러 발생            |
| `cancelled`  | 취소됨 - 사용자/시스템 취소 |

---

## 함수 및 트리거

### 1. log_reservation_status_change()

**목적:** 예약 상태 변경 시 자동으로 로그 생성

**동작:**

```sql
-- recording_reservations의 status가 변경되면
-- reservation_logs에 자동으로 INSERT
-- 메시지: "Status changed from X to Y"
```

---

### 2. update_daily_queue_statistics()

**목적:** 예약 완료/실패 시 일별 통계 자동 업데이트

**동작:**

```sql
-- 예약이 완료/실패/취소되면
-- queue_statistics의 해당 날짜 레코드를 UPSERT
-- total_jobs, completed_jobs, failed_jobs, cancelled_jobs 증가
```

---

### 3. update_job_progress()

**목적:** 예약 상태에 따라 job_metadata의 진행률 자동 업데이트

**동작:**

- `waiting` → progress = 0%
- `queued` → progress = 10%
- `processing` → progress = 50%
- `completed` → progress = 100%
- `failed/cancelled` → progress = 0%

---

## 관계도

```text
┌──────────────────────┐
│  queue.channels      │
│  ──────────────────  │
│  • id (PK)           │
│  • channel_key (UK)  │
│  • partner_id        │
└──────────┬───────────┘
           │
           │ 1:N
           ▼
┌──────────────────────────────┐
│ recording.recording_         │
│   reservations               │
│  ──────────────────────────  │
│  • id (PK)                   │
│  • channel_key (FK)          │
│  • start_time, end_time      │
│  • job_id                    │
│  • status                    │
│  • EXCLUDE (시간 중복 방지)  │
└──────────┬───────────────────┘
           │
           │ 1:N            1:N
           ├─────────┬──────────┐
           ▼         ▼          ▼
┌───────────────┐ ┌─────────────────┐
│ job_metadata  │ │ reservation_logs│
│  ───────────  │ │  ─────────────  │
│  • job_id(UK) │ │  • status       │
│  • progress   │ │  • message      │
│  • result     │ │  • created_at   │
└───────────────┘ └─────────────────┘
           │
           │ Auto Update
           ▼
┌──────────────────────┐
│ queue_statistics     │
│  ──────────────────  │
│  • queue_name, date  │
│  • total_jobs        │
│  • completed_jobs    │
│  • avg_time_ms       │
└──────────────────────┘
```

---

## 사용 예시

### 1. 녹화 예약 생성

```sql
-- 1. 채널 등록 (최초 1회)
INSERT INTO queue.channels (partner_id, channel_key, name)
VALUES ('partner-uuid', 'SKYLIFE-CH01', '스카이라이프 채널 1');

-- 2. 녹화 예약
INSERT INTO recording.recording_reservations (
  partner_id, channel_key, start_time, end_time,
  status, created_by
) VALUES (
  'partner-uuid', 'SKYLIFE-CH01',
  '2025-10-12 14:00:00+09', '2025-10-12 16:00:00+09',
  'waiting', 'user-uuid'
);
```

### 2. 작업 메타데이터 생성

```sql
INSERT INTO queue.job_metadata (
  job_id, reservation_id, queue_name, job_type, priority, job_data
) VALUES (
  'job-12345', 'reservation-uuid', 'recording', 'recording',
  5, '{"quality": "HD", "codec": "H264"}'::jsonb
);
```

### 3. 시간 충돌 확인

```sql
-- EXCLUDE 제약으로 자동 방지됨
-- 동일 채널의 시간이 겹치면 에러 발생
INSERT INTO recording.recording_reservations (
  partner_id, channel_key, start_time, end_time
) VALUES (
  'partner-uuid', 'SKYLIFE-CH01',
  '2025-10-12 15:00:00+09',  -- 기존 14:00-16:00과 겹침
  '2025-10-12 17:00:00+09'
);
-- ERROR: conflicting key value violates exclusion constraint
```

---

## 성능 최적화

### 1. 파티셔닝 전략

```sql
-- 월별 파티셔닝 (예약)
CREATE TABLE recording.recording_reservations_2025_10
  PARTITION OF recording.recording_reservations
  FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');

-- 날짜별 파티셔닝 (통계)
CREATE TABLE queue.queue_statistics_2025
  PARTITION OF queue.queue_statistics
  FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
```

### 2. 통계 쿼리

```sql
-- 채널별 녹화 시간 통계
SELECT channel_key,
       COUNT(*) as total_reservations,
       SUM(EXTRACT(EPOCH FROM (end_time - start_time))/3600) as total_hours
FROM recording.recording_reservations
WHERE status = 'completed'
  AND created_at > NOW() - INTERVAL '30 days'
GROUP BY channel_key
ORDER BY total_hours DESC;

-- 큐 성능 추세
SELECT date, queue_name,
       completed_jobs, failed_jobs,
       ROUND(completed_jobs * 100.0 / NULLIF(total_jobs, 0), 2) as success_rate
FROM queue.queue_statistics
WHERE queue_name = 'recording'
  AND date > CURRENT_DATE - INTERVAL '7 days'
ORDER BY date DESC;
```

---

## 정리 및 유지보수

### 1. 완료된 예약 정리 (30일 이상)

```sql
DELETE FROM recording.recording_reservations
WHERE status IN ('completed', 'cancelled')
  AND created_at < NOW() - INTERVAL '30 days';
```

### 2. 오래된 로그 정리 (90일 이상)

```sql
DELETE FROM recording.reservation_logs
WHERE created_at < NOW() - INTERVAL '90 days';
```

---

**Last Updated:** 2025-10-11  
**Version:** 1.0.0  
**Database Version:** PostgreSQL 16.10
