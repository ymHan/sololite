# API WZA Monitor Service - Database Schema

## 개요

api-wza-monitor 서비스의 데이터베이스 스키마 문서입니다. Wowza 서버 모니터링, 스트림 상태 추적, 성능 메트릭, 알림 관리까지 포괄적인 모니터링 시스템을 지원하는 **5개 스키마의 9개 테이블**로 구성되어 있습니다.

## 스키마 구조

### 📁 스키마별 구성

| 스키마 | 목적 | 테이블 수 | 주요 테이블 |
|--------|------|-----------|-------------|
| `servers` | 서버 관리 | 1개 | wowza_servers |
| `streams` | 스트림 관리 | 1개 | streams |
| `monitoring` | 모니터링 | 4개 | server_health, stream_health, metrics, monitoring_configs |
| `alerts` | 알림 관리 | 1개 | alerts |
| `audit` | 감사 로그 | 1개 | audit_logs |

## 테이블 목록

| 순번 | 스키마 | 테이블명 | 목적 | 주요 관계 |
|------|--------|----------|------|----------|
| 1 | `servers` | `wowza_servers` | Wowza 서버 정보 | server_health, monitoring_configs, alerts |
| 2 | `streams` | `streams` | 스트림 정보 | stream_health, metrics, alerts |
| 3 | `monitoring` | `server_health` | 서버 상태 | wowza_servers |
| 4 | `monitoring` | `stream_health` | 스트림 상태 | streams |
| 5 | `monitoring` | `metrics` | 성능 메트릭 | wowza_servers, streams |
| 6 | `monitoring` | `monitoring_configs` | 모니터링 설정 | wowza_servers |
| 7 | `alerts` | `alerts` | 알림 관리 | wowza_servers, streams |
| 8 | `audit` | `audit_logs` | 감사 로그 | 독립 |

## 테이블 관계도

```
📁 servers 스키마:
wowza_servers (1) ──→ (N) server_health
wowza_servers (1) ──→ (N) monitoring_configs
wowza_servers (1) ──→ (N) metrics
wowza_servers (1) ──→ (N) alerts

📁 streams 스키마:
streams (1) ──→ (N) stream_health
streams (1) ──→ (N) metrics
streams (1) ──→ (N) alerts

📁 monitoring 스키마:
server_health, stream_health, metrics, monitoring_configs (모니터링 테이블들)

📁 alerts 스키마:
alerts (독립 테이블)

📁 audit 스키마:
audit_logs (독립 테이블)
```

## 상세 테이블 구조

### 1. `servers.wowza_servers` - Wowza 서버 정보

Wowza 미디어 서버의 기본 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `name` | text | 서버 이름 | Wowza Server 01 |
| `host` | text | 호스트 주소 | 192.168.1.100 |
| `port` | integer | 포트 번호 | 8080 |
| `username` | text | 사용자명 | admin |
| `password_hash` | text | 비밀번호 해시 | $2b$10$... |
| `api_endpoint` | text | API 엔드포인트 | http://192.168.1.100:8080/enginemanager |
| `status` | enum | 서버 상태 | online, offline, maintenance, error |
| `is_active` | boolean | 활성 상태 | true |
| `max_streams` | integer | 최대 스트림 수 | 100 |
| `current_streams` | integer | 현재 스트림 수 | 25 |
| `cpu_usage` | numeric(5,2) | CPU 사용률 (%) | 45.5 |
| `memory_usage` | numeric(10,2) | 메모리 사용량 (MB) | 2048.5 |
| `disk_usage` | numeric(10,2) | 디스크 사용량 (GB) | 150.25 |
| `last_health_check` | timestamp | 마지막 헬스 체크 | 2024-01-15 10:30:00 |
| `metadata` | jsonb | 추가 메타데이터 | {"version": "4.8.0", "region": "seoul"} |

#### 인덱스
- `status` 인덱스
- `is_active` 인덱스
- `created_at` 인덱스

### 2. `streams.streams` - 스트림 정보

Wowza 서버의 스트림 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `server_id` | uuid | 서버 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `route_id` | uuid | 라우트 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `stream_name` | text | 스트림 이름 | live_stream_001 |
| `application_name` | text | 애플리케이션 이름 | live |
| `stream_type` | text | 스트림 타입 | live, vod |
| `status` | enum | 스트림 상태 | active, inactive, error, buffering |
| `is_active` | boolean | 활성 상태 | true |
| `source_url` | text | 소스 URL | rtsp://192.168.1.50:554/stream1 |
| `output_url` | text | 출력 URL | rtmp://192.168.1.100:1935/live/stream_001 |
| `resolution` | text | 해상도 | 1920x1080 |
| `fps` | integer | 프레임 레이트 | 30 |
| `bitrate` | integer | 비트레이트 (kbps) | 2000 |
| `codec` | text | 코덱 | h264 |
| `container_format` | text | 컨테이너 형식 | mp4 |
| `current_viewers` | integer | 현재 시청자 수 | 15 |
| `total_viewers` | integer | 총 시청자 수 | 150 |
| `start_time` | timestamp | 시작 시간 | 2024-01-15 09:00:00 |
| `end_time` | timestamp | 종료 시간 | null |
| `metadata` | jsonb | 추가 메타데이터 | {"quality": "high", "audio": true} |

#### 인덱스
- `server_id` 인덱스
- `status` 인덱스
- `created_at` 인덱스
- `route_id` 인덱스

### 3. `monitoring.server_health` - 서버 상태

Wowza 서버의 상태 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `server_id` | uuid | 서버 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `status` | enum | 서버 상태 | online, offline, maintenance, error |
| `cpu_usage` | numeric(5,2) | CPU 사용률 (%) | 45.5 |
| `memory_usage` | numeric(10,2) | 메모리 사용량 (MB) | 2048.5 |
| `disk_usage` | numeric(10,2) | 디스크 사용량 (GB) | 150.25 |
| `network_usage` | numeric(10,2) | 네트워크 사용량 (Mbps) | 25.5 |
| `active_connections` | integer | 활성 연결 수 | 25 |
| `total_connections` | integer | 총 연결 수 | 150 |
| `uptime_seconds` | bigint | 가동 시간 (초) | 86400 |
| `last_check` | timestamp | 마지막 체크 시간 | 2024-01-15 10:30:00 |
| `response_time_ms` | integer | 응답 시간 (ms) | 50 |
| `error_count` | integer | 오류 수 | 2 |
| `warning_count` | integer | 경고 수 | 5 |

#### 인덱스
- `server_id` 인덱스
- `status` 인덱스
- `last_check` 인덱스
- `created_at` 인덱스

### 4. `monitoring.stream_health` - 스트림 상태

스트림의 상태 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `stream_id` | uuid | 스트림 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `status` | enum | 스트림 상태 | active, inactive, error, buffering |
| `viewer_count` | integer | 시청자 수 | 15 |
| `bitrate_actual` | integer | 실제 비트레이트 (kbps) | 1950 |
| `frame_rate_actual` | numeric(5,2) | 실제 프레임 레이트 | 29.97 |
| `packet_loss_rate` | numeric(5,4) | 패킷 손실률 | 0.001 |
| `latency_ms` | integer | 지연 시간 (ms) | 50 |
| `buffer_health` | numeric(5,4) | 버퍼 상태 | 0.95 |
| `dropped_frames` | integer | 드롭된 프레임 수 | 5 |
| `quality_score` | numeric(5,2) | 품질 점수 | 4.8 |
| `last_check` | timestamp | 마지막 체크 시간 | 2024-01-15 10:30:00 |
| `error_count` | integer | 오류 수 | 1 |
| `warning_count` | integer | 경고 수 | 2 |

#### 인덱스
- `stream_id` 인덱스
- `status` 인덱스
- `last_check` 인덱스
- `created_at` 인덱스

### 5. `monitoring.metrics` - 성능 메트릭

서버 및 스트림의 성능 메트릭을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `server_id` | uuid | 서버 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `stream_id` | uuid | 스트림 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `type` | enum | 메트릭 타입 | cpu, memory, bandwidth, latency, frame_rate, bitrate |
| `value` | numeric(15,4) | 메트릭 값 | 45.5 |
| `unit` | text | 단위 | %, MB, Mbps, ms, fps, kbps |
| `timestamp` | timestamp | 메트릭 시간 | 2024-01-15 10:30:00 |
| `threshold_warning` | numeric(15,4) | 경고 임계값 | 80.0 |
| `threshold_critical` | numeric(15,4) | 위험 임계값 | 95.0 |
| `is_alert_triggered` | boolean | 알림 발생 여부 | false |
| `metadata` | jsonb | 추가 메타데이터 | {"source": "wowza_api"} |

#### 인덱스
- `server_id` 인덱스
- `stream_id` 인덱스
- `type` 인덱스
- `timestamp` 인덱스
- `created_at` 인덱스

### 6. `monitoring.monitoring_configs` - 모니터링 설정

모니터링 설정을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `server_id` | uuid | 서버 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `check_interval_seconds` | integer | 체크 간격 (초) | 30 |
| `health_check_enabled` | boolean | 헬스 체크 활성화 | true |
| `metrics_collection_enabled` | boolean | 메트릭 수집 활성화 | true |
| `alert_enabled` | boolean | 알림 활성화 | true |
| `cpu_threshold_warning` | numeric(5,2) | CPU 경고 임계값 (%) | 80.0 |
| `cpu_threshold_critical` | numeric(5,2) | CPU 위험 임계값 (%) | 95.0 |
| `memory_threshold_warning` | numeric(10,2) | 메모리 경고 임계값 (MB) | 8192.0 |
| `memory_threshold_critical` | numeric(10,2) | 메모리 위험 임계값 (MB) | 9216.0 |
| `disk_threshold_warning` | numeric(10,2) | 디스크 경고 임계값 (GB) | 200.0 |
| `disk_threshold_critical` | numeric(10,2) | 디스크 위험 임계값 (GB) | 250.0 |
| `notification_channels` | jsonb | 알림 채널 | ["email", "slack", "webhook"] |
| `metadata` | jsonb | 추가 메타데이터 | {"timezone": "Asia/Seoul"} |

#### 인덱스
- `server_id` 인덱스
- `created_at` 인덱스

### 7. `alerts.alerts` - 알림 관리

시스템 알림을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `server_id` | uuid | 서버 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `stream_id` | uuid | 스트림 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `level` | enum | 알림 레벨 | info, warning, error, critical |
| `title` | text | 알림 제목 | 서버 CPU 사용률 높음 |
| `message` | text | 알림 메시지 | 서버 CPU 사용률이 95%를 초과했습니다 |
| `type` | text | 알림 타입 | cpu_high, memory_low, stream_error |
| `is_resolved` | boolean | 해결 여부 | false |
| `resolved_at` | timestamp | 해결 시간 | null |
| `resolved_by` | uuid | 해결자 ID | null |
| `notification_sent` | boolean | 알림 발송 여부 | true |
| `notification_channels` | jsonb | 알림 채널 | ["email", "slack"] |
| `metadata` | jsonb | 추가 메타데이터 | {"threshold": 95.0, "current": 97.5} |

#### 인덱스
- `server_id` 인덱스
- `stream_id` 인덱스
- `level` 인덱스
- `is_resolved` 인덱스
- `created_at` 인덱스

### 8. `audit.audit_logs` - 감사 로그

시스템의 감사 로그를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `action` | text | 수행된 작업 | server.create, stream.start |
| `resource_type` | text | 리소스 타입 | server, stream, alert |
| `resource_id` | uuid | 리소스 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `actor_id` | uuid | 수행자 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `actor_type` | text | 수행자 타입 | user, system, admin |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `old_values` | jsonb | 변경 전 값 | {"status": "offline"} |
| `new_values` | jsonb | 변경 후 값 | {"status": "online"} |
| `metadata` | jsonb | 추가 메타데이터 | {"reason": "maintenance"} |

#### 인덱스
- `action` 인덱스
- `resource_type + resource_id` 인덱스
- `actor_id` 인덱스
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

### 📊 모니터링 최적화
- **실시간 모니터링**: 실시간 상태 및 성능 추적
- **메트릭 수집**: 다양한 성능 메트릭 수집
- **알림 시스템**: 임계값 기반 알림 발송
- **대시보드**: 실시간 모니터링 대시보드

### 🚨 알림 관리
- **다단계 알림**: 레벨별 알림 관리
- **채널 다양화**: 이메일, 슬랙, 웹훅 등 다양한 알림 채널
- **자동 해결**: 조건 만족 시 자동 해결
- **알림 히스토리**: 알림 이력 추적

## 성능 최적화

### 인덱스 전략
- **복합 인덱스**: 자주 함께 조회되는 컬럼들에 대한 복합 인덱스
- **부분 인덱스**: 특정 조건의 데이터에 대한 부분 인덱스
- **JSON 인덱스**: JSONB 필드에 대한 GIN 인덱스

### 쿼리 최적화
- **파티셔닝**: 대용량 테이블에 대한 파티셔닝 고려
- **캐싱**: 자주 조회되는 설정값에 대한 캐싱
- **연결 풀링**: 데이터베이스 연결 풀 최적화

### 모니터링 성능
- **배치 처리**: 메트릭 수집의 배치 처리
- **압축**: 오래된 메트릭 데이터 압축
- **아카이빙**: 오래된 데이터 아카이빙
- **실시간 처리**: 실시간 알림 처리

## 운영 가이드

### 백업 전략
- **정기 백업**: 일일/주간 백업 스케줄
- **증분 백업**: 변경된 데이터만 백업
- **복구 테스트**: 정기적인 복구 테스트

### 모니터링
- **성능 모니터링**: 쿼리 성능 및 응답 시간 모니터링
- **시스템 모니터링**: 서버 및 스트림 상태 모니터링
- **용량 모니터링**: 디스크 사용량 및 테이블 크기 모니터링

### 확장성
- **수평 확장**: 읽기 전용 복제본 추가
- **수직 확장**: 서버 리소스 증설
- **샤딩**: 대용량 데이터에 대한 샤딩 고려

### 모니터링 운영
- **서버 관리**: Wowza 서버 등록, 수정, 삭제
- **스트림 관리**: 스트림 생성, 모니터링, 종료
- **알림 설정**: 임계값 및 알림 채널 설정
- **대시보드**: 실시간 모니터링 대시보드 운영

---

**문서 버전**: 2.1  
**최종 업데이트**: 2025-09-26  
**작성자**: 한영민민
