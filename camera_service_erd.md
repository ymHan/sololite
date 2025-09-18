# Camera Service ERD

## 데이터베이스 스키마 다이어그램

```mermaid
erDiagram
    %% ENUM Types
    CAMERA_STATUS {
        provisioned
        active
        inactive
        decommissioned
    }
    
    PUBLISH_PROTOCOL {
        rtmp
        rtsp
        srt
        rist
    }
    
    NET_IF_TYPE {
        ethernet
        wifi
        cellular
    }
    
    STREAM_ROLE {
        main
        sub1
        sub2
        sub3
    }
    
    MOUNT_TYPE {
        dome
        bullet
        ptz
        box
        turret
        other
    }

    %% Core Tables
    MODELS {
        uuid id PK
        text vendor
        text family
        text model_code
        mount_type mount
        numeric sensor_inches
        text max_resolution
        integer max_fps_main
        text varifocal_range
        text aperture_max
        integer ir_distance_m
        integer wdr_db
        text audio_in_out
        text alarm_in_out
        integer sd_max_gb
        text protection_ip
        text protection_ik
        boolean poe
        boolean power_12vdc
        text_array codec_support
        text_array onvif_profiles
        text_array protocols
        text operating_temp
        integer total_bw_mbps
        text notes
        jsonb extra
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    DEVICES {
        uuid id PK
        uuid partner_id
        uuid model_id FK
        text camera_key UK
        text name
        camera_status status
        text credential_username
        text location_label
        numeric latitude
        numeric longitude
        numeric install_height_m
        numeric orientation_deg
        text_array tags
        jsonb meta
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    NETWORK_INTERFACES {
        uuid id PK
        uuid device_id FK
        net_if_type if_type
        text mac_address
        inet ipv4_address
        inet ipv4_gateway
        inet ipv4_netmask
        integer vlan_id
        boolean poe_enabled
        integer mtu
        inet_array dns_servers
        text_array ntp_servers
        boolean reachable
        timestamptz last_checked_at
        text notes
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    STREAM_PROFILES {
        uuid id PK
        uuid device_id FK
        stream_role role
        text codec
        text resolution
        integer fps
        integer bitrate_kbps
        integer gop
        text profile_name
        integer rotation_deg
        jsonb roi_regions
        boolean dnr_3d
        text wdr_mode
        boolean ssa_enabled
        boolean smart_codec
        boolean ai_codec
        jsonb extra
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    PUBLISH_TARGETS {
        uuid id PK
        uuid device_id FK
        publish_protocol protocol
        text name
        text host
        integer port
        text app
        text stream_key
        text username_ref
        text querystring
        boolean is_primary
        boolean enabled
        integer priority
        jsonb extra
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    MODEL_CAPABILITIES {
        uuid id PK
        uuid model_id FK
        jsonb capabilities
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    FIRMWARES {
        uuid id PK
        uuid device_id FK
        text version
        timestamptz released_at
        timestamptz installed_at
        text notes
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    HEALTH_CHECKS {
        uuid id PK
        uuid device_id FK
        timestamptz checked_at
        boolean reachable
        integer rtt_ms
        numeric temperature_c
        text sd_health
        text last_alarm_code
        jsonb extra
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    AUDIT_LOGS {
        bigserial id PK
        text actor_type
        text actor_id
        text action
        text target_type
        text target_id
        jsonb meta
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    DEVICE_STATUS_HISTORY {
        uuid id PK
        uuid device_id FK
        camera_status previous_status
        camera_status new_status
        timestamptz changed_at
        text changed_by
        text notes
    }

    %% Relationships
    MODELS ||--o{ DEVICES : "has"
    DEVICES ||--o{ NETWORK_INTERFACES : "has"
    DEVICES ||--o{ STREAM_PROFILES : "has"
    DEVICES ||--o{ PUBLISH_TARGETS : "has"
    MODELS ||--o| MODEL_CAPABILITIES : "has"
    DEVICES ||--o{ FIRMWARES : "has"
    DEVICES ||--o{ HEALTH_CHECKS : "has"
    DEVICES ||--o{ DEVICE_STATUS_HISTORY : "has"
```

## 테이블 설명

### 핵심 엔티티

1. **MODELS** - 카메라 모델 카탈로그
   - 제조사, 모델 코드, 스펙 정보 저장
   - 정규화된 모델 정보로 중복 방지

2. **DEVICES** - 카메라 장치 인벤토리
   - 파트너 소속 장치 정보
   - 위치, 상태, 접근 정보 관리

### 설정 및 구성

3. **NETWORK_INTERFACES** - 네트워크 인터페이스
   - 장치별 NIC 정보 (IP, VLAN, MTU 등)
   - 관리망/미디어망 분리 지원

4. **STREAM_PROFILES** - 스트림 프로필
   - 메인/서브 스트림 설정
   - 코덱, 해상도, FPS, ROI 등

5. **PUBLISH_TARGETS** - 퍼블리시 타깃
   - RTMP/RTSP/SRT/RIST 목적지 설정
   - 우선순위 및 백업 설정

### 기능 및 능력

6. **MODEL_CAPABILITIES** - 모델 능력치
   - JSON 형태로 기능/능력치 저장
   - GIN 인덱스로 검색 최적화

### 관리 및 모니터링

7. **FIRMWARES** - 펌웨어 관리
   - 장치별 펌웨어 설치/릴리즈 이력

8. **HEALTH_CHECKS** - 헬스체크
   - 주기적 상태 점검 (도달성, 온도, SD카드 등)

9. **AUDIT_LOGS** - 감사 로그
   - 모든 변경/접근 이력 추적

10. **DEVICE_STATUS_HISTORY** - 상태 변경 이력
    - 장치 상태 전이 추적

## 주요 특징

- **Soft Delete**: 모든 테이블에 `deleted_at` 컬럼으로 논리 삭제 지원
- **자동 갱신**: `updated_at` 트리거로 자동 갱신
- **JSONB 활용**: 확장 가능한 메타데이터 저장
- **인덱스 최적화**: 검색 성능을 위한 다양한 인덱스
- **ENUM 타입**: 데이터 무결성을 위한 열거형 사용
