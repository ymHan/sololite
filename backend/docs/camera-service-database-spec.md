# Camera Service 데이터베이스 명세서

**데이터베이스명**: `camera_service`  
**PostgreSQL 버전**: 16.10  
**생성일**: 2025-10-10  
**총 테이블 수**: 17개 (5개 스키마)

---

## 📑 목차

1. [스키마 개요](#스키마-개요)
2. [camera 스키마](#camera-스키마) - 카메라 관리 (11개 테이블)
3. [auth 스키마](#auth-스키마) - 인증/권한 (2개 테이블)
4. [audit 스키마](#audit-스키마) - 감사 로그 (1개 테이블)
5. [events 스키마](#events-스키마) - 이벤트 (1개 테이블)
6. [monitoring 스키마](#monitoring-스키마) - 모니터링 (2개 테이블)
7. [ER 다이어그램](#er-다이어그램)
8. [인덱스 전략](#인덱스-전략)

---

## 스키마 개요

| 스키마 | 테이블 수 | 용도 | 설명 |
|--------|----------|------|------|
| `camera` | 11 | 핵심 카메라 관리 | 모델, 디바이스, 스트림, 네트워크, API 등 |
| `auth` | 2 | 인증/권한 관리 | 카메라 등록 및 인증 정보 |
| `audit` | 1 | 감사 로그 | 모든 작업에 대한 감사 추적 |
| `events` | 1 | 이벤트 관리 | 디바이스 이벤트 수집 및 처리 |
| `monitoring` | 2 | 모니터링 | 상태 이력 및 헬스체크 |

---

## camera 스키마

카메라 하드웨어 및 스트리밍 관련 핵심 데이터를 관리하는 스키마입니다.

### 1. camera.models

**용도**: 카메라 모델 정보 관리 (제조사, 스펙, 기능 등)

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| vendor | text | NOT NULL | - | 제조사 (예: Dahua, Hikvision) |
| family | text | NOT NULL | - | 제품군 (예: IPC-HFW4841) |
| model_code | text | NOT NULL | - | 모델 코드 (예: DH-IPC-HFW4841T-ZAS) |
| mount | text | NOT NULL | - | 마운트 타입 (dome/bullet/ptz/other) |
| sensor_inches | numeric(4,2) | NOT NULL | - | 센서 크기 (인치) |
| max_resolution | text | NOT NULL | - | 최대 해상도 (예: 3840x2160) |
| max_fps_main | integer | NOT NULL | - | 최대 프레임 레이트 |
| varifocal_range | text | NULL | - | 가변 초점 범위 (예: 2.7-13.5mm) |
| aperture_max | text | NULL | - | 최대 조리개 (예: F1.5) |
| ir_distance_m | integer | NULL | - | IR 거리 (미터) |
| wdr_db | integer | NULL | - | WDR (dB) |
| audio_in_out | text | NULL | - | 오디오 입출력 (예: 1/1) |
| alarm_in_out | text | NULL | - | 알람 입출력 (예: 2/1) |
| sd_max_gb | integer | NULL | - | SD 카드 최대 용량 (GB) |
| protection_ip | text | NULL | - | IP 보호 등급 (예: IP67) |
| protection_ik | text | NULL | - | IK 보호 등급 (예: IK10) |
| poe | boolean | NULL | false | PoE 지원 여부 |
| power_12vdc | boolean | NULL | false | 12V DC 지원 여부 |
| codec_support | text[] | NULL | '{}' | 지원 코덱 배열 |
| onvif_profiles | text[] | NULL | '{}' | ONVIF 프로필 배열 |
| protocols | text[] | NULL | '{}' | 지원 프로토콜 배열 |
| operating_temp | text | NULL | - | 작동 온도 범위 |
| total_bw_mbps | integer | NULL | - | 총 대역폭 (Mbps) |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 (소프트 삭제) |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `vendor`, `family`, `model_code`, `deleted_at`

**제약조건**:
- CHECK: `mount IN ('dome', 'bullet', 'ptz', 'other')`

**참조되는 테이블**:
- `camera.devices` (model_id)
- `camera.firmwares` (model_id)
- `camera.model_api_support` (model_id)
- `camera.model_capabilities` (model_id)

**트리거**:
- `update_models_updated_at`: 수정 시 updated_at 자동 갱신

---

### 2. camera.devices

**용도**: 실제 카메라 디바이스 인스턴스 관리

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| partner_id | uuid | NOT NULL | - | 파트너 ID |
| model_id | uuid | NOT NULL | - | 모델 ID (FK) |
| camera_key | text | NOT NULL | - | 카메라 고유 키 (UNIQUE) |
| name | text | NOT NULL | - | 디바이스 이름 |
| status | text | NOT NULL | - | 상태 (provisioned/active/inactive/maintenance/error) |
| credential_username | text | NULL | - | 인증 사용자명 |
| credential_password | text | NULL | - | 인증 비밀번호 |
| location_label | text | NULL | - | 위치 라벨 |
| latitude | numeric(9,6) | NULL | - | 위도 |
| longitude | numeric(9,6) | NULL | - | 경도 |
| install_height_m | numeric(5,2) | NULL | - | 설치 높이 (미터) |
| orientation_deg | numeric(6,2) | NULL | - | 방향 (도) |
| tags | text[] | NULL | '{}' | 태그 배열 |
| meta | jsonb | NULL | - | 메타데이터 (JSON) |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**인덱스**:
- PRIMARY KEY: `id`
- UNIQUE: `camera_key`
- INDEX: `partner_id`, `model_id`, `status`, `(partner_id, status)`, `deleted_at`

**제약조건**:
- CHECK: `status IN ('provisioned', 'active', 'inactive', 'maintenance', 'error')`

**외래키**:
- `model_id` → `camera.models(id)` ON DELETE CASCADE

**참조되는 테이블**:
- `camera.api_call_logs`
- `camera.camera_sessions`
- `camera.network_interfaces`
- `camera.publish_targets`
- `camera.stream_profiles`
- `events.device_events`
- `monitoring.device_status_history`
- `monitoring.health_checks`

**트리거**:
- `update_devices_updated_at`: 수정 시 updated_at 자동 갱신

---

### 3. camera.model_capabilities

**용도**: 카메라 모델의 기능 및 성능 명세

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| model_id | uuid | NOT NULL | - | 모델 ID (FK) |
| max_resolution_width | integer | NOT NULL | - | 최대 해상도 너비 |
| max_resolution_height | integer | NOT NULL | - | 최대 해상도 높이 |
| max_frame_rate | integer | NOT NULL | - | 최대 프레임 레이트 |
| supported_codecs | text[] | NULL | '{}' | 지원 코덱 |
| supported_protocols | text[] | NULL | '{}' | 지원 프로토콜 |
| has_audio | boolean | NULL | false | 오디오 지원 여부 |
| has_ptz | boolean | NULL | false | PTZ 지원 여부 |
| has_ir | boolean | NULL | false | IR 지원 여부 |
| has_wdr | boolean | NULL | false | WDR 지원 여부 |
| has_ai_detection | boolean | NULL | false | AI 감지 지원 여부 |
| max_channels | integer | NULL | 1 | 최대 채널 수 |
| storage_capacity_gb | integer | NULL | - | 저장 용량 (GB) |
| power_consumption_w | integer | NULL | - | 소비 전력 (W) |
| operating_temperature_min | integer | NULL | - | 최소 작동 온도 (°C) |
| operating_temperature_max | integer | NULL | - | 최대 작동 온도 (°C) |
| ip_rating | text | NULL | - | IP 등급 |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**외래키**:
- `model_id` → `camera.models(id)` ON DELETE CASCADE

---

### 4. camera.firmwares

**용도**: 카메라 펌웨어 버전 관리

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| model_id | uuid | NOT NULL | - | 모델 ID (FK) |
| version | text | NOT NULL | - | 펌웨어 버전 |
| build_number | text | NULL | - | 빌드 번호 |
| release_date | date | NOT NULL | - | 릴리즈 날짜 |
| file_size_bytes | bigint | NOT NULL | - | 파일 크기 (바이트) |
| checksum_md5 | text | NULL | - | MD5 체크섬 |
| checksum_sha256 | text | NULL | - | SHA256 체크섬 |
| download_url | text | NULL | - | 다운로드 URL |
| is_stable | boolean | NULL | true | 안정 버전 여부 |
| is_latest | boolean | NULL | false | 최신 버전 여부 |
| release_notes | text | NULL | - | 릴리즈 노트 |
| compatibility_matrix | jsonb | NULL | - | 호환성 매트릭스 (JSON) |
| installation_instructions | text | NULL | - | 설치 방법 |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**외래키**:
- `model_id` → `camera.models(id)` ON DELETE CASCADE

---

### 5. camera.stream_profiles

**용도**: 스트림 프로파일 설정 (해상도, 코덱, 비트레이트 등)

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| device_id | uuid | NOT NULL | - | 디바이스 ID (FK) |
| profile_name | text | NOT NULL | - | 프로파일 이름 |
| stream_role | text | NOT NULL | - | 스트림 역할 (main/sub1/sub2/sub3) |
| resolution_width | integer | NOT NULL | - | 해상도 너비 |
| resolution_height | integer | NOT NULL | - | 해상도 높이 |
| frame_rate | integer | NOT NULL | - | 프레임 레이트 |
| bitrate_kbps | integer | NOT NULL | - | 비트레이트 (kbps) |
| codec | text | NULL | 'H264' | 코덱 |
| quality_level | text | NULL | 'medium' | 품질 레벨 |
| is_enabled | boolean | NULL | true | 활성화 여부 |
| is_default | boolean | NULL | false | 기본 프로파일 여부 |
| stream_url | text | NULL | - | 스트림 URL |
| rtsp_path | text | NULL | - | RTSP 경로 |
| authentication_required | boolean | NULL | false | 인증 필요 여부 |
| username | text | NULL | - | 사용자명 |
| password | text | NULL | - | 비밀번호 |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `device_id`, `stream_role`, `is_default`, `(device_id, is_default)`

**제약조건**:
- CHECK: `stream_role IN ('main', 'sub1', 'sub2', 'sub3')`

**외래키**:
- `device_id` → `camera.devices(id)` ON DELETE CASCADE

**트리거**:
- `update_stream_profiles_updated_at`: 수정 시 updated_at 자동 갱신

---

### 6. camera.network_interfaces

**용도**: 카메라 네트워크 인터페이스 정보

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| device_id | uuid | NOT NULL | - | 디바이스 ID (FK) |
| interface_name | text | NOT NULL | - | 인터페이스 이름 |
| interface_type | text | NOT NULL | - | 인터페이스 타입 (ethernet/wifi/cellular) |
| ip_address | text | NULL | - | IP 주소 |
| subnet_mask | text | NULL | - | 서브넷 마스크 |
| gateway | text | NULL | - | 게이트웨이 |
| mac_address | text | NULL | - | MAC 주소 |
| is_primary | boolean | NULL | false | 주 인터페이스 여부 |
| is_active | boolean | NULL | true | 활성화 여부 |
| bandwidth_mbps | integer | NULL | - | 대역폭 (Mbps) |
| signal_strength | integer | NULL | - | 신호 강도 |
| connection_quality | text | NULL | - | 연결 품질 |
| last_seen_at | timestamp | NULL | - | 마지막 확인 시간 |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `device_id`, `ip_address`, `is_primary`

**제약조건**:
- CHECK: `interface_type IN ('ethernet', 'wifi', 'cellular')`

**외래키**:
- `device_id` → `camera.devices(id)` ON DELETE CASCADE

**트리거**:
- `update_network_interfaces_updated_at`: 수정 시 updated_at 자동 갱신

---

### 7. camera.publish_targets

**용도**: 스트림 퍼블리싱 대상 설정 (RTMP, RTSP, HLS 등)

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| device_id | uuid | NOT NULL | - | 디바이스 ID (FK) |
| target_name | text | NOT NULL | - | 타겟 이름 |
| protocol | text | NOT NULL | - | 프로토콜 (rtmp/rtsp/hls/dash/webrtc) |
| server_url | text | NOT NULL | - | 서버 URL |
| stream_key | text | NULL | - | 스트림 키 |
| username | text | NULL | - | 사용자명 |
| password | text | NULL | - | 비밀번호 |
| port | integer | NULL | - | 포트 |
| path | text | NULL | - | 경로 |
| is_enabled | boolean | NULL | true | 활성화 여부 |
| is_primary | boolean | NULL | false | 주 타겟 여부 |
| retry_count | integer | NULL | 3 | 재시도 횟수 |
| timeout_seconds | integer | NULL | 30 | 타임아웃 (초) |
| last_connected_at | timestamp | NULL | - | 마지막 연결 시간 |
| connection_status | text | NULL | 'disconnected' | 연결 상태 |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `device_id`, `protocol`, `is_primary`

**제약조건**:
- CHECK: `protocol IN ('rtmp', 'rtsp', 'hls', 'dash', 'webrtc')`

**외래키**:
- `device_id` → `camera.devices(id)` ON DELETE CASCADE

**트리거**:
- `update_publish_targets_updated_at`: 수정 시 updated_at 자동 갱신

---

### 8. camera.camera_sessions

**용도**: 카메라 제어/모니터링 세션 관리

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| session_id | text | NOT NULL | - | 세션 고유 ID (UNIQUE) |
| device_id | uuid | NOT NULL | - | 디바이스 ID (FK) |
| partner_id | uuid | NOT NULL | - | 파트너 ID |
| session_type | varchar(20) | NOT NULL | - | 세션 타입 (control/monitoring/recording/maintenance) |
| session_status | varchar(20) | NOT NULL | 'active' | 세션 상태 (active/paused/terminated/expired) |
| session_start_time | timestamptz | NOT NULL | - | 시작 시간 |
| session_end_time | timestamptz | NULL | - | 종료 시간 |
| last_activity_time | timestamptz | NOT NULL | - | 마지막 활동 시간 |
| connection_info | jsonb | NOT NULL | '{}' | 연결 정보 |
| current_status | jsonb | NOT NULL | '{}' | 현재 상태 정보 |
| current_pan_tilt | jsonb | NOT NULL | '{}' | 현재 팬/틸트 위치 |
| current_zoom_focus | jsonb | NOT NULL | '{}' | 현재 줌/포커스 위치 |
| active_commands | integer | NOT NULL | 0 | 활성 명령 수 |
| total_commands | integer | NOT NULL | 0 | 총 명령 수 |
| error_count | integer | NOT NULL | 0 | 에러 발생 수 |
| quality_score | integer | NULL | - | 세션 품질 점수 (0-100) |
| server_ip | inet | NULL | - | 서버 IP 주소 |
| client_ip | inet | NULL | - | 클라이언트 IP 주소 |
| termination_reason | varchar(100) | NULL | - | 세션 종료 사유 |
| timeout_seconds | integer | NOT NULL | 3600 | 세션 타임아웃 (초) |
| notification_settings | jsonb | NOT NULL | '{}' | 알림 설정 |
| metadata | jsonb | NOT NULL | '{}' | 세션 메타데이터 |
| created_at | timestamptz | NOT NULL | CURRENT_TIMESTAMP | 생성일시 |
| updated_at | timestamptz | NOT NULL | CURRENT_TIMESTAMP | 수정일시 |
| deleted_at | timestamptz | NULL | - | 삭제일시 |

**인덱스**:
- PRIMARY KEY: `id`
- UNIQUE: `session_id`
- INDEX: `device_id`, `partner_id`, `session_status`, `(device_id, session_status)`, `session_start_time DESC`, `deleted_at`

**제약조건**:
- CHECK: `session_type IN ('control', 'monitoring', 'recording', 'maintenance')`
- CHECK: `session_status IN ('active', 'paused', 'terminated', 'expired')`

**외래키**:
- `device_id` → `camera.devices(id)` ON DELETE CASCADE

**트리거**:
- `update_camera_sessions_updated_at`: 수정 시 updated_at 자동 갱신

---

### 9. camera.api_call_logs

**용도**: 카메라 API 호출 로그 (디버깅 및 모니터링)

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | bigint | NOT NULL | nextval() | 기본키 (시퀀스) |
| device_id | uuid | NULL | - | 디바이스 ID (FK) |
| api_id | bigint | NOT NULL | - | API 엔드포인트 ID (FK) |
| request_method | text | NOT NULL | - | HTTP 메서드 |
| request_path | text | NOT NULL | - | 요청 경로 |
| request_params | jsonb | NOT NULL | '{}' | 요청 파라미터 |
| request_body | jsonb | NULL | - | 요청 바디 |
| status_code | integer | NULL | - | HTTP 상태 코드 |
| response_body | jsonb | NULL | - | 응답 바디 |
| latency_ms | integer | NULL | - | 응답 시간 (ms) |
| ok | boolean | NULL | GENERATED | 성공 여부 (200-299) |
| error_message | text | NULL | - | 에러 메시지 |
| called_at | timestamptz | NOT NULL | now() | 호출 시간 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `(api_id, called_at DESC)`, `(device_id, called_at DESC)`, `ok`

**외래키**:
- `device_id` → `camera.devices(id)` ON DELETE SET NULL
- `api_id` → `camera.api_endpoints(id)` ON DELETE SET NULL

---

### 10. camera.api_endpoints

**용도**: 카메라 제조사별 API 엔드포인트 정의

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | bigint | NOT NULL | nextval() | 기본키 (시퀀스) |
| vendor | text | NOT NULL | 'dahua' | 제조사 |
| category | text | NOT NULL | - | 카테고리 |
| method | text | NOT NULL | - | HTTP 메서드 (GET/POST/PUT/DELETE) |
| path | text | NOT NULL | - | API 경로 |
| params_schema | jsonb | NOT NULL | '{}' | 파라미터 스키마 |
| response_schema | jsonb | NOT NULL | '{}' | 응답 스키마 |
| description | text | NULL | - | 설명 |
| is_enabled | boolean | NOT NULL | true | 활성화 여부 |
| created_at | timestamptz | NOT NULL | now() | 생성일시 |
| updated_at | timestamptz | NOT NULL | now() | 수정일시 |

**인덱스**:
- PRIMARY KEY: `id`
- UNIQUE: `(vendor, method, path)` (2개)
- INDEX: `(vendor, category, method)`

**제약조건**:
- CHECK: `method IN ('GET', 'POST', 'PUT', 'DELETE')`

**참조되는 테이블**:
- `camera.api_call_logs`
- `camera.model_api_support`

**트리거**:
- `trg_touch_api_endpoints`: 수정 시 updated_at 자동 갱신

---

### 11. camera.model_api_support

**용도**: 모델별 API 지원 여부 매핑

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| model_id | uuid | NOT NULL | - | 모델 ID (FK) |
| api_id | bigint | NOT NULL | - | API 엔드포인트 ID (FK) |
| supported | boolean | NOT NULL | true | 지원 여부 |
| min_firmware | text | NULL | - | 최소 펌웨어 버전 |
| notes | text | NULL | - | 비고 |
| created_at | timestamptz | NOT NULL | now() | 생성일시 |
| updated_at | timestamptz | NOT NULL | now() | 수정일시 |

**인덱스**:
- PRIMARY KEY: `(model_id, api_id)` (복합키)
- INDEX: `model_id`, `api_id`, `supported`

**외래키**:
- `model_id` → `camera.models(id)` ON DELETE CASCADE
- `api_id` → `camera.api_endpoints(id)` ON DELETE CASCADE

**트리거**:
- `trg_touch_model_api_support`: 수정 시 updated_at 자동 갱신

---

## auth 스키마

인증 및 권한 관리를 담당하는 스키마입니다.

### 1. auth.cameras

**용도**: 파트너별 카메라 등록 및 관리

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | generate_uuid() | 기본키 |
| created_at | timestamptz | NOT NULL | now() | 생성일시 |
| updated_at | timestamptz | NOT NULL | now() | 수정일시 |
| deleted_at | timestamptz | NULL | - | 삭제일시 |
| partner_id | uuid | NOT NULL | - | 파트너 ID |
| camera_key | text | NOT NULL | - | 카메라 키 (UNIQUE) |
| model | text | NULL | - | 모델명 |
| status | device_status | NOT NULL | 'active' | 상태 (active/inactive/suspended/revoked) |
| note | text | NULL | - | 비고 |

**인덱스**:
- PRIMARY KEY: `id`
- UNIQUE: `camera_key`
- INDEX: `partner_id`, `status`, `(partner_id, status)`, `deleted_at`

**제약조건**:
- CHECK: `LENGTH(camera_key) >= 1`
- CHECK: `partner_id IS NOT NULL`

**참조되는 테이블**:
- `auth.camera_credentials`

**트리거**:
- `update_cameras_updated_at`: 수정 시 updated_at 자동 갱신

---

### 2. auth.camera_credentials

**용도**: 카메라 인증 정보 관리 (비밀번호 해시)

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | generate_uuid() | 기본키 |
| created_at | timestamptz | NOT NULL | now() | 생성일시 |
| updated_at | timestamptz | NOT NULL | now() | 수정일시 |
| deleted_at | timestamptz | NULL | - | 삭제일시 |
| camera_id | uuid | NOT NULL | - | 카메라 ID (FK) |
| username | text | NOT NULL | - | 사용자명 |
| password_hash | text | NOT NULL | - | 비밀번호 해시 |
| status | credential_status | NOT NULL | 'active' | 상태 (active/expired/revoked/suspended) |
| active_from | timestamptz | NOT NULL | now() | 활성 시작 시간 |
| active_until | timestamptz | NULL | - | 활성 종료 시간 |
| wowza_synced_at | timestamptz | NULL | - | Wowza 동기화 시간 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `camera_id`, `status`, `(camera_id, status)`, `active_from`, `active_until`, `deleted_at`

**제약조건**:
- CHECK: `LENGTH(username) >= 1`
- CHECK: `LENGTH(password_hash) >= 1`
- CHECK: `camera_id IS NOT NULL`
- CHECK: `active_until IS NULL OR active_until > active_from`

**외래키**:
- `camera_id` → `auth.cameras(id)` ON DELETE CASCADE

**트리거**:
- `update_camera_credentials_updated_at`: 수정 시 updated_at 자동 갱신

---

## audit 스키마

모든 작업에 대한 감사 추적을 관리하는 스키마입니다.

### 1. audit.audit_logs

**용도**: 감사 로그 (모든 CRUD 작업 추적)

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| entity_type | text | NOT NULL | - | 엔티티 타입 (테이블명) |
| entity_id | uuid | NOT NULL | - | 엔티티 ID |
| action | text | NOT NULL | - | 작업 (create/update/delete/read/login/logout) |
| user_id | uuid | NULL | - | 사용자 ID |
| user_name | text | NULL | - | 사용자 이름 |
| ip_address | text | NULL | - | IP 주소 |
| user_agent | text | NULL | - | User-Agent |
| old_values | jsonb | NULL | - | 변경 전 값 (JSON) |
| new_values | jsonb | NULL | - | 변경 후 값 (JSON) |
| message | text | NULL | - | 메시지 |
| severity | text | NULL | 'info' | 심각도 (info/warning/error) |
| metadata | jsonb | NULL | - | 메타데이터 |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `entity_type`, `entity_id`, `(entity_type, entity_id)`, `action`, `user_id`, `created_at`

**제약조건**:
- CHECK: `action IN ('create', 'update', 'delete', 'read', 'login', 'logout')`

**트리거**:
- `update_audit_logs_updated_at`: 수정 시 updated_at 자동 갱신

---

## events 스키마

디바이스에서 발생하는 이벤트를 관리하는 스키마입니다.

### 1. events.device_events

**용도**: 디바이스 이벤트 수집 및 처리

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | bigint | NOT NULL | nextval() | 기본키 (시퀀스) |
| device_id | uuid | NOT NULL | - | 디바이스 ID (FK) |
| vendor | text | NOT NULL | 'dahua' | 제조사 |
| event_type | text | NOT NULL | - | 이벤트 타입 |
| severity | text | NULL | - | 심각도 |
| event_time | timestamptz | NOT NULL | - | 이벤트 발생 시간 |
| received_at | timestamptz | NOT NULL | now() | 수신 시간 |
| payload_raw | jsonb | NOT NULL | - | 원본 페이로드 (JSON) |
| correl_id | text | NULL | - | 상관 ID |
| handled | boolean | NOT NULL | false | 처리 여부 |
| notes | text | NULL | - | 비고 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `(device_id, event_time DESC)`, `(event_type, event_time DESC)`, `handled`

**외래키**:
- `device_id` → `camera.devices(id)` ON DELETE CASCADE

---

## monitoring 스키마

디바이스 상태 모니터링 및 헬스체크를 관리하는 스키마입니다.

### 1. monitoring.device_status_history

**용도**: 디바이스 상태 변경 이력

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| device_id | uuid | NOT NULL | - | 디바이스 ID (FK) |
| status | text | NOT NULL | - | 상태 |
| previous_status | text | NULL | - | 이전 상태 |
| reason | text | NULL | - | 변경 사유 |
| message | text | NULL | - | 메시지 |
| metadata | jsonb | NULL | - | 메타데이터 |
| duration_seconds | integer | NULL | - | 지속 시간 (초) |
| changed_at | timestamp | NULL | now() | 변경 시간 |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `device_id`, `status`, `changed_at`

**외래키**:
- `device_id` → `camera.devices(id)` ON DELETE CASCADE

**트리거**:
- `update_device_status_history_updated_at`: 수정 시 updated_at 자동 갱신

---

### 2. monitoring.health_checks

**용도**: 디바이스 헬스체크 결과

| 컬럼명 | 타입 | Null | 기본값 | 설명 |
|--------|------|------|--------|------|
| id | uuid | NOT NULL | gen_random_uuid() | 기본키 |
| device_id | uuid | NOT NULL | - | 디바이스 ID (FK) |
| check_type | text | NOT NULL | - | 체크 타입 (reachability/rtt/temperature/sd_card/alarm/stream_quality/disk_space) |
| status | text | NOT NULL | - | 상태 (ok/warning/critical/unknown) |
| value | numeric | NULL | - | 측정값 |
| unit | text | NULL | - | 단위 |
| threshold_warning | numeric | NULL | - | 경고 임계값 |
| threshold_critical | numeric | NULL | - | 위험 임계값 |
| message | text | NULL | - | 메시지 |
| details | jsonb | NULL | - | 상세 정보 (JSON) |
| checked_at | timestamp | NULL | now() | 체크 시간 |
| next_check_at | timestamp | NULL | - | 다음 체크 시간 |
| is_enabled | boolean | NULL | true | 활성화 여부 |
| created_at | timestamp | NULL | now() | 생성일시 |
| updated_at | timestamp | NULL | now() | 수정일시 |
| deleted_at | timestamp | NULL | - | 삭제일시 |

**인덱스**:
- PRIMARY KEY: `id`
- INDEX: `device_id`, `check_type`, `status`, `checked_at`

**제약조건**:
- CHECK: `check_type IN ('reachability', 'rtt', 'temperature', 'sd_card', 'alarm', 'stream_quality', 'disk_space')`
- CHECK: `status IN ('ok', 'warning', 'critical', 'unknown')`

**외래키**:
- `device_id` → `camera.devices(id)` ON DELETE CASCADE

**트리거**:
- `update_health_checks_updated_at`: 수정 시 updated_at 자동 갱신

---

## ER 다이어그램

### 핵심 관계도

```
camera.models (1) ──┬──< (*) camera.devices
                    ├──< (*) camera.firmwares
                    ├──< (*) camera.model_capabilities
                    └──< (*) camera.model_api_support

camera.devices (1) ─┬──< (*) camera.stream_profiles
                    ├──< (*) camera.network_interfaces
                    ├──< (*) camera.publish_targets
                    ├──< (*) camera.camera_sessions
                    ├──< (*) camera.api_call_logs
                    ├──< (*) events.device_events
                    ├──< (*) monitoring.device_status_history
                    └──< (*) monitoring.health_checks

camera.api_endpoints (1) ──┬──< (*) camera.api_call_logs
                            └──< (*) camera.model_api_support

auth.cameras (1) ──< (*) auth.camera_credentials
```

### 주요 연결 포인트

1. **모델 → 디바이스**: 카메라 모델 정보를 기반으로 실제 디바이스 생성
2. **디바이스 → 스트림/네트워크**: 디바이스의 스트림 설정 및 네트워크 정보
3. **디바이스 → 모니터링**: 디바이스의 상태 이력 및 헬스체크
4. **디바이스 → 이벤트**: 디바이스에서 발생하는 모든 이벤트
5. **모델 → API 지원**: 모델별 지원 가능한 API 엔드포인트

---

## 인덱스 전략

### 성능 최적화를 위한 주요 인덱스

#### 1. 조회 성능 최적화
- **partner_id**: 파트너별 조회 (devices, cameras)
- **camera_key**: 카메라 키 기반 조회 (UNIQUE)
- **device_id**: 디바이스별 조회 (모든 자식 테이블)
- **model_id**: 모델별 조회

#### 2. 시계열 데이터 최적화
- **(device_id, event_time DESC)**: 디바이스별 최근 이벤트
- **(device_id, called_at DESC)**: 디바이스별 최근 API 호출
- **created_at, checked_at**: 시간 기반 정렬

#### 3. 복합 인덱스
- **(partner_id, status)**: 파트너별 상태 필터링
- **(device_id, is_default)**: 디바이스별 기본 프로파일
- **(entity_type, entity_id)**: 감사 로그 엔티티 조회

#### 4. 소프트 삭제
- **deleted_at**: 소프트 삭제된 레코드 제외 (모든 주요 테이블)

---

## 데이터 타입 선택 이유

### UUID vs BigInt
- **UUID**: 분산 환경에서 충돌 없는 ID 생성 (devices, models)
- **BigInt**: 로그성 데이터의 순차적 ID (api_call_logs, device_events)

### JSONB 활용
- **메타데이터**: 유연한 구조의 추가 정보 저장
- **API 스키마**: 동적 스키마 정의
- **이벤트 페이로드**: 다양한 형식의 이벤트 데이터

### Text vs Varchar
- **Text**: 대부분의 문자열 (PostgreSQL에서 성능 차이 없음)
- **Varchar(N)**: 명확한 길이 제한이 필요한 경우 (session_type, session_status)

---

## 트리거 및 자동화

### 1. updated_at 자동 갱신
모든 주요 테이블에 `BEFORE UPDATE` 트리거 적용
```sql
update_{table_name}_updated_at
```

### 2. 계산 컬럼
- **api_call_logs.ok**: status_code 기반 자동 계산 (200-299 = true)

---

## 보안 고려사항

### 1. 민감 정보
- **credential_password**: 암호화 저장 권장
- **password_hash**: bcrypt/argon2 해시
- **stream_profiles.password**: 암호화 저장

### 2. 접근 제어
- **partner_id**: Row-Level Security (RLS) 적용 권장
- **deleted_at**: 소프트 삭제로 데이터 복구 가능

### 3. 감사 추적
- **audit.audit_logs**: 모든 중요 작업 기록
- **old_values/new_values**: 변경 전후 비교

---

## 확장성 고려사항

### 1. 파티셔닝 대상
- **api_call_logs**: called_at 기반 월별 파티셔닝
- **device_events**: event_time 기반 월별 파티셔닝
- **audit_logs**: created_at 기반 월별 파티셔닝

### 2. 아카이빙
- 6개월 이상 된 로그 데이터 별도 저장소 이관

### 3. 읽기 복제본
- 대시보드, 리포트용 읽기 전용 복제본 구성

---

## 마이그레이션 히스토리

| 버전 | 날짜 | 변경사항 |
|------|------|----------|
| 1.0 | 2025-10-10 | 초기 스키마 생성 |

---

## 참고사항

### 네이밍 컨벤션
- **테이블**: snake_case, 복수형
- **컬럼**: snake_case, 단수형
- **인덱스**: `idx_{table}_{column}`
- **외래키**: `fk_{table}_{column}`

### Soft Delete
모든 주요 테이블에 `deleted_at` 컬럼 적용

### 타임스탬프
- `created_at`, `updated_at`: 모든 테이블
- `deleted_at`: 소프트 삭제 지원

---

**문서 버전**: 1.0  
**최종 수정일**: 2025-10-10  
**작성자**: AI Assistant  
**검토자**: -

