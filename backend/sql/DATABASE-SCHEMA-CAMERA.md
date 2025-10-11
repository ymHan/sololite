# 📊 Camera Service 데이터베이스 스키마 명세서

## 개요

**데이터베이스:** `camera_service`  
**PostgreSQL 버전:** 16-alpine  
**스키마 개수:** 5개 (camera, monitoring, audit, auth, events)  
**테이블 개수:** 19개

---

## 📋 목차

- [스키마 구조](#스키마-구조)
- [Camera 스키마](#camera-스키마)
- [Monitoring 스키마](#monitoring-스키마)
- [Enum 정의](#enum-정의)
- [관계도](#관계도)

---

## 스키마 구조

```text
camera_service
├── camera (카메라 장치 관리)
│   ├── models              - 카메라 모델 정보
│   ├── devices             - 카메라 장치 (파트너 소속)
│   ├── model_capabilities  - 모델별 기능 명세
│   ├── firmwares           - 펌웨어 버전 관리
│   ├── network_interfaces  - 네트워크 인터페이스
│   ├── stream_profiles     - 스트림 프로필
│   ├── publish_targets     - 스트림 퍼블리시 타겟
│   ├── camera_sessions     - 카메라 세션
│   ├── api_endpoints       - API 엔드포인트 목록
│   ├── api_call_logs       - API 호출 로그
│   └── model_api_support   - 모델별 API 지원
│
├── monitoring (헬스 체크)
│   ├── health_checks       - 헬스 체크 기록
│   └── device_status_history - 장치 상태 변경 이력
│
├── audit (감사 로그)
│   └── audit_logs          - 감사 로그
│
└── auth (카메라 인증) - Legacy
    ├── cameras             - 구 카메라 테이블
    └── camera_credentials  - 구 인증 정보
```

---

## Camera 스키마

### 1. models (카메라 모델) ⭐

**목적:** 지원하는 카메라 모델의 사양 정보

| 컬럼              | 타입         | Null | 기본값            | 설명                            |
| ----------------- | ------------ | ---- | ----------------- | ------------------------------- |
| `id`              | uuid         | NO   | gen_random_uuid() | 기본키                          |
| `vendor`          | text         | NO   | -                 | 제조사 (Hikvision 등)           |
| `family`          | text         | NO   | -                 | 제품군                          |
| `model_code`      | text         | NO   | -                 | 모델 코드 (UNIQUE)              |
| `mount`           | text         | NO   | -                 | 마운트 타입 (dome, bullet, ptz) |
| `sensor_inches`   | numeric(4,2) | NO   | -                 | 센서 크기 (인치)                |
| `max_resolution`  | text         | NO   | -                 | 최대 해상도 (4K 등)             |
| `max_fps_main`    | integer      | NO   | -                 | 최대 FPS (메인)                 |
| `varifocal_range` | text         | YES  | -                 | 가변 초점 범위                  |
| `aperture_max`    | text         | YES  | -                 | 최대 조리개                     |
| `ir_distance_m`   | integer      | YES  | -                 | 적외선 거리 (m)                 |
| `wdr_db`          | integer      | YES  | -                 | WDR (dB)                        |
| `audio_in_out`    | text         | YES  | -                 | 오디오 입출력                   |
| `alarm_in_out`    | text         | YES  | -                 | 알람 입출력                     |
| `sd_max_gb`       | integer      | YES  | -                 | 최대 SD 카드 용량 (GB)          |
| `protection_ip`   | text         | YES  | -                 | 방수 등급 (IP67 등)             |
| `protection_ik`   | text         | YES  | -                 | 충격 방지 등급 (IK10 등)        |
| `poe`             | boolean      | YES  | false             | PoE 지원 여부                   |
| `power_12vdc`     | boolean      | YES  | false             | 12V DC 전원 지원 여부           |
| `codec_support`   | text[]       | YES  | '{}'              | 지원 코덱 목록                  |
| `onvif_profiles`  | text[]       | YES  | '{}'              | ONVIF 프로필 (S, T 등)          |
| `protocols`       | text[]       | YES  | '{}'              | 지원 프로토콜 목록              |
| `operating_temp`  | text         | YES  | -                 | 작동 온도 범위                  |
| `total_bw_mbps`   | integer      | YES  | -                 | 총 대역폭 (Mbps)                |
| `created_at`      | timestamp    | YES  | now()             | 생성 시간                       |
| `updated_at`      | timestamp    | YES  | now()             | 수정 시간                       |
| `deleted_at`      | timestamp    | YES  | -                 | 삭제 시간                       |

**특징:**

- ✅ **제조사별 모델 DB**: 200+ 모델 지원 (Hikvision, Dahua 등)
- ✅ **스펙 기반 필터링**: 해상도, FPS, 센서 크기 등
- ✅ **ONVIF 호환성**: 프로필 S/T/G 지원 확인

---

### 2. devices (카메라 장치) ⭐

**목적:** 파트너가 등록한 실제 카메라 장치

| 컬럼                  | 타입         | Null | 기본값            | 설명                   |
| --------------------- | ------------ | ---- | ----------------- | ---------------------- |
| `id`                  | uuid         | NO   | gen_random_uuid() | 기본키                 |
| `partner_id`          | uuid         | NO   | -                 | 파트너 ID              |
| `model_id`            | uuid         | NO   | -                 | 모델 ID (FK)           |
| `camera_key`          | text         | NO   | -                 | 카메라 키 (UNIQUE)     |
| `name`                | text         | NO   | -                 | 장치 이름              |
| `status`              | enum         | NO   | 'provisioned'     | 장치 상태              |
| `credential_username` | text         | YES  | -                 | 카메라 로그인 ID       |
| `credential_password` | text         | YES  | -                 | 카메라 로그인 비밀번호 |
| `location_label`      | text         | YES  | -                 | 위치 설명              |
| `latitude`            | numeric(9,6) | YES  | -                 | 위도                   |
| `longitude`           | numeric(9,6) | YES  | -                 | 경도                   |
| `install_height_m`    | numeric(5,2) | YES  | -                 | 설치 높이 (m)          |
| `orientation_deg`     | numeric(6,2) | YES  | -                 | 방향 (도)              |
| `tags`                | text[]       | YES  | '{}'              | 태그 목록              |
| `meta`                | jsonb        | YES  | -                 | 메타데이터             |
| `created_at`          | timestamp    | YES  | now()             | 생성 시간              |
| `updated_at`          | timestamp    | YES  | now()             | 수정 시간              |
| `deleted_at`          | timestamp    | YES  | -                 | 삭제 시간              |

**제약조건:**

- CHECK: status ∈ {provisioned, active, inactive, maintenance, error}

**외래키:**

- partner_id → partner_service.partners(id)
- model_id → camera.models(id)

**인덱스:**

- `(partner_id)` - 파트너별 카메라 조회
- `(camera_key)` UNIQUE - 카메라 키 검색
- `(status)` - 상태별 필터링

---

### 3. network_interfaces (네트워크 인터페이스)

**목적:** 카메라의 네트워크 설정 관리

| 컬럼                 | 타입        | Null | 기본값            | 설명                  |
| -------------------- | ----------- | ---- | ----------------- | --------------------- |
| `id`                 | uuid        | NO   | gen_random_uuid() | 기본키                |
| `device_id`          | uuid        | NO   | -                 | 장치 ID (FK)          |
| `interface_name`     | text        | NO   | -                 | 인터페이스 이름       |
| `interface_type`     | text        | NO   | -                 | 타입 (ethernet, wifi) |
| `ip_address`         | text        | YES  | -                 | IP 주소               |
| `subnet_mask`        | text        | YES  | -                 | 서브넷 마스크         |
| `gateway`            | text        | YES  | -                 | 게이트웨이            |
| `mac_address`        | text        | YES  | -                 | MAC 주소              |
| `is_primary`         | boolean     | NO   | false             | 주 인터페이스 여부    |
| `is_active`          | boolean     | NO   | true              | 활성화 상태           |
| `bandwidth_mbps`     | integer     | YES  | -                 | 대역폭 (Mbps)         |
| `signal_strength`    | integer     | YES  | -                 | 신호 강도 (WiFi)      |
| `connection_quality` | text        | YES  | -                 | 연결 품질             |
| `last_seen_at`       | timestamptz | YES  | -                 | 마지막 확인 시간      |
| `created_at`         | timestamptz | NO   | now()             | 생성 시간             |
| `updated_at`         | timestamptz | NO   | now()             | 수정 시간             |
| `deleted_at`         | timestamptz | YES  | -                 | 삭제 시간             |

**외래키:**

- device_id → camera.devices(id) ON DELETE CASCADE

---

### 4. stream_profiles (스트림 프로필)

**목적:** 카메라의 스트림 설정 (메인/서브 스트림)

| 컬럼                      | 타입      | Null | 기본값            | 설명                |
| ------------------------- | --------- | ---- | ----------------- | ------------------- |
| `id`                      | uuid      | NO   | gen_random_uuid() | 기본키              |
| `device_id`               | uuid      | NO   | -                 | 장치 ID (FK)        |
| `profile_name`            | text      | NO   | -                 | 프로필 이름         |
| `stream_role`             | text      | NO   | -                 | 역할 (main, sub1-3) |
| `resolution_width`        | integer   | NO   | -                 | 해상도 너비 (px)    |
| `resolution_height`       | integer   | NO   | -                 | 해상도 높이 (px)    |
| `frame_rate`              | integer   | NO   | -                 | 프레임 레이트 (fps) |
| `bitrate_kbps`            | integer   | NO   | -                 | 비트레이트 (kbps)   |
| `codec`                   | text      | YES  | 'H264'            | 코덱 (H.264, H.265) |
| `quality_level`           | text      | YES  | 'medium'          | 품질 레벨           |
| `is_enabled`              | boolean   | NO   | true              | 활성화 여부         |
| `is_default`              | boolean   | NO   | false             | 기본 프로필 여부    |
| `stream_url`              | text      | YES  | -                 | 스트림 URL          |
| `rtsp_path`               | text      | YES  | -                 | RTSP 경로           |
| `authentication_required` | boolean   | NO   | false             | 인증 필요 여부      |
| `username`                | text      | YES  | -                 | 인증 아이디         |
| `password`                | text      | YES  | -                 | 인증 비밀번호       |
| `created_at`              | timestamp | YES  | now()             | 생성 시간           |
| `updated_at`              | timestamp | YES  | now()             | 수정 시간           |
| `deleted_at`              | timestamp | YES  | -                 | 삭제 시간           |

**외래키:**

- device_id → camera.devices(id) ON DELETE CASCADE

**특징:**

- ✅ **다중 스트림**: main + sub1/sub2/sub3
- ✅ **품질별 설정**: 해상도, FPS, 비트레이트
- ✅ **RTSP 인증**: username/password 지원

---

### 5. publish_targets (퍼블리시 타겟)

**목적:** 스트림 전송 대상 설정 (Wowza, CDN 등)

| 컬럼                | 타입      | Null | 기본값            | 설명                                     |
| ------------------- | --------- | ---- | ----------------- | ---------------------------------------- |
| `id`                | uuid      | NO   | gen_random_uuid() | 기본키                                   |
| `device_id`         | uuid      | NO   | -                 | 장치 ID (FK)                             |
| `target_name`       | text      | NO   | -                 | 타겟 이름                                |
| `protocol`          | text      | NO   | -                 | 프로토콜 (rtmp, rtsp, hls, dash, webrtc) |
| `server_url`        | text      | NO   | -                 | 서버 URL                                 |
| `stream_key`        | text      | YES  | -                 | 스트림 키                                |
| `username`          | text      | YES  | -                 | 인증 사용자명                            |
| `password`          | text      | YES  | -                 | 인증 비밀번호                            |
| `port`              | integer   | YES  | -                 | 포트 번호                                |
| `path`              | text      | YES  | -                 | 경로                                     |
| `is_enabled`        | boolean   | NO   | true              | 활성화 여부                              |
| `is_primary`        | boolean   | NO   | false             | 주 타겟 여부                             |
| `retry_count`       | integer   | YES  | 3                 | 재시도 횟수                              |
| `timeout_seconds`   | integer   | YES  | 30                | 타임아웃 (초)                            |
| `last_connected_at` | timestamp | YES  | -                 | 마지막 연결 시간                         |
| `connection_status` | text      | YES  | 'disconnected'    | 연결 상태                                |
| `created_at`        | timestamp | YES  | now()             | 생성 시간                                |
| `updated_at`        | timestamp | YES  | now()             | 수정 시간                                |
| `deleted_at`        | timestamp | YES  | -                 | 삭제 시간                                |

**외래키:**

- device_id → camera.devices(id) ON DELETE CASCADE

---

### 6. firmwares (펌웨어)

**목적:** 카메라 모델별 펌웨어 버전 관리

| 컬럼                        | 타입      | Null | 기본값            | 설명               |
| --------------------------- | --------- | ---- | ----------------- | ------------------ |
| `id`                        | uuid      | NO   | gen_random_uuid() | 기본키             |
| `model_id`                  | uuid      | NO   | -                 | 모델 ID (FK)       |
| `version`                   | text      | NO   | -                 | 버전 번호          |
| `build_number`              | text      | YES  | -                 | 빌드 번호          |
| `release_date`              | date      | NO   | -                 | 릴리스 날짜        |
| `file_size_bytes`           | bigint    | NO   | -                 | 파일 크기 (bytes)  |
| `checksum_md5`              | text      | YES  | -                 | MD5 체크섬         |
| `checksum_sha256`           | text      | YES  | -                 | SHA256 체크섬      |
| `download_url`              | text      | YES  | -                 | 다운로드 URL       |
| `is_stable`                 | boolean   | YES  | true              | 안정 버전 여부     |
| `is_latest`                 | boolean   | YES  | false             | 최신 버전 여부     |
| `release_notes`             | text      | YES  | -                 | 릴리스 노트        |
| `compatibility_matrix`      | jsonb     | YES  | -                 | 호환성 정보 (JSON) |
| `installation_instructions` | text      | YES  | -                 | 설치 가이드        |
| `created_at`                | timestamp | YES  | now()             | 생성 시간          |
| `updated_at`                | timestamp | YES  | now()             | 수정 시간          |
| `deleted_at`                | timestamp | YES  | -                 | 삭제 시간          |

**외래키:**

- model_id → camera.models(id) ON DELETE CASCADE

---

## Monitoring 스키마

### 1. health_checks (헬스 체크)

**목적:** 카메라 장치 상태 점검 기록

| 컬럼                 | 타입      | Null | 기본값            | 설명                                                   |
| -------------------- | --------- | ---- | ----------------- | ------------------------------------------------------ |
| `id`                 | uuid      | NO   | gen_random_uuid() | 기본키                                                 |
| `device_id`          | uuid      | NO   | -                 | 장치 ID (FK)                                           |
| `check_type`         | text      | NO   | -                 | 체크 타입 (reachability, rtt, temperature, sd_card 등) |
| `status`             | text      | NO   | -                 | 체크 결과 (ok, warning, critical, unknown)             |
| `value`              | numeric   | YES  | -                 | 측정 값                                                |
| `unit`               | text      | YES  | -                 | 단위                                                   |
| `threshold_warning`  | numeric   | YES  | -                 | 경고 임계값                                            |
| `threshold_critical` | numeric   | YES  | -                 | 위험 임계값                                            |
| `message`            | text      | YES  | -                 | 상태 메시지                                            |
| `details`            | jsonb     | YES  | -                 | 상세 정보                                              |
| `checked_at`         | timestamp | YES  | now()             | 체크 시간                                              |
| `next_check_at`      | timestamp | YES  | -                 | 다음 체크 예정 시간                                    |
| `is_enabled`         | boolean   | YES  | true              | 활성화 여부                                            |
| `created_at`         | timestamp | YES  | now()             | 생성 시간                                              |
| `updated_at`         | timestamp | YES  | now()             | 수정 시간                                              |
| `deleted_at`         | timestamp | YES  | -                 | 삭제 시간                                              |

**외래키:**

- device_id → camera.devices(id) ON DELETE CASCADE

**check_type 값:**

- `reachability` - 연결 가능 여부
- `rtt` - 왕복 시간 (Round Trip Time)
- `temperature` - 온도
- `sd_card` - SD 카드 상태
- `alarm` - 알람 상태
- `stream_quality` - 스트림 품질
- `disk_space` - 디스크 공간

**status 값:**

- `ok` - 정상
- `warning` - 경고
- `critical` - 위험
- `unknown` - 알 수 없음

---

### 2. device_status_history (상태 변경 이력)

**목적:** 카메라 상태 변경 추적

| 컬럼               | 타입      | Null | 기본값            | 설명          |
| ------------------ | --------- | ---- | ----------------- | ------------- |
| `id`               | uuid      | NO   | gen_random_uuid() | 기본키        |
| `device_id`        | uuid      | NO   | -                 | 장치 ID (FK)  |
| `status`           | text      | NO   | -                 | 새 상태       |
| `previous_status`  | text      | YES  | -                 | 이전 상태     |
| `reason`           | text      | YES  | -                 | 변경 사유     |
| `message`          | text      | YES  | -                 | 메시지        |
| `metadata`         | jsonb     | YES  | -                 | 메타데이터    |
| `duration_seconds` | integer   | YES  | -                 | 지속 시간(초) |
| `changed_at`       | timestamp | YES  | now()             | 변경 시간     |
| `created_at`       | timestamp | YES  | now()             | 생성 시간     |
| `updated_at`       | timestamp | YES  | now()             | 수정 시간     |
| `deleted_at`       | timestamp | YES  | -                 | 삭제 시간     |

**외래키:**

- device_id → camera.devices(id) ON DELETE CASCADE

---

## Enum 정의

### camera_device_status

| 값            | 설명            |
| ------------- | --------------- |
| `provisioned` | 프로비저닝 완료 |
| `active`      | 활성            |
| `inactive`    | 비활성          |
| `maintenance` | 유지보수 중     |
| `error`       | 에러 발생       |

### camera_mount_type

| 값       | 설명       |
| -------- | ---------- |
| `dome`   | 돔형       |
| `bullet` | 불릿형     |
| `ptz`    | PTZ 카메라 |
| `other`  | 기타       |

### camera_stream_role

| 값     | 설명          |
| ------ | ------------- |
| `main` | 메인 스트림   |
| `sub1` | 서브 스트림 1 |
| `sub2` | 서브 스트림 2 |
| `sub3` | 서브 스트림 3 |

### camera_protocol_type

| 값       | 설명   |
| -------- | ------ |
| `rtmp`   | RTMP   |
| `rtsp`   | RTSP   |
| `hls`    | HLS    |
| `dash`   | DASH   |
| `webrtc` | WebRTC |

---

## 관계도

```text
┌──────────────────┐
│  models          │
│  ──────────────  │
│  • id (PK)       │
│  • vendor        │
│  • model_code(UK)│
└────────┬─────────┘
         │
         │ 1:N
         ├──────────────┬─────────────────┐
         ▼              ▼                 ▼
┌─────────────┐  ┌──────────────┐  ┌──────────────┐
│ devices     │  │ firmwares    │  │capabilities  │
│  ─────────  │  │  ──────────  │  │  ──────────  │
│  • model_id │  │  • model_id  │  │  • model_id  │
│  • partner_id│  │  • version   │  │  • feature   │
└──────┬──────┘  └──────────────┘  └──────────────┘
       │
       │ 1:N
       ├──────────────┬──────────────┬──────────────┐
       ▼              ▼              ▼              ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│network_      │  │stream_       │  │publish_      │
│ interfaces   │  │ profiles     │  │ targets      │
│  ──────────  │  │  ──────────  │  │  ──────────  │
│  • device_id │  │  • device_id │  │  • device_id │
│  • ip_address│  │  • role      │  │  • protocol  │
└──────────────┘  │  • codec     │  │  • target_url│
                  └──────────────┘  └──────────────┘
       │
       │ 1:N
       ▼
┌──────────────────┐
│ health_checks    │
│  ──────────────  │
│  • device_id     │
│  • check_type    │
│  • status        │
└──────────────────┘
```

---

## 사용 예시

### 1. 카메라 모델 등록

```sql
INSERT INTO camera.models (
  vendor, family, model_code, mount,
  max_resolution, max_fps_main, poe, codec_support
) VALUES (
  'Hikvision', 'DS-2CD20', 'DS-2CD2085G1-I', 'bullet',
  '3840x2160', 30, true, ARRAY['H.264', 'H.265']
);
```

### 2. 카메라 장치 등록

```sql
INSERT INTO camera.devices (
  partner_id, model_id, camera_key, name, status,
  credential_username, credential_password,
  location_label, latitude, longitude
) VALUES (
  'partner-uuid', 'model-uuid', 'CAM-SKYLIFE-001',
  '스카이라이프 로비 카메라', 'active',
  'admin', 'password123',
  '1층 로비', 37.5665, 126.9780
);
```

### 3. 스트림 프로필 추가

```sql
-- 메인 스트림 (고화질)
INSERT INTO camera.stream_profiles (
  device_id, profile_name, stream_role,
  resolution_width, resolution_height, frame_rate, bitrate_kbps,
  codec, stream_url
) VALUES (
  'device-uuid', 'Main Stream', 'main',
  1920, 1080, 30, 4000,
  'H.265', 'rtsp://192.168.1.100/stream1'
);

-- 서브 스트림 (저화질)
INSERT INTO camera.stream_profiles (
  device_id, profile_name, stream_role,
  resolution_width, resolution_height, frame_rate, bitrate_kbps,
  codec, stream_url
) VALUES (
  'device-uuid', 'Sub Stream', 'sub1',
  640, 480, 15, 512,
  'H.264', 'rtsp://192.168.1.100/stream2'
);
```

### 4. 퍼블리시 타겟 설정

```sql
INSERT INTO camera.publish_targets (
  device_id, target_name, target_url, protocol, configuration
) VALUES (
  'device-uuid', 'Main Wowza Server',
  'rtmp://wowza.example.com:1935/live', 'rtmp',
  '{"application": "live", "stream_name": "cam001"}'::jsonb
);
```

### 5. 헬스 체크 기록

```sql
INSERT INTO monitoring.health_checks (
  device_id, check_type, status, response_time_ms
) VALUES (
  'device-uuid', 'reachability', 'online', 45
);
```

---

## 성능 최적화

### 1. 파티셔닝 (헬스 체크)

```sql
-- 월별 파티셔닝
CREATE TABLE monitoring.health_checks_2025_10
  PARTITION OF monitoring.health_checks
  FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
```

### 2. 통계 쿼리

```sql
-- 파트너별 카메라 통계
SELECT p.name as partner_name,
       COUNT(d.id) as camera_count,
       COUNT(d.id) FILTER (WHERE d.status = 'active') as active_cameras
FROM camera.devices d
JOIN partner_service.partners p ON d.partner_id = p.id
WHERE d.deleted_at IS NULL
GROUP BY p.id, p.name
ORDER BY camera_count DESC;

-- 모델별 사용 통계
SELECT m.vendor, m.model_code, COUNT(d.id) as device_count
FROM camera.models m
LEFT JOIN camera.devices d ON m.id = d.model_id
WHERE m.deleted_at IS NULL
GROUP BY m.id, m.vendor, m.model_code
ORDER BY device_count DESC;

-- 헬스 체크 성공률
SELECT device_id,
       COUNT(*) as total_checks,
       COUNT(*) FILTER (WHERE status = 'online') as successful,
       ROUND(COUNT(*) FILTER (WHERE status = 'online') * 100.0 / COUNT(*), 2) as uptime_percent
FROM monitoring.health_checks
WHERE checked_at > NOW() - INTERVAL '24 hours'
GROUP BY device_id;
```

---

## 유지보수

### 1. 오래된 헬스 체크 정리

```sql
DELETE FROM monitoring.health_checks
WHERE checked_at < NOW() - INTERVAL '30 days';
```

### 2. 상태 이력 정리

```sql
DELETE FROM monitoring.device_status_history
WHERE changed_at < NOW() - INTERVAL '180 days';
```

---

## 보안 고려사항

### 1. 카메라 인증 정보 암호화

```sql
-- credential_password는 평문 저장 주의
-- 애플리케이션 레벨에서 암호화 권장
```

### 2. 스트림 URL 접근 제어

```sql
-- RTSP URL에 인증 정보 포함 시 로깅 주의
-- 민감한 정보는 metadata 필드에 암호화하여 저장
```

---

**Last Updated:** 2025-10-11  
**Version:** 1.0.0  
**Database Version:** PostgreSQL 16.10
