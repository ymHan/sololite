# API Camera Service - Database Schema

## 개요

api-camera 서비스의 데이터베이스 스키마 문서입니다. 카메라 모델부터 실제 디바이스, 네트워크 설정, 스트림 관리, 모니터링, 감사 로그까지 포괄적인 카메라 관리 시스템을 지원하는 **3개 스키마의 10개 테이블**로 구성되어 있습니다.

## 스키마 구조

### 📁 스키마별 구성

| 스키마 | 목적 | 테이블 수 | 주요 테이블 |
|--------|------|-----------|-------------|
| `camera` | 카메라 핵심 기능 | 7개 | models, devices, model_capabilities, firmwares, network_interfaces, stream_profiles, publish_targets |
| `monitoring` | 상태 모니터링 | 2개 | health_checks, device_status_history |
| `audit` | 감사 로그 | 1개 | audit_logs |

## 테이블 목록

| 순번 | 스키마 | 테이블명 | 목적 | 주요 관계 |
|------|--------|----------|------|----------|
| 1 | `camera` | `models` | 카메라 모델 사양 | devices, model_capabilities, firmwares |
| 2 | `camera` | `devices` | 실제 카메라 디바이스 | models, network_interfaces, stream_profiles, publish_targets, health_checks, device_status_history |
| 3 | `camera` | `network_interfaces` | 네트워크 연결 정보 | devices |
| 4 | `camera` | `stream_profiles` | 비디오 스트림 설정 | devices |
| 5 | `camera` | `publish_targets` | 스트림 전송 대상 | devices |
| 6 | `camera` | `model_capabilities` | 모델 기능 정의 | models |
| 7 | `camera` | `firmwares` | 펌웨어 버전 관리 | models |
| 8 | `monitoring` | `health_checks` | 상태 모니터링 | devices |
| 9 | `monitoring` | `device_status_history` | 상태 변경 이력 | devices |
| 10 | `audit` | `audit_logs` | 감사 로그 | 독립 |

## 테이블 관계도

```
📁 camera 스키마:
models (1) ──→ (N) devices
  │                    │
  │                    ├──→ network_interfaces
  │                    ├──→ stream_profiles  
  │                    ├──→ publish_targets
  │                    │
  ├──→ model_capabilities
  └──→ firmwares

📁 monitoring 스키마:
devices ──→ health_checks
devices ──→ device_status_history

📁 audit 스키마:
audit_logs (독립 테이블)
```

## 상세 테이블 구조

### 1. `camera.models` - 카메라 모델 정보

카메라 하드웨어 모델의 사양과 기능을 정의하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `vendor` | text | 제조사 | Axis, Hikvision, Dahua |
| `family` | text | 제품군/시리즈명 | IPC, DS, DH |
| `model_code` | text | 모델 코드/제품명 | M3045-V, IPC-HFW4841T-ZAS |
| `mount` | enum | 마운트 타입 | dome, bullet, ptz, other |
| `sensor_inches` | numeric(4,2) | 센서 크기 (인치) | 1/2.8 |
| `max_resolution` | text | 최대 해상도 | 1920x1080, 4K |
| `max_fps_main` | int | 최대 프레임레이트 | 30 |
| `varifocal_range` | text | 가변 초점 범위 | 2.8-12mm |
| `aperture_max` | text | 최대 조리개 | F1.4, F2.0 |
| `ir_distance_m` | int | IR 거리 (미터) | 30 |
| `wdr_db` | int | WDR 성능 (dB) | 120 |
| `audio_in_out` | text | 오디오 입출력 포트 | 1in/1out |
| `alarm_in_out` | text | 알람 입출력 포트 | 1in/1out |
| `sd_max_gb` | int | 최대 SD 카드 용량 (GB) | 256 |
| `protection_ip` | text | IP 보호 등급 | IP66, IP67 |
| `protection_ik` | text | IK 보호 등급 | IK10 |
| `poe` | boolean | PoE 지원 여부 | true |
| `power_12vdc` | boolean | 12V DC 지원 여부 | true |
| `codec_support` | text[] | 지원 코덱 목록 | ['H.264', 'H.265', 'MJPEG'] |
| `onvif_profiles` | text[] | ONVIF 프로필 목록 | ['Profile S', 'Profile G'] |
| `protocols` | text[] | 지원 프로토콜 목록 | ['HTTP', 'RTSP', 'ONVIF'] |
| `operating_temp` | text | 작동 온도 범위 | -20°C ~ +60°C |
| `total_bw_mbps` | int | 총 대역폭 (Mbps) | 100 |

#### 인덱스
- `vendor` 인덱스
- `model_code` 인덱스

### 2. `camera.devices` - 카메라 디바이스 정보

실제 카메라 디바이스의 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `partner_id` | uuid | 파트너 조직 ID | 123e4567-e89b-12d3-a456-426614174000 |
| `model_id` | uuid | 모델 참조 ID | 123e4567-e89b-12d3-a456-426614174001 |
| `camera_key` | text | 카메라 고유 키 (UNIQUE) | CAM-001, DH-IPC-HFW4841T-ZAS_001 |
| `name` | text | 디바이스 표시 이름 | 1층 로비 카메라 |
| `status` | enum | 디바이스 상태 | provisioned, active, inactive, maintenance, error |
| `credential_username` | text | 인증 사용자명 | admin |
| `location_label` | text | 위치 설명 | 1층 로비, 주차장 입구 |
| `latitude` | numeric(9,6) | 위도 좌표 | 37.566500 |
| `longitude` | numeric(9,6) | 경도 좌표 | 126.978000 |
| `install_height_m` | numeric(5,2) | 설치 높이 (미터) | 3.50 |
| `orientation_deg` | numeric(6,2) | 방향 각도 (0-360도) | 180.00 |
| `tags` | text[] | 분류/검색용 태그 | ['indoor', 'lobby', 'entrance'] |
| `meta` | jsonb | 추가 메타데이터 | {"serial": "ABC123", "firmware": "v1.0"} |

#### 인덱스
- `partner_id` 인덱스
- `status` 인덱스
- `camera_key` 인덱스 (UNIQUE)

### 3. `camera.network_interfaces` - 네트워크 인터페이스

카메라 디바이스의 네트워크 인터페이스 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `device_id` | uuid | 디바이스 참조 ID | 123e4567-e89b-12d3-a456-426614174002 |
| `interface_name` | text | 인터페이스 이름 | eth0, wlan0 |
| `interface_type` | enum | 인터페이스 타입 | ethernet, wifi, cellular |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `subnet_mask` | text | 서브넷 마스크 | 255.255.255.0 |
| `gateway` | text | 기본 게이트웨이 | 192.168.1.1 |
| `mac_address` | text | MAC 주소 | 00:11:22:33:44:55 |
| `is_primary` | boolean | 기본 인터페이스 여부 | true |
| `is_active` | boolean | 활성화 상태 | true |
| `bandwidth_mbps` | int | 최대 대역폭 (Mbps) | 1000 |
| `signal_strength` | int | 신호 강도 (dBm) | -45 |
| `connection_quality` | text | 연결 품질 | excellent, good, poor |
| `last_seen_at` | timestamp | 마지막 확인 시간 | 2024-01-15 10:30:00 |

### 4. `camera.stream_profiles` - 스트림 프로필

카메라 디바이스의 비디오 스트림 설정을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `device_id` | uuid | 디바이스 참조 ID | 123e4567-e89b-12d3-a456-426614174002 |
| `profile_name` | text | 프로필 이름 | High Quality, Low Bandwidth |
| `stream_role` | enum | 스트림 역할 | main, sub1, sub2, sub3 |
| `resolution_width` | int | 해상도 너비 | 1920 |
| `resolution_height` | int | 해상도 높이 | 1080 |
| `frame_rate` | int | 프레임레이트 (fps) | 30 |
| `bitrate_kbps` | int | 비트레이트 (Kbps) | 4000 |
| `codec` | text | 비디오 코덱 | H264, H265, MJPEG |
| `quality_level` | text | 품질 레벨 | high, medium, low |
| `is_enabled` | boolean | 활성화 상태 | true |
| `is_default` | boolean | 기본 프로필 여부 | false |
| `stream_url` | text | 스트림 URL | rtsp://192.168.1.100:554/stream1 |
| `rtsp_path` | text | RTSP 경로 | /stream1 |
| `authentication_required` | boolean | 인증 필요 여부 | true |
| `username` | text | 사용자명 | admin |
| `password` | text | 비밀번호 | admin123 |

### 5. `camera.publish_targets` - 퍼블리시 타겟

카메라 디바이스에서 스트림을 전송할 대상 서버 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `device_id` | uuid | 디바이스 참조 ID | 123e4567-e89b-12d3-a456-426614174002 |
| `target_name` | text | 타겟 이름 | Main Server, Backup Server |
| `protocol` | enum | 프로토콜 타입 | rtmp, rtsp, srt, rist |
| `server_url` | text | 서버 URL | rtmp://stream.example.com/live |
| `stream_key` | text | 스트림 키 | camera001 |
| `username` | text | 사용자명 | stream_user |
| `password` | text | 비밀번호 | stream_pass |
| `port` | int | 포트 번호 | 1935 |
| `path` | text | 경로 | /live |
| `is_enabled` | boolean | 활성화 상태 | true |
| `is_primary` | boolean | 기본 타겟 여부 | false |
| `retry_count` | int | 재시도 횟수 | 3 |
| `timeout_seconds` | int | 타임아웃 (초) | 30 |
| `last_connected_at` | timestamp | 마지막 연결 시간 | 2024-01-15 10:30:00 |
| `connection_status` | text | 연결 상태 | connected, disconnected, error |

### 6. `camera.model_capabilities` - 모델 기능

모델별 지원 기능을 정의하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `model_id` | uuid | 모델 참조 ID | 123e4567-e89b-12d3-a456-426614174001 |
| `max_resolution_width` | int | 최대 해상도 너비 | 3840 |
| `max_resolution_height` | int | 최대 해상도 높이 | 2160 |
| `max_frame_rate` | int | 최대 프레임레이트 | 60 |
| `supported_codecs` | text[] | 지원 코덱 목록 | ['H264', 'H265', 'MJPEG'] |
| `supported_protocols` | text[] | 지원 프로토콜 목록 | ['HTTP', 'RTSP', 'ONVIF'] |
| `has_audio` | boolean | 오디오 지원 | true |
| `has_ptz` | boolean | PTZ 지원 | true |
| `has_ir` | boolean | IR 지원 | true |
| `has_wdr` | boolean | WDR 지원 | true |
| `has_ai_detection` | boolean | AI 감지 지원 | true |
| `max_channels` | int | 최대 채널 수 | 1 |
| `storage_capacity_gb` | int | 저장 용량 (GB) | 256 |
| `power_consumption_w` | int | 전력 소비 (W) | 12 |
| `operating_temperature_min` | int | 최소 작동 온도 | -20 |
| `operating_temperature_max` | int | 최대 작동 온도 | 60 |
| `ipRating` | text | IP 등급 | IP66 |

### 7. `camera.firmwares` - 펌웨어 정보

모델별 펌웨어 버전을 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `model_id` | uuid | 모델 참조 ID | 123e4567-e89b-12d3-a456-426614174001 |
| `version` | text | 펌웨어 버전 | v1.0.0, 2.1.3 |
| `build_number` | text | 빌드 번호 | 20240115 |
| `release_date` | date | 릴리스 날짜 | 2024-01-15 |
| `file_size_bytes` | bigint | 파일 크기 (바이트) | 15728640 |
| `checksum_md5` | text | MD5 체크섬 | a1b2c3d4e5f6... |
| `checksum_sha256` | text | SHA256 체크섬 | 1a2b3c4d5e6f... |
| `download_url` | text | 다운로드 URL | https://firmware.example.com/v1.0.0.bin |
| `is_stable` | boolean | 안정 버전 여부 | true |
| `is_latest` | boolean | 최신 버전 여부 | true |
| `release_notes` | text | 릴리스 노트 | 버그 수정 및 성능 개선 |
| `compatibility_matrix` | jsonb | 호환성 매트릭스 | {"minVersion": "1.0.0", "maxVersion": "2.0.0"} |
| `installation_instructions` | text | 설치 가이드 | 펌웨어 업데이트 방법 |

### 8. `monitoring.health_checks` - 헬스 체크

카메라 디바이스의 상태를 모니터링하는 헬스 체크 정보를 관리하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `device_id` | uuid | 디바이스 참조 ID | 123e4567-e89b-12d3-a456-426614174002 |
| `check_type` | enum | 체크 타입 | reachability, rtt, temperature, sd_card, alarm, stream_quality, disk_space |
| `status` | text | 상태 | healthy, warning, critical, unknown |
| `value` | text | 측정값 | 25.5 |
| `unit` | text | 단위 | °C, ms, % |
| `threshold_warning` | numeric | 경고 임계값 | 70.0 |
| `threshold_critical` | numeric | 위험 임계값 | 85.0 |
| `message` | text | 메시지 | 온도가 정상 범위 내에 있습니다 |
| `details` | jsonb | 상세 정보 | {"sensor": "cpu", "location": "main_board"} |
| `checked_at` | timestamp | 체크 시간 | 2024-01-15 10:30:00 |
| `next_check_at` | timestamp | 다음 체크 시간 | 2024-01-15 10:35:00 |
| `is_enabled` | boolean | 활성화 상태 | true |

#### 체크 타입 상세

| 체크 타입 | 설명 | 측정값 예시 |
|-----------|------|-------------|
| `reachability` | 연결 가능성 체크 | ping 응답 시간 |
| `rtt` | 왕복 시간 체크 | 평균 응답 시간 |
| `temperature` | 온도 체크 | CPU/센서 온도 |
| `sd_card` | SD 카드 체크 | 사용량, 상태 |
| `alarm` | 알람 체크 | 알람 발생 여부 |
| `stream_quality` | 스트림 품질 체크 | 프레임 드롭률 |
| `disk_space` | 디스크 공간 체크 | 사용 가능 공간 |

### 9. `monitoring.device_status_history` - 상태 변경 이력

디바이스 상태가 변경된 이력을 추적하는 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `device_id` | uuid | 디바이스 참조 ID | 123e4567-e89b-12d3-a456-426614174002 |
| `status` | text | 현재 상태 | active |
| `previousStatus` | text | 이전 상태 | inactive |
| `reason` | text | 변경 사유 | manual_activation |
| `message` | text | 메시지 | 관리자가 수동으로 활성화 |
| `metadata` | jsonb | 메타데이터 | {"user": "admin", "ip": "192.168.1.100"} |
| `durationSeconds` | int | 지속 시간 (초) | 3600 |
| `changedAt` | timestamp | 변경 시간 | 2024-01-15 10:30:00 |

### 10. `audit.audit_logs` - 감사 로그

모든 작업의 감사 추적을 위한 엔티티입니다.

#### 주요 필드

| 필드명 | 타입 | 설명 | 예시 |
|--------|------|------|------|
| `entity_type` | text | 엔티티 타입 | device, model, firmware |
| `entity_id` | uuid | 엔티티 ID | 123e4567-e89b-12d3-a456-426614174002 |
| `action` | enum | 작업 유형 | create, update, delete, login, logout, config_change, firmware_update, status_change, alarm_trigger, health_check |
| `user_id` | uuid | 사용자 ID | 123e4567-e89b-12d3-a456-426614174003 |
| `user_name` | text | 사용자명 | admin |
| `ip_address` | text | IP 주소 | 192.168.1.100 |
| `user_agent` | text | 사용자 에이전트 | Mozilla/5.0... |
| `old_values` | jsonb | 변경 전 값 | {"status": "inactive"} |
| `new_values` | jsonb | 변경 후 값 | {"status": "active"} |
| `message` | text | 메시지 | 디바이스 상태를 활성으로 변경 |
| `severity` | text | 심각도 | info, warning, error, critical |
| `metadata` | jsonb | 메타데이터 | {"sessionId": "abc123"} |

#### 작업 유형 상세

| 작업 유형 | 설명 |
|-----------|------|
| `create` | 새 엔티티 생성 |
| `update` | 기존 엔티티 수정 |
| `delete` | 엔티티 삭제 |
| `login` | 사용자 로그인 |
| `logout` | 사용자 로그아웃 |
| `config_change` | 설정 변경 |
| `firmware_update` | 펌웨어 업데이트 |
| `status_change` | 상태 변경 |
| `alarm_trigger` | 알람 발생 |
| `health_check` | 헬스 체크 실행 |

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

### 4. 모니터링
- 다양한 헬스 체크 타입 지원
- 임계값 기반 알림 시스템
- 실시간 상태 모니터링


## 성능 최적화

### 인덱스 전략
- 자주 조회되는 필드에 인덱스 생성
- 복합 인덱스로 쿼리 성능 향상
- 파티셔닝을 통한 대용량 데이터 관리

### 쿼리 최적화
- N+1 문제 방지를 위한 관계 로딩 최적화
- 페이지네이션을 통한 대용량 데이터 처리
- 캐싱을 통한 반복 쿼리 성능 향상

---

**문서 버전**: 2.1  
**최종 업데이트**: 2025-09-26  
**작성자**: 한영민
