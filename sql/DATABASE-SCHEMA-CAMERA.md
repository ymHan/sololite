# 📹 Camera Service 데이터베이스 스키마

**버전:** 1.0  
**최종 업데이트:** 2025-10-11  
**데이터베이스:** camera_service (PostgreSQL 16.10)

---

## 📑 목차

1. [개요](#개요)
2. [스키마 구성](#스키마-구성)
3. [camera 스키마](#camera-스키마)
4. [monitoring 스키마](#monitoring-스키마)
5. [events 스키마](#events-스키마)
6. [audit 스키마](#audit-스키마)
7. [데이터 타입 및 열거형](#데이터-타입-및-열거형)
8. [관계도](#관계도)
9. [사용 예시](#사용-예시)

---

## 개요

Camera Service는 IP 카메라 장치 관리, 펌웨어 관리, 스트림 설정, 네트워크 구성, 모니터링 등 카메라 운영에 필요한 모든 데이터를 관리합니다.

### 주요 기능

- 📷 **카메라 장치 관리**: 모델, 장치 등록 및 설정
- 🔄 **펌웨어 관리**: 버전 관리, 업데이트 추적
- 🌐 **네트워크 설정**: IP, RTSP, ONVIF 등 네트워크 인터페이스 관리
- 📡 **스트림 관리**: 스트림 프로필, 퍼블리시 타겟 설정
- 📊 **모니터링**: 헬스 체크, 상태 이력, 이벤트 추적
- 🔑 **API 관리**: API 엔드포인트, 호출 로그 관리

---

## 스키마 구성

Camera Service는 4개의 스키마로 구성되어 있으며, 총 16개의 테이블을 포함합니다:

| 스키마         | 테이블 수 | 설명                                                           |
| -------------- | --------- | -------------------------------------------------------------- |
| **camera**     | 12개      | 카메라 관련 핵심 데이터 (장치, 모델, 펌웨어, 네트워크, 스트림) |
| **monitoring** | 2개       | 모니터링 데이터 (헬스 체크, 상태 이력)                         |
| **events**     | 1개       | 이벤트 로그                                                    |
| **audit**      | 1개       | 감사 로그                                                      |

---

## camera 스키마

카메라 장치 관리 및 설정에 관련된 핵심 테이블들입니다.

### 1. models (카메라 모델) ⭐

카메라 제조사별 모델 정보를 관리합니다.

**테이블명:** `camera.models`

#### 컬럼 구성

| 컬럼명              | 타입        | 제약                    | 설명                               |
| ------------------- | ----------- | ----------------------- | ---------------------------------- |
| id                  | uuid        | PK, NOT NULL            | 모델 고유 ID                       |
| created_at          | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                          |
| updated_at          | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                          |
| deleted_at          | timestamptz | NULL                    | 소프트 삭제 시각                   |
| vendor              | text        | NOT NULL                | 제조사 (예: Axis, Hikvision)       |
| family              | text        | NOT NULL                | 제품군 (예: P-Series, DS-2CD)      |
| model_code          | text        | NOT NULL, UNIQUE        | 모델 코드 (예: P3245-LVE)          |
| mount               | text        | NULL                    | 마운트 타입 (dome, bullet, ptz 등) |
| sensor_inches       | numeric     | NULL                    | 센서 크기 (인치)                   |
| max_resolution      | text        | NULL                    | 최대 해상도 (예: 1920x1080)        |
| max_fps_main        | integer     | NULL                    | 메인 스트림 최대 FPS               |
| max_fps_sub         | integer     | NULL                    | 서브 스트림 최대 FPS               |
| has_ptz             | boolean     | DEFAULT false           | PTZ 지원 여부                      |
| has_audio_in        | boolean     | DEFAULT false           | 오디오 입력 지원                   |
| has_audio_out       | boolean     | DEFAULT false           | 오디오 출력 지원                   |
| has_sd_card         | boolean     | DEFAULT false           | SD 카드 슬롯 지원                  |
| has_poe             | boolean     | DEFAULT false           | PoE 지원 여부                      |
| poe_class           | text        | NULL                    | PoE 클래스 (Class 3, Class 4 등)   |
| power_consumption_w | numeric     | NULL                    | 최대 소비 전력 (Watts)             |
| operating_temp_min  | integer     | NULL                    | 최저 작동 온도 (°C)                |
| operating_temp_max  | integer     | NULL                    | 최고 작동 온도 (°C)                |
| ip_rating           | text        | NULL                    | 방수 등급 (IP66, IP67 등)          |
| onvif_version       | text        | NULL                    | ONVIF 버전 (예: 22.12)             |
| rtsp_support        | boolean     | DEFAULT true            | RTSP 지원 여부                     |
| web_ui              | boolean     | DEFAULT true            | 웹 UI 지원 여부                    |
| default_username    | text        | NULL                    | 기본 사용자명                      |
| default_port_http   | integer     | DEFAULT 80              | HTTP 기본 포트                     |
| default_port_rtsp   | integer     | DEFAULT 554             | RTSP 기본 포트                     |
| default_port_onvif  | integer     | DEFAULT 80              | ONVIF 기본 포트                    |
| notes               | text        | NULL                    | 기타 메모                          |

#### 인덱스

- `models_pkey`: PRIMARY KEY (id)
- `models_model_code_key`: UNIQUE (model_code)
- `idx_models_vendor_family`: (vendor, family)
- `idx_models_deleted_at`: (deleted_at)

#### 제약 조건

- `models_model_code_length_check`: model_code 길이 >= 1
- `models_vendor_length_check`: vendor 길이 >= 1
- `models_family_length_check`: family 길이 >= 1

---

### 2. devices (카메라 장치) ⭐

실제 설치된 카메라 장치 정보를 관리합니다.

**테이블명:** `camera.devices`

#### 컬럼 구성

| 컬럼명              | 타입          | 제약                            | 설명                              |
| ------------------- | ------------- | ------------------------------- | --------------------------------- |
| id                  | uuid          | PK, NOT NULL                    | 장치 고유 ID                      |
| created_at          | timestamptz   | NOT NULL, DEFAULT now()         | 생성 시각                         |
| updated_at          | timestamptz   | NOT NULL, DEFAULT now()         | 수정 시각                         |
| deleted_at          | timestamptz   | NULL                            | 소프트 삭제 시각                  |
| partner_id          | uuid          | NOT NULL                        | 파트너 ID (FK → partner.partners) |
| model_id            | uuid          | NOT NULL                        | 모델 ID (FK → camera.models)      |
| camera_key          | text          | NOT NULL, UNIQUE                | 카메라 고유 키                    |
| name                | text          | NULL                            | 장치 이름                         |
| status              | camera_status | NOT NULL, DEFAULT 'provisioned' | 장치 상태                         |
| credential_username | text          | NULL                            | 인증 사용자명 (암호화 권장)       |
| credential_password | text          | NULL                            | 인증 비밀번호 (암호화 권장)       |
| location_label      | text          | NULL                            | 설치 위치 설명                    |
| latitude            | numeric       | NULL                            | 위도                              |
| longitude           | numeric       | NULL                            | 경도                              |
| install_height_m    | numeric       | NULL                            | 설치 높이 (미터)                  |
| orientation_deg     | numeric       | NULL                            | 카메라 방향 (도)                  |
| tags                | text[]        | NULL                            | 태그 배열                         |
| meta                | jsonb         | NULL                            | 추가 메타데이터 (JSON)            |

#### 인덱스

- `devices_pkey`: PRIMARY KEY (id)
- `devices_camera_key_key`: UNIQUE (camera_key)
- `idx_devices_partner_id`: (partner_id)
- `idx_devices_model_id`: (model_id)
- `idx_devices_status`: (status)
- `idx_devices_deleted_at`: (deleted_at)
- `idx_devices_camera_key`: (camera_key)
- `idx_devices_partner_status`: (partner_id, status)

#### 외래 키

- `devices_model_id_fkey`: model_id → camera.models(id) ON DELETE RESTRICT
- `devices_partner_id_fkey`: partner_id → partner.partners(id) (cross-DB)

#### 제약 조건

- `devices_camera_key_length_check`: camera_key 길이 >= 1
- `devices_partner_id_check`: partner_id IS NOT NULL
- `devices_model_id_check`: model_id IS NOT NULL

#### Enum: camera_status

- `provisioned`: 프로비저닝 완료 (기본값)
- `active`: 활성
- `inactive`: 비활성
- `maintenance`: 유지보수
- `error`: 오류

---

### 3. network_interfaces (네트워크 인터페이스)

카메라의 네트워크 접속 정보를 관리합니다.

**테이블명:** `camera.network_interfaces`

#### 컬럼 구성

| 컬럼명             | 타입        | 제약                    | 설명                          |
| ------------------ | ----------- | ----------------------- | ----------------------------- |
| id                 | uuid        | PK, NOT NULL            | 고유 ID                       |
| created_at         | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| updated_at         | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                     |
| deleted_at         | timestamptz | NULL                    | 소프트 삭제 시각              |
| device_id          | uuid        | NOT NULL                | 장치 ID (FK → camera.devices) |
| interface_name     | text        | NOT NULL                | 인터페이스 이름 (예: eth0)    |
| interface_type     | text        | NOT NULL                | 타입 (ethernet, wifi 등)      |
| ip_address         | inet        | NULL                    | IP 주소                       |
| subnet_mask        | inet        | NULL                    | 서브넷 마스크                 |
| gateway            | inet        | NULL                    | 게이트웨이                    |
| dns_primary        | inet        | NULL                    | 주 DNS                        |
| dns_secondary      | inet        | NULL                    | 보조 DNS                      |
| mac_address        | macaddr     | NULL                    | MAC 주소                      |
| dhcp_enabled       | boolean     | DEFAULT true            | DHCP 사용 여부                |
| rtsp_port          | integer     | DEFAULT 554             | RTSP 포트                     |
| http_port          | integer     | DEFAULT 80              | HTTP 포트                     |
| https_port         | integer     | NULL                    | HTTPS 포트                    |
| onvif_port         | integer     | DEFAULT 80              | ONVIF 포트                    |
| connection_quality | text        | NULL                    | 연결 품질 정보                |

#### 인덱스

- `network_interfaces_pkey`: PRIMARY KEY (id)
- `idx_network_interfaces_device_id`: (device_id)
- `idx_network_interfaces_ip_address`: (ip_address)
- `idx_network_interfaces_deleted_at`: (deleted_at)

#### 외래 키

- `network_interfaces_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE

#### 제약 조건

- `network_interfaces_device_id_check`: device_id IS NOT NULL
- `network_interfaces_interface_name_check`: interface_name 길이 >= 1
- `network_interfaces_interface_type_check`: interface_type 길이 >= 1

---

### 4. stream_profiles (스트림 프로필)

카메라의 스트림 설정 프로필을 관리합니다.

**테이블명:** `camera.stream_profiles`

#### 컬럼 구성

| 컬럼명       | 타입        | 제약                    | 설명                          |
| ------------ | ----------- | ----------------------- | ----------------------------- |
| id           | uuid        | PK, NOT NULL            | 고유 ID                       |
| created_at   | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| updated_at   | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                     |
| deleted_at   | timestamptz | NULL                    | 소프트 삭제 시각              |
| device_id    | uuid        | NOT NULL                | 장치 ID (FK → camera.devices) |
| profile_name | text        | NOT NULL                | 프로필 이름 (main, sub 등)    |
| codec        | text        | NULL                    | 코덱 (H.264, H.265 등)        |
| resolution   | text        | NULL                    | 해상도 (1920x1080 등)         |
| fps          | integer     | NULL                    | FPS                           |
| bitrate_kbps | integer     | NULL                    | 비트레이트 (kbps)             |
| gop_size     | integer     | NULL                    | GOP 크기                      |
| rtsp_url     | text        | NULL                    | RTSP URL                      |
| is_default   | boolean     | DEFAULT false           | 기본 프로필 여부              |

#### 인덱스

- `stream_profiles_pkey`: PRIMARY KEY (id)
- `idx_stream_profiles_device_id`: (device_id)
- `idx_stream_profiles_deleted_at`: (deleted_at)
- `idx_stream_profiles_device_profile`: (device_id, profile_name)

#### 외래 키

- `stream_profiles_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE

#### 제약 조건

- `stream_profiles_device_id_check`: device_id IS NOT NULL
- `stream_profiles_profile_name_check`: profile_name 길이 >= 1

---

### 5. publish_targets (퍼블리시 타겟)

카메라 스트림을 퍼블리시할 대상 서버 정보를 관리합니다.

**테이블명:** `camera.publish_targets`

#### 컬럼 구성

| 컬럼명            | 타입                 | 제약                    | 설명                          |
| ----------------- | -------------------- | ----------------------- | ----------------------------- |
| id                | uuid                 | PK, NOT NULL            | 고유 ID                       |
| created_at        | timestamptz          | NOT NULL, DEFAULT now() | 생성 시각                     |
| updated_at        | timestamptz          | NOT NULL, DEFAULT now() | 수정 시각                     |
| deleted_at        | timestamptz          | NULL                    | 소프트 삭제 시각              |
| device_id         | uuid                 | NOT NULL                | 장치 ID (FK → camera.devices) |
| target_name       | text                 | NOT NULL                | 타겟 이름                     |
| protocol          | camera_protocol_type | NOT NULL                | 프로토콜 타입                 |
| server_url        | text                 | NOT NULL                | 서버 URL                      |
| stream_key        | text                 | NULL                    | 스트림 키                     |
| username          | text                 | NULL                    | 인증 사용자명                 |
| password          | text                 | NULL                    | 인증 비밀번호 (암호화 권장)   |
| enabled           | boolean              | DEFAULT true            | 활성화 여부                   |
| last_published_at | timestamptz          | NULL                    | 마지막 퍼블리시 시각          |
| publish_status    | text                 | NULL                    | 퍼블리시 상태                 |

#### 인덱스

- `publish_targets_pkey`: PRIMARY KEY (id)
- `idx_publish_targets_device_id`: (device_id)
- `idx_publish_targets_deleted_at`: (deleted_at)
- `idx_publish_targets_enabled`: (enabled)

#### 외래 키

- `publish_targets_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE

#### 제약 조건

- `publish_targets_device_id_check`: device_id IS NOT NULL
- `publish_targets_target_name_check`: target_name 길이 >= 1
- `publish_targets_server_url_check`: server_url 길이 >= 1

#### Enum: camera_protocol_type

- `RTMP`: Real-Time Messaging Protocol
- `RTSP`: Real-Time Streaming Protocol
- `HLS`: HTTP Live Streaming
- `WebRTC`: Web Real-Time Communication
- `DASH`: Dynamic Adaptive Streaming over HTTP

---

### 6. firmwares (펌웨어 버전)

카메라 모델별 펌웨어 버전을 관리합니다.

**테이블명:** `camera.firmwares`

#### 컬럼 구성

| 컬럼명                    | 타입        | 제약                    | 설명                         |
| ------------------------- | ----------- | ----------------------- | ---------------------------- |
| id                        | uuid        | PK, NOT NULL            | 고유 ID                      |
| created_at                | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                    |
| updated_at                | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                    |
| deleted_at                | timestamptz | NULL                    | 소프트 삭제 시각             |
| model_id                  | uuid        | NOT NULL                | 모델 ID (FK → camera.models) |
| version                   | text        | NOT NULL                | 펌웨어 버전                  |
| build_number              | text        | NULL                    | 빌드 번호                    |
| release_date              | date        | NULL                    | 릴리스 날짜                  |
| file_size_bytes           | bigint      | NULL                    | 파일 크기 (bytes)            |
| checksum_md5              | text        | NULL                    | MD5 체크섬                   |
| checksum_sha256           | text        | NULL                    | SHA256 체크섬                |
| download_url              | text        | NULL                    | 다운로드 URL                 |
| is_stable                 | boolean     | DEFAULT true            | 안정 버전 여부               |
| is_latest                 | boolean     | DEFAULT false           | 최신 버전 여부               |
| release_notes             | text        | NULL                    | 릴리스 노트                  |
| compatibility_matrix      | jsonb       | NULL                    | 호환성 매트릭스 (JSON)       |
| installation_instructions | text        | NULL                    | 설치 가이드                  |

#### 인덱스

- `firmwares_pkey`: PRIMARY KEY (id)
- `firmwares_model_id_version_key`: UNIQUE (model_id, version)
- `idx_firmwares_model_id`: (model_id)
- `idx_firmwares_is_latest`: (is_latest)
- `idx_firmwares_deleted_at`: (deleted_at)

#### 외래 키

- `firmwares_model_id_fkey`: model_id → camera.models(id) ON DELETE CASCADE

#### 제약 조건

- `firmwares_model_id_check`: model_id IS NOT NULL
- `firmwares_version_check`: version 길이 >= 1

---

### 7. firmware_updates (펌웨어 업데이트 기록) ⭐

카메라 장치의 펌웨어 업데이트 이력을 추적합니다.

**테이블명:** `camera.firmware_updates`

#### 컬럼 구성

| 컬럼명             | 타입                   | 제약                        | 설명                              |
| ------------------ | ---------------------- | --------------------------- | --------------------------------- |
| id                 | uuid                   | PK, NOT NULL                | 고유 ID                           |
| created_at         | timestamptz            | NOT NULL, DEFAULT now()     | 생성 시각                         |
| updated_at         | timestamptz            | NOT NULL, DEFAULT now()     | 수정 시각                         |
| deleted_at         | timestamptz            | NULL                        | 소프트 삭제 시각                  |
| device_id          | uuid                   | NOT NULL                    | 장치 ID (FK → camera.devices)     |
| firmware_id        | uuid                   | NOT NULL                    | 펌웨어 ID (FK → camera.firmwares) |
| from_version       | text                   | NULL                        | 이전 버전                         |
| to_version         | text                   | NOT NULL                    | 목표 버전                         |
| status             | firmware_update_status | NOT NULL, DEFAULT 'pending' | 업데이트 상태                     |
| progress_percent   | integer                | DEFAULT 0                   | 진행률 (0-100)                    |
| started_at         | timestamptz            | NULL                        | 시작 시각                         |
| completed_at       | timestamptz            | NULL                        | 완료 시각                         |
| error_message      | text                   | NULL                        | 오류 메시지                       |
| error_code         | text                   | NULL                        | 오류 코드                         |
| retry_count        | integer                | DEFAULT 0                   | 재시도 횟수                       |
| max_retries        | integer                | DEFAULT 3                   | 최대 재시도 횟수                  |
| initiated_by       | uuid                   | NULL                        | 업데이트 요청자 ID                |
| rollback_available | boolean                | DEFAULT false               | 롤백 가능 여부                    |
| backup_created     | boolean                | DEFAULT false               | 백업 생성 여부                    |
| scheduled_at       | timestamptz            | NULL                        | 예약 시각                         |
| notes              | text                   | NULL                        | 메모                              |

#### 인덱스

- `firmware_updates_pkey`: PRIMARY KEY (id)
- `idx_firmware_updates_device_id`: (device_id)
- `idx_firmware_updates_firmware_id`: (firmware_id)
- `idx_firmware_updates_status`: (status)
- `idx_firmware_updates_deleted_at`: (deleted_at)
- `idx_firmware_updates_created_at`: (created_at)

#### 외래 키

- `firmware_updates_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE
- `firmware_updates_firmware_id_fkey`: firmware_id → camera.firmwares(id) ON DELETE RESTRICT

#### 제약 조건

- `firmware_updates_device_id_check`: device_id IS NOT NULL
- `firmware_updates_firmware_id_check`: firmware_id IS NOT NULL
- `firmware_updates_to_version_check`: to_version 길이 >= 1
- `firmware_updates_progress_range`: progress_percent BETWEEN 0 AND 100

#### Enum: firmware_update_status

- `pending`: 대기 중
- `downloading`: 다운로드 중
- `downloaded`: 다운로드 완료
- `installing`: 설치 중
- `verifying`: 검증 중
- `completed`: 완료
- `failed`: 실패
- `rolled_back`: 롤백됨
- `cancelled`: 취소됨

---

### 8. api_endpoints (API 엔드포인트)

카메라 모델별 지원하는 API 엔드포인트를 정의합니다.

**테이블명:** `camera.api_endpoints`

#### 컬럼 구성

| 컬럼명          | 타입        | 제약                    | 설명                         |
| --------------- | ----------- | ----------------------- | ---------------------------- |
| id              | uuid        | PK, NOT NULL            | 고유 ID                      |
| created_at      | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                    |
| updated_at      | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                    |
| deleted_at      | timestamptz | NULL                    | 소프트 삭제 시각             |
| model_id        | uuid        | NULL                    | 모델 ID (FK → camera.models) |
| endpoint_path   | text        | NOT NULL                | 엔드포인트 경로              |
| http_method     | text        | NOT NULL                | HTTP 메서드 (GET, POST 등)   |
| description     | text        | NULL                    | 설명                         |
| request_schema  | jsonb       | NULL                    | 요청 스키마 (JSON)           |
| response_schema | jsonb       | NULL                    | 응답 스키마 (JSON)           |
| is_standard     | boolean     | DEFAULT false           | 표준 API 여부                |

#### 인덱스

- `api_endpoints_pkey`: PRIMARY KEY (id)
- `idx_api_endpoints_model_id`: (model_id)
- `idx_api_endpoints_deleted_at`: (deleted_at)

#### 외래 키

- `api_endpoints_model_id_fkey`: model_id → camera.models(id) ON DELETE CASCADE

---

### 9. api_call_logs (API 호출 로그)

카메라 API 호출 이력을 기록합니다.

**테이블명:** `camera.api_call_logs`

#### 컬럼 구성

| 컬럼명           | 타입        | 제약                    | 설명                                      |
| ---------------- | ----------- | ----------------------- | ----------------------------------------- |
| id               | uuid        | PK, NOT NULL            | 고유 ID                                   |
| created_at       | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                                 |
| device_id        | uuid        | NULL                    | 장치 ID (FK → camera.devices)             |
| endpoint_id      | uuid        | NULL                    | 엔드포인트 ID (FK → camera.api_endpoints) |
| request_url      | text        | NULL                    | 요청 URL                                  |
| request_method   | text        | NULL                    | 요청 메서드                               |
| request_body     | jsonb       | NULL                    | 요청 본문 (JSON)                          |
| response_status  | integer     | NULL                    | 응답 상태 코드                            |
| response_body    | jsonb       | NULL                    | 응답 본문 (JSON)                          |
| response_time_ms | integer     | NULL                    | 응답 시간 (ms)                            |
| error_message    | text        | NULL                    | 오류 메시지                               |
| user_agent       | text        | NULL                    | User Agent                                |
| ip_address       | inet        | NULL                    | 요청 IP                                   |

#### 인덱스

- `api_call_logs_pkey`: PRIMARY KEY (id)
- `idx_api_call_logs_device_id`: (device_id)
- `idx_api_call_logs_endpoint_id`: (endpoint_id)
- `idx_api_call_logs_created_at`: (created_at)

#### 외래 키

- `api_call_logs_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE
- `api_call_logs_endpoint_id_fkey`: endpoint_id → camera.api_endpoints(id) ON DELETE SET NULL

---

### 10. camera_sessions (카메라 세션)

카메라 스트림 세션 정보를 관리합니다.

**테이블명:** `camera.camera_sessions`

#### 컬럼 구성

| 컬럼명        | 타입        | 제약                    | 설명                          |
| ------------- | ----------- | ----------------------- | ----------------------------- |
| id            | uuid        | PK, NOT NULL            | 고유 ID                       |
| created_at    | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                     |
| updated_at    | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                     |
| device_id     | uuid        | NOT NULL                | 장치 ID (FK → camera.devices) |
| session_token | text        | NOT NULL                | 세션 토큰                     |
| client_ip     | inet        | NULL                    | 클라이언트 IP                 |
| started_at    | timestamptz | NOT NULL, DEFAULT now() | 세션 시작 시각                |
| ended_at      | timestamptz | NULL                    | 세션 종료 시각                |
| is_active     | boolean     | DEFAULT true            | 활성 여부                     |

#### 인덱스

- `camera_sessions_pkey`: PRIMARY KEY (id)
- `camera_sessions_session_token_key`: UNIQUE (session_token)
- `idx_camera_sessions_device_id`: (device_id)
- `idx_camera_sessions_is_active`: (is_active)

#### 외래 키

- `camera_sessions_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE

#### 제약 조건

- `camera_sessions_device_id_check`: device_id IS NOT NULL
- `camera_sessions_session_token_check`: session_token 길이 >= 1

---

### 11. model_api_support (모델별 API 지원)

카메라 모델이 지원하는 API 종류를 정의합니다.

**테이블명:** `camera.model_api_support`

#### 컬럼 구성

| 컬럼명       | 타입        | 제약                    | 설명                         |
| ------------ | ----------- | ----------------------- | ---------------------------- |
| id           | uuid        | PK, NOT NULL            | 고유 ID                      |
| created_at   | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                    |
| updated_at   | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                    |
| model_id     | uuid        | NOT NULL                | 모델 ID (FK → camera.models) |
| api_type     | text        | NOT NULL                | API 타입 (ONVIF, RTSP 등)    |
| api_version  | text        | NULL                    | API 버전                     |
| is_supported | boolean     | DEFAULT true            | 지원 여부                    |
| notes        | text        | NULL                    | 메모                         |

#### 인덱스

- `model_api_support_pkey`: PRIMARY KEY (id)
- `model_api_support_model_id_api_type_key`: UNIQUE (model_id, api_type)
- `idx_model_api_support_model_id`: (model_id)

#### 외래 키

- `model_api_support_model_id_fkey`: model_id → camera.models(id) ON DELETE CASCADE

#### 제약 조건

- `model_api_support_model_id_check`: model_id IS NOT NULL
- `model_api_support_api_type_check`: api_type 길이 >= 1

---

### 12. model_capabilities (모델 기능)

카메라 모델의 세부 기능을 정의합니다.

**테이블명:** `camera.model_capabilities`

#### 컬럼 구성

| 컬럼명           | 타입        | 제약                    | 설명                         |
| ---------------- | ----------- | ----------------------- | ---------------------------- |
| id               | uuid        | PK, NOT NULL            | 고유 ID                      |
| created_at       | timestamptz | NOT NULL, DEFAULT now() | 생성 시각                    |
| updated_at       | timestamptz | NOT NULL, DEFAULT now() | 수정 시각                    |
| model_id         | uuid        | NOT NULL                | 모델 ID (FK → camera.models) |
| capability_name  | text        | NOT NULL                | 기능 이름                    |
| capability_value | text        | NULL                    | 기능 값                      |
| capability_type  | text        | NULL                    | 기능 타입                    |
| is_enabled       | boolean     | DEFAULT true            | 활성화 여부                  |

#### 인덱스

- `model_capabilities_pkey`: PRIMARY KEY (id)
- `idx_model_capabilities_model_id`: (model_id)

#### 외래 키

- `model_capabilities_model_id_fkey`: model_id → camera.models(id) ON DELETE CASCADE

#### 제약 조건

- `model_capabilities_model_id_check`: model_id IS NOT NULL
- `model_capabilities_capability_name_check`: capability_name 길이 >= 1

---

## monitoring 스키마

카메라 장치의 모니터링 데이터를 관리합니다.

### 1. health_checks (헬스 체크)

카메라 장치의 헬스 체크 기록을 저장합니다.

**테이블명:** `monitoring.health_checks`

#### 컬럼 구성

| 컬럼명               | 타입        | 제약                    | 설명                          |
| -------------------- | ----------- | ----------------------- | ----------------------------- |
| id                   | uuid        | PK, NOT NULL            | 고유 ID                       |
| checked_at           | timestamptz | NOT NULL, DEFAULT now() | 체크 시각                     |
| device_id            | uuid        | NOT NULL                | 장치 ID (FK → camera.devices) |
| is_online            | boolean     | DEFAULT false           | 온라인 여부                   |
| response_time_ms     | integer     | NULL                    | 응답 시간 (ms)                |
| cpu_usage_percent    | numeric     | NULL                    | CPU 사용률 (%)                |
| memory_usage_percent | numeric     | NULL                    | 메모리 사용률 (%)             |
| disk_usage_percent   | numeric     | NULL                    | 디스크 사용률 (%)             |
| temperature_celsius  | numeric     | NULL                    | 온도 (°C)                     |
| uptime_seconds       | bigint      | NULL                    | 가동 시간 (초)                |
| network_rx_bytes     | bigint      | NULL                    | 네트워크 수신 (bytes)         |
| network_tx_bytes     | bigint      | NULL                    | 네트워크 송신 (bytes)         |
| firmware_version     | text        | NULL                    | 현재 펌웨어 버전              |
| error_count          | integer     | DEFAULT 0               | 오류 횟수                     |
| warning_count        | integer     | DEFAULT 0               | 경고 횟수                     |
| last_error           | text        | NULL                    | 마지막 오류 메시지            |
| check_type           | text        | NULL                    | 체크 타입 (ping, http 등)     |
| meta                 | jsonb       | NULL                    | 추가 메타데이터 (JSON)        |

#### 인덱스

- `health_checks_pkey`: PRIMARY KEY (id)
- `idx_health_checks_device_id`: (device_id)
- `idx_health_checks_checked_at`: (checked_at DESC)
- `idx_health_checks_device_checked`: (device_id, checked_at DESC)

#### 외래 키

- `health_checks_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE

#### 제약 조건

- `health_checks_device_id_check`: device_id IS NOT NULL

---

### 2. device_status_history (상태 변경 이력)

카메라 장치의 상태 변경 이력을 추적합니다.

**테이블명:** `monitoring.device_status_history`

#### 컬럼 구성

| 컬럼명      | 타입          | 제약                    | 설명                          |
| ----------- | ------------- | ----------------------- | ----------------------------- |
| id          | uuid          | PK, NOT NULL            | 고유 ID                       |
| changed_at  | timestamptz   | NOT NULL, DEFAULT now() | 변경 시각                     |
| device_id   | uuid          | NOT NULL                | 장치 ID (FK → camera.devices) |
| from_status | camera_status | NULL                    | 이전 상태                     |
| to_status   | camera_status | NOT NULL                | 변경된 상태                   |
| reason      | text          | NULL                    | 변경 사유                     |
| changed_by  | uuid          | NULL                    | 변경자 ID                     |
| notes       | text          | NULL                    | 메모                          |

#### 인덱스

- `device_status_history_pkey`: PRIMARY KEY (id)
- `idx_device_status_history_device_id`: (device_id)
- `idx_device_status_history_changed_at`: (changed_at DESC)
- `idx_device_status_history_device_changed`: (device_id, changed_at DESC)

#### 외래 키

- `device_status_history_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE

#### 제약 조건

- `device_status_history_device_id_check`: device_id IS NOT NULL

---

## events 스키마

카메라 장치의 이벤트를 기록합니다.

### 1. device_events (장치 이벤트)

카메라 장치에서 발생한 이벤트를 저장합니다.

**테이블명:** `events.device_events`

#### 컬럼 구성

| 컬럼명          | 타입        | 제약                     | 설명                                    |
| --------------- | ----------- | ------------------------ | --------------------------------------- |
| id              | uuid        | PK, NOT NULL             | 고유 ID                                 |
| occurred_at     | timestamptz | NOT NULL, DEFAULT now()  | 발생 시각                               |
| device_id       | uuid        | NOT NULL                 | 장치 ID (FK → camera.devices)           |
| event_type      | text        | NOT NULL                 | 이벤트 타입                             |
| event_code      | text        | NULL                     | 이벤트 코드                             |
| severity        | text        | NOT NULL, DEFAULT 'info' | 심각도 (info, warning, error, critical) |
| message         | text        | NULL                     | 이벤트 메시지                           |
| details         | jsonb       | NULL                     | 상세 정보 (JSON)                        |
| source          | text        | NULL                     | 이벤트 소스                             |
| acknowledged    | boolean     | DEFAULT false            | 확인 여부                               |
| acknowledged_at | timestamptz | NULL                     | 확인 시각                               |
| acknowledged_by | uuid        | NULL                     | 확인자 ID                               |

#### 인덱스

- `device_events_pkey`: PRIMARY KEY (id)
- `idx_device_events_device_id`: (device_id)
- `idx_device_events_occurred_at`: (occurred_at DESC)
- `idx_device_events_event_type`: (event_type)
- `idx_device_events_severity`: (severity)
- `idx_device_events_device_occurred`: (device_id, occurred_at DESC)

#### 외래 키

- `device_events_device_id_fkey`: device_id → camera.devices(id) ON DELETE CASCADE

#### 제약 조건

- `device_events_device_id_check`: device_id IS NOT NULL
- `device_events_event_type_check`: event_type 길이 >= 1
- `device_events_severity_check`: severity IN ('info', 'warning', 'error', 'critical')

---

## audit 스키마

시스템 감사 로그를 관리합니다.

### 1. audit_logs (감사 로그)

Camera Service의 모든 중요 작업을 감사합니다.

**테이블명:** `audit.audit_logs`

#### 컬럼 구성

| 컬럼명        | 타입        | 제약                    | 설명             |
| ------------- | ----------- | ----------------------- | ---------------- |
| id            | uuid        | PK, NOT NULL            | 고유 ID          |
| created_at    | timestamptz | NOT NULL, DEFAULT now() | 생성 시각        |
| user_id       | uuid        | NULL                    | 사용자 ID        |
| action        | text        | NOT NULL                | 수행 작업        |
| resource_type | text        | NULL                    | 리소스 타입      |
| resource_id   | uuid        | NULL                    | 리소스 ID        |
| changes       | jsonb       | NULL                    | 변경 내역 (JSON) |
| ip_address    | inet        | NULL                    | IP 주소          |
| user_agent    | text        | NULL                    | User Agent       |
| request_id    | text        | NULL                    | 요청 ID          |
| status        | text        | NULL                    | 작업 결과 상태   |
| error_message | text        | NULL                    | 오류 메시지      |

#### 인덱스

- `audit_logs_pkey`: PRIMARY KEY (id)
- `idx_audit_logs_user_id`: (user_id)
- `idx_audit_logs_action`: (action)
- `idx_audit_logs_created_at`: (created_at DESC)
- `idx_audit_logs_resource`: (resource_type, resource_id)

#### 제약 조건

- `audit_logs_action_check`: action 길이 >= 1

---

## 데이터 타입 및 열거형

### 1. camera_status (카메라 상태)

```sql
CREATE TYPE camera_status AS ENUM (
    'provisioned',  -- 프로비저닝 완료
    'active',       -- 활성
    'inactive',     -- 비활성
    'maintenance',  -- 유지보수
    'error'         -- 오류
);
```

### 2. camera_protocol_type (프로토콜 타입)

```sql
CREATE TYPE camera_protocol_type AS ENUM (
    'RTMP',    -- Real-Time Messaging Protocol
    'RTSP',    -- Real-Time Streaming Protocol
    'HLS',     -- HTTP Live Streaming
    'WebRTC',  -- Web Real-Time Communication
    'DASH'     -- Dynamic Adaptive Streaming over HTTP
);
```

### 3. firmware_update_status (펌웨어 업데이트 상태)

```sql
CREATE TYPE firmware_update_status AS ENUM (
    'pending',       -- 대기 중
    'downloading',   -- 다운로드 중
    'downloaded',    -- 다운로드 완료
    'installing',    -- 설치 중
    'verifying',     -- 검증 중
    'completed',     -- 완료
    'failed',        -- 실패
    'rolled_back',   -- 롤백됨
    'cancelled'      -- 취소됨
);
```

---

## 관계도

### 핵심 관계

```
partner.partners (1) ────< (N) camera.devices
camera.models (1) ────< (N) camera.devices
camera.devices (1) ────< (N) camera.network_interfaces
camera.devices (1) ────< (N) camera.stream_profiles
camera.devices (1) ────< (N) camera.publish_targets
camera.devices (1) ────< (N) camera.firmware_updates
camera.devices (1) ────< (N) monitoring.health_checks
camera.devices (1) ────< (N) monitoring.device_status_history
camera.devices (1) ────< (N) events.device_events
camera.models (1) ────< (N) camera.firmwares
camera.firmwares (1) ────< (N) camera.firmware_updates
camera.models (1) ────< (N) camera.api_endpoints
camera.models (1) ────< (N) camera.model_api_support
camera.models (1) ────< (N) camera.model_capabilities
```

---

## 사용 예시

### 1. 카메라 장치 등록

```sql
-- 1) 모델 등록
INSERT INTO camera.models (
    id, vendor, family, model_code, mount, max_resolution,
    onvif_version, rtsp_support
) VALUES (
    gen_random_uuid(),
    'Axis',
    'P-Series',
    'P3245-LVE',
    'dome',
    '1920x1080',
    '22.12',
    true
);

-- 2) 장치 등록
INSERT INTO camera.devices (
    id, partner_id, model_id, camera_key, name, status
) VALUES (
    gen_random_uuid(),
    '8730421c-c728-4b11-b513-2818c428a919',
    (SELECT id FROM camera.models WHERE model_code = 'P3245-LVE'),
    'CAM-001-AXIS-P3245',
    '본사 주출입구',
    'active'
);

-- 3) 네트워크 인터페이스 등록
INSERT INTO camera.network_interfaces (
    id, device_id, interface_name, interface_type,
    ip_address, rtsp_port
) VALUES (
    gen_random_uuid(),
    (SELECT id FROM camera.devices WHERE camera_key = 'CAM-001-AXIS-P3245'),
    'eth0',
    'ethernet',
    '192.168.1.100',
    554
);
```

### 2. 펌웨어 업데이트 추적

```sql
-- 펌웨어 업데이트 시작
INSERT INTO camera.firmware_updates (
    id, device_id, firmware_id, from_version, to_version, status
) VALUES (
    gen_random_uuid(),
    (SELECT id FROM camera.devices WHERE camera_key = 'CAM-001-AXIS-P3245'),
    (SELECT id FROM camera.firmwares WHERE version = '11.5.64'),
    '11.4.52',
    '11.5.64',
    'pending'
);

-- 업데이트 진행률 업데이트
UPDATE camera.firmware_updates
SET status = 'downloading', progress_percent = 45, started_at = now()
WHERE id = '...';
```

### 3. 헬스 체크 조회

```sql
-- 최근 24시간 헬스 체크 통계
SELECT
    d.camera_key,
    d.name,
    COUNT(*) as check_count,
    AVG(h.response_time_ms) as avg_response_time,
    SUM(CASE WHEN h.is_online THEN 1 ELSE 0 END)::float / COUNT(*) * 100 as uptime_percent
FROM monitoring.health_checks h
JOIN camera.devices d ON h.device_id = d.id
WHERE h.checked_at > now() - interval '24 hours'
    AND d.deleted_at IS NULL
GROUP BY d.id, d.camera_key, d.name
ORDER BY uptime_percent DESC;
```

### 4. 장치 이벤트 모니터링

```sql
-- Critical 이벤트 조회
SELECT
    e.occurred_at,
    d.camera_key,
    d.name,
    e.event_type,
    e.message,
    e.acknowledged
FROM events.device_events e
JOIN camera.devices d ON e.device_id = d.id
WHERE e.severity = 'critical'
    AND e.acknowledged = false
    AND e.occurred_at > now() - interval '7 days'
ORDER BY e.occurred_at DESC;
```

---

## 버전 이력

| 버전 | 날짜       | 변경 내역                            |
| ---- | ---------- | ------------------------------------ |
| 1.0  | 2025-10-11 | 초기 문서 생성 (auth 스키마 제거 후) |

---

**작성자:** Cursor AI Assistant  
**문서 기반:** DATABASE-SCHEMA-CAMERA.sql (1814 lines)  
**엔티티 파일:** backend/libs/entities/camera-service/\*.entity.ts (17개)
