# API Media Router Service - Database Schema

## 개요

api-media-router 서비스의 데이터베이스 스키마 문서입니다. 미디어 라우팅, 스트림 관리, 성능 모니터링까지 포괄적인 미디어 라우터 시스템을 지원하는 **3개 스키마의 6개 테이블**로 구성되어 있습니다.

## 스키마 구조

### 📁 스키마별 구성

| 스키마 | 목적 | 테이블 수 | 주요 테이블 |
|--------|------|-----------|-------------|
| `routing` | 라우팅 관리 | 1개 | media_routes |
| `media` | 미디어 스트림 | 1개 | media_streams |
| `monitoring` | 모니터링 | 4개 | route_logs, route_metrics, stream_logs, stream_metrics |

## 테이블 목록

| 순번 | 스키마 | 테이블명 | 목적 | 주요 관계 |
|------|--------|----------|------|----------|
| 1 | `routing` | `media_routes` | 미디어 라우트 | media_streams, route_logs, route_metrics |
| 2 | `media` | `media_streams` | 미디어 스트림 | media_routes, stream_logs, stream_metrics |
| 3 | `monitoring` | `route_logs` | 라우트 로그 | media_routes |
| 4 | `monitoring` | `route_metrics` | 라우트 메트릭 | media_routes |
| 5 | `monitoring` | `stream_logs` | 스트림 로그 | media_streams |
| 6 | `monitoring` | `stream_metrics` | 스트림 메트릭 | media_streams |

## 테이블 관계도

```
📁 routing 스키마:
media_routes (1) ──→ (N) media_streams
media_routes (1) ──→ (N) route_logs
media_routes (1) ──→ (N) route_metrics

📁 media 스키마:
media_streams (1) ──→ (N) stream_logs
media_streams (1) ──→ (N) stream_metrics

📁 monitoring 스키마:
route_logs, route_metrics, stream_logs, stream_metrics (모니터링 테이블들)
```

## 상세 테이블 구조

### 1. `routing.media_routes` - 미디어 라우트

미디어 스트림의 라우팅 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `source_camera_id` | uuid | 소스 카메라 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `target_endpoint` | text | 대상 엔드포인트 | https://cdn.example.com/stream |
| `route_name` | text | 라우트 이름 | 로비 카메라 라우트 |
| `type` | enum | 라우트 타입 | hls, dash, webrtc, rtsp |
| `status` | enum | 라우트 상태 | active, inactive, error |
| `priority` | integer | 우선순위 | 1 |
| `bandwidth_limit` | integer | 대역폭 제한 (kbps) | 2000 |
| `quality_settings` | jsonb | 품질 설정 | {"resolution": "1920x1080", "fps": 30} |
| `authentication_required` | boolean | 인증 필요 여부 | true |
| `max_connections` | integer | 최대 연결 수 | 100 |
| `metadata` | jsonb | 추가 메타데이터 | {"region": "seoul", "cdn": "cloudflare"} |
| `created_by` | uuid | 생성자 ID | 123e4567-e89b-12d3-a456-426614174000 |

#### 인덱스
- `source_camera_id` 인덱스
- `status` 인덱스
- `type` 인덱스
- `created_at` 인덱스

### 2. `media.media_streams` - 미디어 스트림

미디어 스트림의 상세 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `camera_id` | uuid | 카메라 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `route_id` | uuid | 라우트 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `stream_key` | text | 스트림 키 | stream_1234567890abcdef |
| `stream_name` | text | 스트림 이름 | 로비 라이브 스트림 |
| `type` | enum | 스트림 타입 | live, recorded, vod |
| `status` | enum | 스트림 상태 | active, inactive, buffering, error |
| `resolution` | text | 해상도 | 1920x1080 |
| `fps` | integer | 프레임 레이트 | 30 |
| `bitrate` | integer | 비트레이트 (kbps) | 2000 |
| `codec` | text | 코덱 | h264 |
| `container_format` | text | 컨테이너 형식 | mp4 |
| `duration` | integer | 지속 시간 (초) | 3600 |
| `file_size` | bigint | 파일 크기 (bytes) | 1073741824 |
| `storage_path` | text | 저장 경로 | /storage/streams/stream_001 |
| `metadata` | jsonb | 추가 메타데이터 | {"quality": "high", "audio": true} |

#### 인덱스
- `camera_id` 인덱스
- `route_id` 인덱스
- `status` 인덱스
- `type` 인덱스
- `created_at` 인덱스

### 3. `monitoring.route_logs` - 라우트 로그

미디어 라우트의 로그를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `route_id` | uuid | 라우트 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `level` | enum | 로그 레벨 | info, warn, error, debug |
| `message` | text | 로그 메시지 | 라우트 연결 성공 |
| `details` | jsonb | 상세 정보 | {"responseTime": 150, "statusCode": 200} |
| `timestamp` | timestamp | 로그 시간 | 2024-01-15 10:30:00 |
| `source` | text | 로그 소스 | media-router |
| `correlation_id` | text | 상관관계 ID | req_1234567890abcdef |

#### 인덱스
- `route_id` 인덱스
- `level` 인덱스
- `timestamp` 인덱스

### 4. `monitoring.route_metrics` - 라우트 메트릭

미디어 라우트의 성능 메트릭을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `route_id` | uuid | 라우트 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `timestamp` | timestamp | 메트릭 시간 | 2024-01-15 10:30:00 |
| `active_connections` | integer | 활성 연결 수 | 25 |
| `total_connections` | integer | 총 연결 수 | 150 |
| `bandwidth_usage` | integer | 대역폭 사용량 (kbps) | 1800 |
| `packet_loss_rate` | numeric(5,4) | 패킷 손실률 | 0.001 |
| `latency_ms` | integer | 지연 시간 (ms) | 50 |
| `throughput_mbps` | numeric(10,2) | 처리량 (Mbps) | 2.5 |
| `error_count` | integer | 오류 수 | 2 |
| `success_rate` | numeric(5,4) | 성공률 | 0.998 |

#### 인덱스
- `route_id` 인덱스
- `timestamp` 인덱스

### 5. `monitoring.stream_logs` - 스트림 로그

미디어 스트림의 로그를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `stream_id` | uuid | 스트림 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `level` | enum | 로그 레벨 | info, warn, error, debug |
| `message` | text | 로그 메시지 | 스트림 시작됨 |
| `details` | jsonb | 상세 정보 | {"duration": 3600, "fileSize": "1.2GB"} |
| `timestamp` | timestamp | 로그 시간 | 2024-01-15 10:30:00 |
| `source` | text | 로그 소스 | stream-processor |
| `correlation_id` | text | 상관관계 ID | req_1234567890abcdef |

#### 인덱스
- `stream_id` 인덱스
- `level` 인덱스
- `timestamp` 인덱스

### 6. `monitoring.stream_metrics` - 스트림 메트릭

미디어 스트림의 성능 메트릭을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `stream_id` | uuid | 스트림 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `timestamp` | timestamp | 메트릭 시간 | 2024-01-15 10:30:00 |
| `viewer_count` | integer | 시청자 수 | 15 |
| `bitrate_actual` | integer | 실제 비트레이트 (kbps) | 1950 |
| `frame_rate_actual` | numeric(5,2) | 실제 프레임 레이트 | 29.97 |
| `buffer_health` | numeric(5,4) | 버퍼 상태 | 0.95 |
| `dropped_frames` | integer | 드롭된 프레임 수 | 5 |
| `quality_score` | numeric(5,2) | 품질 점수 | 4.8 |
| `cpu_usage` | numeric(5,2) | CPU 사용률 (%) | 25.5 |
| `memory_usage` | numeric(10,2) | 메모리 사용량 (MB) | 512.5 |

#### 인덱스
- `stream_id` 인덱스
- `timestamp` 인덱스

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

### 🎥 미디어 최적화
- **라우팅**: 효율적인 미디어 라우팅
- **품질 관리**: 동적 품질 조정
- **부하 분산**: 트래픽 분산 및 최적화
- **CDN 통합**: CDN과의 원활한 연동

### 📊 실시간 모니터링
- **성능 메트릭**: 실시간 성능 추적
- **로그 관리**: 상세한 로그 기록
- **알림 시스템**: 임계값 기반 알림
- **대시보드**: 실시간 모니터링 대시보드

## 성능 최적화

### 인덱스 전략
- **복합 인덱스**: 자주 함께 조회되는 컬럼들에 대한 복합 인덱스
- **부분 인덱스**: 특정 조건의 데이터에 대한 부분 인덱스
- **JSON 인덱스**: JSONB 필드에 대한 GIN 인덱스

### 쿼리 최적화
- **파티셔닝**: 대용량 테이블에 대한 파티셔닝 고려
- **캐싱**: 자주 조회되는 설정값에 대한 캐싱
- **연결 풀링**: 데이터베이스 연결 풀 최적화

### 미디어 성능
- **스트림 최적화**: 효율적인 스트림 처리
- **압축**: 적절한 압축 알고리즘 사용
- **캐싱**: 미디어 캐싱 전략
- **CDN**: CDN을 통한 전역 배포

## 운영 가이드

### 백업 전략
- **정기 백업**: 일일/주간 백업 스케줄
- **증분 백업**: 변경된 데이터만 백업
- **복구 테스트**: 정기적인 복구 테스트

### 모니터링
- **성능 모니터링**: 쿼리 성능 및 응답 시간 모니터링
- **스트림 모니터링**: 스트림 품질 및 상태 모니터링
- **용량 모니터링**: 디스크 사용량 및 테이블 크기 모니터링

### 확장성
- **수평 확장**: 읽기 전용 복제본 추가
- **수직 확장**: 서버 리소스 증설
- **샤딩**: 대용량 데이터에 대한 샤딩 고려

### 미디어 운영
- **스트림 관리**: 스트림 생성, 수정, 삭제
- **품질 관리**: 동적 품질 조정
- **CDN 관리**: CDN 설정 및 최적화
- **모니터링**: 실시간 스트림 모니터링

---

**문서 버전**: 2.1  
**최종 업데이트**: 2025-09-26  
**작성자**: 한영민민
