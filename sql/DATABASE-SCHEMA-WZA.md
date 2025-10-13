# 📊 WZA Monitor Service 데이터베이스 스키마 명세서

## 개요

**데이터베이스:** `wza_monitor_service`  
**PostgreSQL 버전:** 16-alpine  
**스키마 개수:** 1개 (wza_monitor_service)  
**테이블 개수:** 8개 (+ legacy tables)

---

## 📋 목차

- [스키마 구조](#스키마-구조)
- [WZA Monitor 스키마](#wza-monitor-스키마)
- [Legacy 테이블](#legacy-테이블)
- [Enum 정의](#enum-정의)
- [함수 및 트리거](#함수-및-트리거)
- [관계도](#관계도)

---

## 스키마 구조

```text
wza_monitor_service
└── wza_monitor_service (Wowza 모니터링)
    ├── wowza_servers      - Wowza 서버 목록
    ├── streams            - 스트림 목록
    ├── server_health      - 서버 상태 체크
    ├── stream_health      - 스트림 상태 체크
    ├── metrics            - 메트릭 수집
    ├── monitoring_configs - 모니터링 설정
    ├── alerts             - 알림 관리
    └── audit_logs         - 감사 로그
```

---

## WZA Monitor 스키마

### 1. wowza_servers (Wowza 서버)

**목적:** Wowza 스트리밍 서버 목록 관리

| 컬럼          | 타입         | Null | 기본값            | 설명            |
| ------------- | ------------ | ---- | ----------------- | --------------- |
| `id`          | uuid         | NO   | gen_random_uuid() | 기본키          |
| `name`        | varchar(255) | NO   | -                 | 서버 이름       |
| `host`        | varchar(255) | NO   | -                 | 서버 호스트     |
| `port`        | integer      | NO   | 8087              | API 포트        |
| `username`    | varchar(100) | YES  | -                 | 관리자 아이디   |
| `password`    | varchar(255) | YES  | -                 | 관리자 비밀번호 |
| `status`      | enum         | NO   | 'online'          | 서버 상태       |
| `version`     | varchar(50)  | YES  | -                 | Wowza 버전      |
| `description` | text         | YES  | -                 | 서버 설명       |
| `metadata`    | jsonb        | YES  | -                 | 추가 메타데이터 |
| `created_at`  | timestamptz  | NO   | now()             | 생성 시간       |
| `updated_at`  | timestamptz  | NO   | now()             | 수정 시간       |
| `deleted_at`  | timestamptz  | YES  | -                 | 삭제 시간       |

**특징:**

- ✅ **다중 서버 지원**: 여러 Wowza 서버 관리
- ✅ **상태 추적**: online, offline, maintenance, error
- ✅ **버전 관리**: Wowza 버전별 기능 지원

---

### 2. streams (스트림)

**목적:** 스트림 목록 및 설정 관리

| 컬럼         | 타입         | Null | 기본값            | 설명               |
| ------------ | ------------ | ---- | ----------------- | ------------------ |
| `id`         | uuid         | NO   | gen_random_uuid() | 기본키             |
| `server_id`  | uuid         | NO   | -                 | Wowza 서버 ID (FK) |
| `name`       | varchar(255) | NO   | -                 | 스트림 이름        |
| `stream_key` | varchar(255) | NO   | -                 | 스트림 키 (UNIQUE) |
| `status`     | enum         | NO   | 'inactive'        | 스트림 상태        |
| `source_url` | varchar(500) | YES  | -                 | 소스 URL           |
| `output_url` | varchar(500) | YES  | -                 | 출력 URL           |
| `metadata`   | jsonb        | YES  | -                 | 메타데이터         |
| `created_at` | timestamptz  | NO   | now()             | 생성 시간          |
| `updated_at` | timestamptz  | NO   | now()             | 수정 시간          |
| `deleted_at` | timestamptz  | YES  | -                 | 삭제 시간          |

**외래키:**

- server_id → wowza_servers(id) ON DELETE CASCADE

---

### 3. server_health (서버 상태)

**목적:** Wowza 서버 헬스 체크 기록

| 컬럼                   | 타입         | Null | 기본값            | 설명               |
| ---------------------- | ------------ | ---- | ----------------- | ------------------ |
| `id`                   | uuid         | NO   | gen_random_uuid() | 기본키             |
| `server_id`            | uuid         | NO   | -                 | Wowza 서버 ID (FK) |
| `status`               | enum         | NO   | -                 | 체크 결과 상태     |
| `response_time_ms`     | integer      | YES  | -                 | 응답 시간 (ms)     |
| `cpu_usage_percent`    | numeric(5,2) | YES  | -                 | CPU 사용률 (%)     |
| `memory_usage_percent` | numeric(5,2) | YES  | -                 | 메모리 사용률 (%)  |
| `disk_usage_percent`   | numeric(5,2) | YES  | -                 | 디스크 사용률 (%)  |
| `active_connections`   | integer      | YES  | -                 | 활성 연결 수       |
| `error_message`        | text         | YES  | -                 | 에러 메시지        |
| `checked_at`           | timestamptz  | NO   | now()             | 체크 시간          |
| `created_at`           | timestamptz  | NO   | now()             | 생성 시간          |

**외래키:**

- server_id → wowza_servers(id) ON DELETE CASCADE

---

### 4. stream_health (스트림 상태)

**목적:** 스트림 헬스 체크 기록

| 컬럼            | 타입         | Null | 기본값            | 설명                |
| --------------- | ------------ | ---- | ----------------- | ------------------- |
| `id`            | uuid         | NO   | gen_random_uuid() | 기본키              |
| `stream_id`     | uuid         | NO   | -                 | 스트림 ID (FK)      |
| `status`        | enum         | NO   | -                 | 체크 결과 상태      |
| `bitrate_kbps`  | integer      | YES  | -                 | 비트레이트 (kbps)   |
| `frame_rate`    | numeric(5,2) | YES  | -                 | 프레임 레이트 (fps) |
| `viewer_count`  | integer      | YES  | -                 | 시청자 수           |
| `buffer_health` | numeric(5,2) | YES  | -                 | 버퍼 상태 (%)       |
| `error_message` | text         | YES  | -                 | 에러 메시지         |
| `checked_at`    | timestamptz  | NO   | now()             | 체크 시간           |
| `created_at`    | timestamptz  | NO   | now()             | 생성 시간           |

**외래키:**

- stream_id → streams(id) ON DELETE CASCADE

---

### 5. metrics (메트릭)

**목적:** 시계열 메트릭 데이터 수집

| 컬럼           | 타입          | Null | 기본값            | 설명        |
| -------------- | ------------- | ---- | ----------------- | ----------- |
| `id`           | uuid          | NO   | gen_random_uuid() | 기본키      |
| `server_id`    | uuid          | YES  | -                 | 서버 ID     |
| `stream_id`    | uuid          | YES  | -                 | 스트림 ID   |
| `metric_type`  | enum          | NO   | -                 | 메트릭 타입 |
| `value`        | numeric(15,2) | NO   | -                 | 메트릭 값   |
| `unit`         | varchar(50)   | YES  | -                 | 단위        |
| `tags`         | jsonb         | YES  | -                 | 태그        |
| `collected_at` | timestamptz   | NO   | now()             | 수집 시간   |
| `created_at`   | timestamptz   | NO   | now()             | 생성 시간   |

**파티셔닝 권장:**

- RANGE 파티셔닝 (collected_at 기준, 월별)

---

### 6. alerts (알림)

**목적:** 임계값 초과 및 장애 알림

| 컬럼              | 타입         | Null | 기본값            | 설명        |
| ----------------- | ------------ | ---- | ----------------- | ----------- |
| `id`              | uuid         | NO   | gen_random_uuid() | 기본키      |
| `server_id`       | uuid         | YES  | -                 | 서버 ID     |
| `stream_id`       | uuid         | YES  | -                 | 스트림 ID   |
| `level`           | enum         | NO   | 'info'            | 알림 레벨   |
| `title`           | varchar(255) | NO   | -                 | 알림 제목   |
| `message`         | text         | NO   | -                 | 알림 메시지 |
| `acknowledged`    | boolean      | NO   | false             | 확인 여부   |
| `acknowledged_by` | uuid         | YES  | -                 | 확인자 ID   |
| `acknowledged_at` | timestamptz  | YES  | -                 | 확인 시간   |
| `resolved`        | boolean      | NO   | false             | 해결 여부   |
| `resolved_at`     | timestamptz  | YES  | -                 | 해결 시간   |
| `created_at`      | timestamptz  | NO   | now()             | 생성 시간   |
| `updated_at`      | timestamptz  | NO   | now()             | 수정 시간   |

**외래키:**

- server_id → wowza_servers(id) ON DELETE CASCADE
- stream_id → streams(id) ON DELETE CASCADE

---

### 7. monitoring_configs (모니터링 설정)

**목적:** 서버/스트림별 모니터링 임계값 설정

| 컬럼                 | 타입        | Null | 기본값            | 설명               |
| -------------------- | ----------- | ---- | ----------------- | ------------------ |
| `id`                 | uuid        | NO   | gen_random_uuid() | 기본키             |
| `server_id`          | uuid        | YES  | -                 | 서버 ID (FK)       |
| `stream_id`          | uuid        | YES  | -                 | 스트림 ID (FK)     |
| `check_interval_sec` | integer     | NO   | 60                | 체크 간격 (초)     |
| `thresholds`         | jsonb       | NO   | '{}'              | 임계값 설정 (JSON) |
| `enabled`            | boolean     | NO   | true              | 활성화 여부        |
| `created_at`         | timestamptz | NO   | now()             | 생성 시간          |
| `updated_at`         | timestamptz | NO   | now()             | 수정 시간          |

**임계값 예시:**

```json
{
  "cpu_max": 80,
  "memory_max": 85,
  "disk_max": 90,
  "response_time_max_ms": 1000,
  "min_bitrate_kbps": 500,
  "min_frame_rate": 24
}
```

---

## Legacy 테이블

**Note:** 다음 테이블들은 기존 레거시 시스템에서 사용되었으며, 향후 제거 예정입니다.

- `public.wowza_node` - 구 Wowza 노드 테이블
- `public.wowza_metric` - 구 메트릭 테이블 (파티션)
- `public.wowza_metric_latest` - 최신 메트릭 캐시
- `public.wowza_app_metric` - 앱별 메트릭
- `public.wowza_node_partner_acl` - 파트너 ACL

**마이그레이션 계획:**

- 데이터를 `wza_monitor_service` 스키마로 이관
- 레거시 테이블은 읽기 전용으로 유지
- 6개월 후 삭제 예정

---

## Enum 정의

### server_status_enum

| 값            | 설명        |
| ------------- | ----------- |
| `online`      | 정상        |
| `offline`     | 오프라인    |
| `maintenance` | 유지보수 중 |
| `error`       | 에러 발생   |

### stream_status_enum

| 값          | 설명        |
| ----------- | ----------- |
| `active`    | 스트리밍 중 |
| `inactive`  | 중지됨      |
| `error`     | 에러 발생   |
| `buffering` | 버퍼링 중   |

### alert_level_enum

| 값         | 설명        |
| ---------- | ----------- |
| `info`     | 정보        |
| `warning`  | 경고        |
| `error`    | 에러        |
| `critical` | 치명적 장애 |

### metric_type_enum

| 값             | 설명          |
| -------------- | ------------- |
| `cpu_usage`    | CPU 사용률    |
| `memory_usage` | 메모리 사용률 |
| `disk_usage`   | 디스크 사용률 |
| `network_in`   | 네트워크 수신 |
| `network_out`  | 네트워크 송신 |
| `connections`  | 연결 수       |
| `bandwidth`    | 대역폭        |
| `latency`      | 지연 시간     |
| `frame_rate`   | 프레임 레이트 |
| `bitrate`      | 비트레이트    |

---

## 함수 및 트리거

### 1. ensure_wowza_metric_partition()

**목적:** 메트릭 테이블 월별 파티션 자동 생성

**파라미터:**

- `p_month` (date) - 파티션 생성할 월

**동작:**

```sql
-- 해당 월의 파티션이 없으면 자동 생성
-- 파티션명: wowza_metric_YYYYMM
-- 범위: YYYY-MM-01 ~ YYYY-MM+1-01
```

---

### 2. fn_upsert_wowza_metric_latest()

**목적:** 최신 메트릭을 캐시 테이블에 자동 업데이트

**동작:**

- `wowza_metric`에 INSERT 발생 시
- `wowza_metric_latest`를 UPSERT하여 최신 값만 유지
- 대시보드 조회 성능 최적화

---

## 관계도

```text
┌───────────────────────┐
│  wowza_servers        │
│  ───────────────────  │
│  • id (PK)            │
│  • host, port         │
│  • status             │
└──────────┬────────────┘
           │
           │ 1:N
           ├─────────────┬──────────────┐
           ▼             ▼              ▼
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│ streams     │  │server_health│  │ metrics     │
│  ─────────  │  │  ─────────  │  │  ─────────  │
│  • server_id│  │  • server_id│  │  • server_id│
│  • stream_key│  │  • status   │  │  • type     │
└──────┬──────┘  │  • cpu, mem │  │  • value    │
       │         └─────────────┘  └─────────────┘
       │ 1:N
       ├─────────────┐
       ▼             ▼
┌─────────────┐  ┌─────────────┐
│stream_health│  │ alerts      │
│  ─────────  │  │  ─────────  │
│  • stream_id│  │  • server_id│
│  • status   │  │  • stream_id│
│  • bitrate  │  │  • level    │
└─────────────┘  └─────────────┘
```

---

## 사용 예시

### 1. Wowza 서버 등록

```sql
INSERT INTO wza_monitor_service.wowza_servers (
  name, host, port, username, password, status
) VALUES (
  'Main Wowza Server', 'wowza1.example.com', 8087,
  'admin', 'password', 'online'
);
```

### 2. 스트림 생성

```sql
INSERT INTO wza_monitor_service.streams (
  server_id, name, stream_key, source_url, status
) VALUES (
  'server-uuid', 'Live Stream 1', 'LIVE-001',
  'rtsp://camera/stream', 'active'
);
```

### 3. 헬스 체크 기록

```sql
INSERT INTO wza_monitor_service.server_health (
  server_id, status, response_time_ms,
  cpu_usage_percent, memory_usage_percent
) VALUES (
  'server-uuid', 'online', 45, 25.5, 68.3
);
```

### 4. 알림 생성

```sql
INSERT INTO wza_monitor_service.alerts (
  server_id, level, title, message
) VALUES (
  'server-uuid', 'warning',
  'High CPU Usage', 'CPU usage exceeded 80%'
);
```

---

## 모니터링 쿼리

### 1. 서버 상태 요약

```sql
SELECT s.name, s.status,
       COUNT(st.id) as stream_count,
       COUNT(st.id) FILTER (WHERE st.status = 'active') as active_streams
FROM wza_monitor_service.wowza_servers s
LEFT JOIN wza_monitor_service.streams st ON s.id = st.server_id
WHERE s.deleted_at IS NULL
GROUP BY s.id, s.name, s.status;
```

### 2. 최근 알림 (미확인)

```sql
SELECT level, title, message, created_at
FROM wza_monitor_service.alerts
WHERE acknowledged = false
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY
  CASE level
    WHEN 'critical' THEN 1
    WHEN 'error' THEN 2
    WHEN 'warning' THEN 3
    ELSE 4
  END,
  created_at DESC;
```

### 3. 평균 응답 시간 (24시간)

```sql
SELECT server_id,
       AVG(response_time_ms) as avg_response_time,
       MAX(response_time_ms) as max_response_time,
       MIN(response_time_ms) as min_response_time
FROM wza_monitor_service.server_health
WHERE checked_at > NOW() - INTERVAL '24 hours'
GROUP BY server_id;
```

---

## 성능 최적화

### 1. 메트릭 파티셔닝

```sql
-- 월별 파티션 생성
SELECT ensure_wowza_metric_partition('2025-10-01'::date);
SELECT ensure_wowza_metric_partition('2025-11-01'::date);
```

### 2. 오래된 데이터 정리

```sql
-- 90일 이상 메트릭 삭제
DELETE FROM wza_monitor_service.metrics
WHERE collected_at < NOW() - INTERVAL '90 days';

-- 30일 이상 헬스 체크 기록 삭제
DELETE FROM wza_monitor_service.server_health
WHERE checked_at < NOW() - INTERVAL '30 days';

DELETE FROM wza_monitor_service.stream_health
WHERE checked_at < NOW() - INTERVAL '30 days';
```

---

## 알림 설정 예시

### CPU 사용률 알림

```sql
INSERT INTO wza_monitor_service.monitoring_configs (
  server_id, check_interval_sec, thresholds
) VALUES (
  'server-uuid', 30,
  '{
    "cpu_warning": 70,
    "cpu_critical": 90,
    "memory_warning": 75,
    "memory_critical": 90,
    "disk_warning": 80,
    "disk_critical": 95
  }'::jsonb
);
```

---

**Last Updated:** 2025-10-11  
**Version:** 1.0.0  
**Database Version:** PostgreSQL 16.10
