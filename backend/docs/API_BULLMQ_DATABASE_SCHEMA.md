# API BullMQ Service - Database Schema

## 개요

api-bullmq 서비스의 데이터베이스 스키마 문서입니다. 큐 관리, 작업 메타데이터, 녹화 예약, 통계 추적까지 포괄적인 작업 큐 시스템을 지원하는 **3개 스키마의 6개 테이블**로 구성되어 있습니다.

## 스키마 구조

### 📁 스키마별 구성

| 스키마 | 목적 | 테이블 수 | 주요 테이블 |
|--------|------|-----------|-------------|
| `queue` | 큐 관리 | 4개 | channels, job_metadata, queue_settings, queue_statistics |
| `recording` | 녹화 관리 | 2개 | recording_reservations, reservation_logs |
| `monitoring` | 모니터링 | - | (향후 확장) |

## 테이블 목록

| 순번 | 스키마 | 테이블명 | 목적 | 주요 관계 |
|------|--------|----------|------|----------|
| 1 | `queue` | `channels` | 채널 정보 | recording_reservations |
| 2 | `queue` | `job_metadata` | 작업 메타데이터 | recording_reservations |
| 3 | `queue` | `queue_settings` | 큐 설정 | 독립 |
| 4 | `queue` | `queue_statistics` | 큐 통계 | 독립 |
| 5 | `recording` | `recording_reservations` | 녹화 예약 | channels, job_metadata, reservation_logs |
| 6 | `recording` | `reservation_logs` | 예약 로그 | recording_reservations |

## 테이블 관계도

```
📁 queue 스키마:
channels (1) ──→ (N) recording_reservations
job_metadata (1) ──→ (N) recording_reservations
queue_settings (독립 테이블)
queue_statistics (독립 테이블)

📁 recording 스키마:
recording_reservations (1) ──→ (N) reservation_logs
```

## 상세 테이블 구조

### 1. `queue.channels` - 채널 정보

녹화 채널의 기본 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `channel_key` | text | 채널 키 | CH-001 |
| `channel_name` | text | 채널 이름 | 로비 카메라 |
| `camera_id` | text | 카메라 ID | CAM-001 |
| `rtsp_url` | text | RTSP URL | rtsp://192.168.1.100:554/stream1 |
| `status` | enum | 채널 상태 | active, inactive, maintenance |
| `max_concurrent_recordings` | integer | 최대 동시 녹화 수 | 3 |
| `storage_path` | text | 저장 경로 | /storage/channel-001 |
| `metadata` | jsonb | 추가 메타데이터 | {"resolution": "1920x1080", "fps": 30} |

#### 인덱스
- `partner_id` 인덱스
- `channel_key` 인덱스
- `status` 인덱스

### 2. `queue.job_metadata` - 작업 메타데이터

BullMQ 작업의 메타데이터를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `job_id` | text | 작업 ID | job_1234567890abcdef |
| `reservation_id` | uuid | 예약 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `job_type` | enum | 작업 타입 | recording, cleanup, upload, notification |
| `queue_name` | text | 큐 이름 | recording-queue |
| `priority` | integer | 우선순위 | 1 |
| `attempts` | integer | 시도 횟수 | 0 |
| `max_attempts` | integer | 최대 시도 횟수 | 3 |
| `delay` | integer | 지연 시간 (ms) | 0 |
| `data` | jsonb | 작업 데이터 | {"channelId": "CH-001", "duration": 3600} |
| `status` | text | 작업 상태 | waiting, active, completed, failed |
| `created_at` | timestamp | 생성 시간 | 2024-01-15 10:30:00 |
| `processed_at` | timestamp | 처리 시간 | 2024-01-15 10:35:00 |
| `failed_at` | timestamp | 실패 시간 | null |
| `error_message` | text | 오류 메시지 | null |

#### 인덱스
- `job_id` 유니크 인덱스
- `reservation_id` 인덱스
- `job_type` 인덱스
- `queue_name` 인덱스
- `status` 인덱스

### 3. `queue.queue_settings` - 큐 설정

BullMQ 큐의 설정을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `queue_name` | text | 큐 이름 | recording-queue |
| `max_concurrency` | integer | 최대 동시 실행 수 | 5 |
| `retry_delay` | integer | 재시도 지연 시간 (ms) | 5000 |
| `max_retries` | integer | 최대 재시도 횟수 | 3 |
| `remove_on_complete` | integer | 완료 후 보관 수 | 100 |
| `remove_on_fail` | integer | 실패 후 보관 수 | 50 |
| `backoff_strategy` | text | 백오프 전략 | exponential |
| `backoff_delay` | integer | 백오프 지연 시간 (ms) | 2000 |
| `is_active` | boolean | 활성 상태 | true |
| `description` | text | 큐 설명 | 녹화 작업 처리 큐 |

#### 인덱스
- `queue_name` 유니크 인덱스
- `is_active` 인덱스

### 4. `queue.queue_statistics` - 큐 통계

BullMQ 큐의 통계 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `queue_name` | text | 큐 이름 | recording-queue |
| `date` | date | 통계 날짜 | 2024-01-15 |
| `total_jobs` | integer | 총 작업 수 | 150 |
| `completed_jobs` | integer | 완료된 작업 수 | 140 |
| `failed_jobs` | integer | 실패한 작업 수 | 8 |
| `waiting_jobs` | integer | 대기 중인 작업 수 | 2 |
| `active_jobs` | integer | 실행 중인 작업 수 | 0 |
| `avg_processing_time` | integer | 평균 처리 시간 (ms) | 30000 |
| `max_processing_time` | integer | 최대 처리 시간 (ms) | 120000 |
| `min_processing_time` | integer | 최소 처리 시간 (ms) | 5000 |
| `throughput_per_hour` | integer | 시간당 처리량 | 10 |

#### 인덱스
- `queue_name + date` 유니크 인덱스
- `queue_name` 인덱스
- `date` 인덱스

### 5. `recording.recording_reservations` - 녹화 예약

녹화 예약 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `channel_key` | text | 채널 키 | CH-001 |
| `reservation_name` | text | 예약 이름 | 정기 녹화 |
| `start_time` | timestamp | 시작 시간 | 2024-01-15 09:00:00 |
| `end_time` | timestamp | 종료 시간 | 2024-01-15 18:00:00 |
| `duration_seconds` | integer | 녹화 시간 (초) | 32400 |
| `status` | enum | 예약 상태 | pending, active, completed, failed, cancelled |
| `priority` | integer | 우선순위 | 1 |
| `storage_path` | text | 저장 경로 | /storage/recording-001 |
| `file_format` | text | 파일 형식 | mp4 |
| `resolution` | text | 해상도 | 1920x1080 |
| `fps` | integer | 프레임 레이트 | 30 |
| `bitrate` | integer | 비트레이트 (kbps) | 2000 |
| `metadata` | jsonb | 추가 메타데이터 | {"quality": "high", "audio": true} |
| `created_by` | uuid | 생성자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `job_id` | text | 작업 ID | job_1234567890abcdef |

#### 인덱스
- `partner_id` 인덱스
- `channel_key` 인덱스
- `status` 인덱스
- `start_time` 인덱스
- `end_time` 인덱스

### 6. `recording.reservation_logs` - 예약 로그

녹화 예약의 상태 변경 로그를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `reservation_id` | uuid | 예약 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `status` | enum | 상태 | pending, active, completed, failed, cancelled |
| `message` | text | 로그 메시지 | 녹화 시작됨 |
| `details` | jsonb | 상세 정보 | {"fileSize": "1.2GB", "duration": "9시간"} |
| `created_at` | timestamp | 생성 시간 | 2024-01-15 09:00:00 |
| `created_by` | uuid | 생성자 ID | 123e4567-e89b-12d3-a456-426614174000 |

#### 인덱스
- `reservation_id` 인덱스
- `status` 인덱스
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

### ⚡ 큐 최적화
- **우선순위**: 작업 우선순위 기반 처리
- **재시도**: 실패한 작업의 자동 재시도
- **백오프**: 지수적 백오프 전략
- **통계**: 실시간 큐 성능 모니터링

### 📹 녹화 관리
- **예약 시스템**: 시간 기반 녹화 예약
- **상태 추적**: 예약 상태의 실시간 추적
- **메타데이터**: 풍부한 녹화 메타데이터
- **로그 관리**: 상세한 예약 로그

## 성능 최적화

### 인덱스 전략
- **복합 인덱스**: 자주 함께 조회되는 컬럼들에 대한 복합 인덱스
- **부분 인덱스**: 특정 조건의 데이터에 대한 부분 인덱스
- **JSON 인덱스**: JSONB 필드에 대한 GIN 인덱스

### 쿼리 최적화
- **파티셔닝**: 대용량 테이블에 대한 파티셔닝 고려
- **캐싱**: 자주 조회되는 설정값에 대한 캐싱
- **연결 풀링**: 데이터베이스 연결 풀 최적화

### 큐 성능
- **배치 처리**: 여러 작업의 배치 처리
- **우선순위 큐**: 중요도에 따른 작업 처리
- **부하 분산**: 여러 워커에 대한 작업 분산

## 운영 가이드

### 백업 전략
- **정기 백업**: 일일/주간 백업 스케줄
- **증분 백업**: 변경된 데이터만 백업
- **복구 테스트**: 정기적인 복구 테스트

### 모니터링
- **성능 모니터링**: 쿼리 성능 및 응답 시간 모니터링
- **큐 모니터링**: 큐 상태 및 처리량 모니터링
- **용량 모니터링**: 디스크 사용량 및 테이블 크기 모니터링

### 확장성
- **수평 확장**: 읽기 전용 복제본 추가
- **수직 확장**: 서버 리소스 증설
- **샤딩**: 대용량 데이터에 대한 샤딩 고려

### 큐 운영
- **워커 관리**: 워커 프로세스 모니터링
- **실패 처리**: 실패한 작업의 재처리
- **용량 관리**: 큐 크기 및 메모리 관리

---

**문서 버전**: 2.1  
**최종 업데이트**: 2025-09-26  
**작성자**: 한영민
