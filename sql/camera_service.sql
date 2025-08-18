-- camera_service_improved.sql
-- Solo Lite - Camera Service 스키마 정의
-- 공통 권장사항(soft delete, updated_at 트리거 등) 반영 + 전체 주석 추가

-- =====================================================================
-- 스키마 및 확장 설정
-- =====================================================================
CREATE SCHEMA IF NOT EXISTS camera;
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid() 등 UUID 관련 함수

-- =====================================================================
-- ENUM 정의 (카메라 상태, 프로토콜, NIC 타입, 스트림 역할, 마운트 타입)
-- =====================================================================
DO $$
BEGIN
  -- 카메라 상태
  -- - provisioned: 장치 등록만 완료(미배포/미운영)
  -- - active: 운영 중
  -- - inactive: 일시 중지(전원/네트워크/운영정책)
  -- - decommissioned: 폐기/반납/운영종료
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'camera_status') THEN
    CREATE TYPE camera.camera_status AS ENUM ('provisioned', 'active', 'inactive', 'decommissioned');
  END IF;

  -- 퍼블리시/인제스트 프로토콜
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'publish_protocol') THEN
    CREATE TYPE camera.publish_protocol AS ENUM ('rtmp', 'rtsp', 'srt', 'rist');
  END IF;

  -- 네트워크 인터페이스 타입
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'net_if_type') THEN
    CREATE TYPE camera.net_if_type AS ENUM ('ethernet', 'wifi', 'cellular');
  END IF;

  -- 스트림 역할 (메인/서브 프로파일 구분)
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'stream_role') THEN
    CREATE TYPE camera.stream_role AS ENUM ('main', 'sub1', 'sub2', 'sub3');
  END IF;

  -- 카메라 마운트 타입(설치 형태)
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mount_type') THEN
    CREATE TYPE camera.mount_type AS ENUM ('dome', 'bullet', 'ptz', 'box', 'turret', 'other');
  END IF;
END$$;

-- =====================================================================
-- updated_at 자동 갱신 트리거 함수 (camera 스키마 전용)
-- =====================================================================
CREATE OR REPLACE FUNCTION camera.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 카메라 모델 카탈로그 (데이터시트 기반 정규화)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.models (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),     -- 모델 PK
  vendor            TEXT NOT NULL,                                  -- 제조사 (예: Dahua)
  family            TEXT,                                           -- 제품군/시리즈 (예: WizMind)
  model_code        TEXT NOT NULL,                                  -- 모델 코드 (예: HFW4841T-ZAS)
  mount             camera.mount_type NOT NULL DEFAULT 'other',     -- 마운트 타입(돔/불릿/PTZ 등)
  sensor_inches     NUMERIC(4,2),                                   -- 센서 크기(인치 환산, 예 0.28 ≒ 1/2.8")
  max_resolution    TEXT,                                           -- 최대 해상도(문자: 3840x2160)
  max_fps_main      INTEGER,                                        -- 메인 스트림 최대 FPS
  varifocal_range   TEXT,                                           -- 가변초점 범위(예: 2.7–13.5mm)
  aperture_max      TEXT,                                           -- 최대 조리개(예: F1.5)
  ir_distance_m     INTEGER,                                        -- IR 거리(m)
  wdr_db            INTEGER,                                        -- WDR 성능(dB)
  audio_in_out      TEXT,                                           -- 오디오 입출력 사양
  alarm_in_out      TEXT,                                           -- 알람 입출력 사양
  sd_max_gb         INTEGER,                                        -- MicroSD 최대 용량(GB)
  protection_ip     TEXT,                                           -- 방수/방진 등급(IP67 등)
  protection_ik     TEXT,                                           -- 내충격 등급(IK10 등)
  poe               BOOLEAN,                                        -- PoE 지원 여부
  power_12vdc       BOOLEAN,                                        -- 12V DC 지원 여부
  codec_support     TEXT[],                                         -- 지원 코덱(H.264/H.265/MJPEG 등)
  onvif_profiles    TEXT[],                                         -- ONVIF 프로파일(S/G/T 등)
  protocols         TEXT[],                                         -- 주요 네트워크 프로토콜(RTSP/RTMP 등)
  operating_temp    TEXT,                                           -- 동작 온도 범위
  total_bw_mbps     INTEGER,                                        -- 총 대역폭(Mbps)
  notes             TEXT,                                           -- 비고/메모
  extra             JSONB,                                          -- 벤더 특화 속성(자유 형식)
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),             -- 생성 일시
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),             -- 갱신 일시(트리거 갱신)
  deleted_at        TIMESTAMPTZ,                                    -- 소프트 삭제 일시(NULL=유효)
  UNIQUE (vendor, model_code)
);
COMMENT ON TABLE camera.models IS '카메라 모델 카탈로그(데이터시트 기반 정규화 테이블)';
CREATE INDEX IF NOT EXISTS idx_models_vendor_model ON camera.models(vendor, model_code);
CREATE INDEX IF NOT EXISTS idx_camera_models_deleted ON camera.models(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_models_update ON camera.models;
CREATE TRIGGER trg_camera_models_update
BEFORE UPDATE ON camera.models
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 카메라 장치 인벤토리(파트너 소속 장치, 외부 FK 없이 partner_id만 저장)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.devices (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),          -- 장치 PK
  partner_id          UUID NOT NULL,                                       -- 소속 파트너(외부 FK 없음)
  model_id            UUID NOT NULL REFERENCES camera.models(id) ON DELETE RESTRICT, -- 모델 FK
  camera_key          TEXT NOT NULL UNIQUE,                                -- 장치 고유키(플랫폼 내 인증/제어용)
  name                TEXT,                                                -- 표시명
  status              camera.camera_status NOT NULL DEFAULT 'provisioned', -- 운영 상태
  credential_username TEXT,                                                -- 장치 접근 계정(아이디)
  location_label      TEXT,                                                -- 장소 라벨(구장/코트/게이트 등)
  latitude            NUMERIC(9,6),                                        -- 위도
  longitude           NUMERIC(9,6),                                        -- 경도
  install_height_m    NUMERIC(5,2),                                        -- 설치 높이(m)
  orientation_deg     NUMERIC(6,2),                                        -- 방향값(북=0, 시계방향 deg)
  tags                TEXT[],                                              -- 태그 배열
  meta                JSONB,                                               -- 자유 메타(JSON)
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at          TIMESTAMPTZ
);
COMMENT ON TABLE camera.devices IS '카메라 장치 인벤토리(파트너 소속/위치/상태/접근정보 등)';
CREATE INDEX IF NOT EXISTS idx_devices_partner ON camera.devices(partner_id);
CREATE INDEX IF NOT EXISTS idx_devices_status ON camera.devices(status);
CREATE INDEX IF NOT EXISTS idx_camera_devices_deleted ON camera.devices(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_devices_update ON camera.devices;
CREATE TRIGGER trg_camera_devices_update
BEFORE UPDATE ON camera.devices
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 네트워크 인터페이스(장치당 복수 NIC 지원, 관리/미디어망 분리 시 활용)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.network_interfaces (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),          -- NIC PK
  device_id       UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE, -- 소속 장치
  if_type         camera.net_if_type NOT NULL DEFAULT 'ethernet',      -- 타입(ethernet/wifi/cellular)
  mac_address     TEXT,                                                -- MAC 주소
  ipv4_address    INET,                                                -- IPv4 주소
  ipv4_gateway    INET,                                                -- 게이트웨이
  ipv4_netmask    INET,                                                -- 넷마스크
  vlan_id         INTEGER,                                             -- VLAN ID(미디어망/운영망 분리)
  poe_enabled     BOOLEAN,                                             -- PoE 공급 여부(스위치 측)
  mtu             INTEGER,                                             -- MTU(예: 1500/9000)
  dns_servers     INET[],                                              -- DNS 목록
  ntp_servers     TEXT[],                                              -- NTP 서버 목록
  reachable       BOOLEAN,                                             -- 최근 헬스체크 결과(도달성)
  last_checked_at TIMESTAMPTZ,                                         -- 마지막 점검 시각
  notes           TEXT,                                                -- 비고(배선/포트/스위치메모)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at      TIMESTAMPTZ
);
COMMENT ON TABLE camera.network_interfaces IS '장치별 NIC 정보(IP/VLAN/MTU/NTP/DNS/Reachability)';
CREATE INDEX IF NOT EXISTS idx_netif_device ON camera.network_interfaces(device_id);
CREATE INDEX IF NOT EXISTS idx_camera_netif_deleted ON camera.network_interfaces(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_netif_update ON camera.network_interfaces;
CREATE TRIGGER trg_camera_netif_update
BEFORE UPDATE ON camera.network_interfaces
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 스트림 프로필(장치별 메인/서브 스트림 설정: 코덱/해상도/FPS/비트레이트 등)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.stream_profiles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),          -- 프로필 PK
  device_id       UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE, -- 장치 FK
  role            camera.stream_role NOT NULL,                         -- main/sub1/sub2/sub3
  codec           TEXT NOT NULL,                                       -- 코덱(H.264/H.265 등)
  resolution      TEXT NOT NULL,                                       -- 해상도(예: 3840x2160)
  fps             INTEGER NOT NULL,                                    -- 프레임레이트
  bitrate_kbps    INTEGER,                                             -- 타깃 비트레이트(Kbps)
  gop             INTEGER,                                             -- GOP 크기
  profile_name    TEXT,                                                -- 벤더 프로파일명
  rotation_deg    INTEGER,                                             -- 회전(0/90/180/270)
  roi_regions     JSONB,                                               -- ROI 영역 정의(JSON)
  dnr_3d          BOOLEAN,                                             -- 3D DNR 사용
  wdr_mode        TEXT,                                                -- WDR 모드/레벨
  ssa_enabled     BOOLEAN,                                             -- Scene Self-Adaptation
  smart_codec     BOOLEAN,                                             -- Smart H.264+/H.265+ 등
  ai_codec        BOOLEAN,                                             -- AI H.264/H.265 사용여부
  extra           JSONB,                                               -- 기타(샤픈/디포그 등)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at      TIMESTAMPTZ,
  UNIQUE (device_id, role)                                             -- 장치당 각 역할 1개 제한
);
COMMENT ON TABLE camera.stream_profiles IS '장치별 스트림 설정(코덱/해상도/FPS/ROI/WDR/AI코덱 등)';
CREATE INDEX IF NOT EXISTS idx_stream_device ON camera.stream_profiles(device_id);
CREATE INDEX IF NOT EXISTS idx_camera_stream_profiles_deleted ON camera.stream_profiles(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_stream_profiles_update ON camera.stream_profiles;
CREATE TRIGGER trg_camera_stream_profiles_update
BEFORE UPDATE ON camera.stream_profiles
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 퍼블리시 타깃(장치 → 인제스트/중계 목적지: RTMP/RTSP/SRT/RIST)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.publish_targets (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),        -- 타깃 PK
  device_id        UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE, -- 장치 FK
  protocol         camera.publish_protocol NOT NULL DEFAULT 'rtmp',   -- 프로토콜
  name             TEXT NOT NULL,                                     -- 타깃명(설정 라벨)
  host             TEXT NOT NULL,                                     -- 호스트/도메인
  port             INTEGER,                                           -- 포트(옵션)
  app              TEXT,                                              -- 앱 경로(예: live)
  stream_key       TEXT,                                              -- 스트림키/경로
  username_ref     TEXT,                                              -- 사용자명/시크릿 참조 키
  querystring      TEXT,                                              -- 추가 쿼리(옵션)
  is_primary       BOOLEAN NOT NULL DEFAULT FALSE,                    -- 기본 타깃 여부
  enabled          BOOLEAN NOT NULL DEFAULT TRUE,                     -- 활성화 여부
  priority         INTEGER NOT NULL DEFAULT 100,                      -- 우선순위(낮을수록 상위)
  extra            JSONB,                                             -- 기타(백업/DR 정보 등)
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at       TIMESTAMPTZ
);
COMMENT ON TABLE camera.publish_targets IS '장치별 퍼블리시/인제스트 타깃(RTMP/RTSP/SRT/RIST)';
CREATE INDEX IF NOT EXISTS idx_publish_device ON camera.publish_targets(device_id);
CREATE INDEX IF NOT EXISTS idx_publish_enabled ON camera.publish_targets(enabled, priority);
CREATE INDEX IF NOT EXISTS idx_camera_publish_targets_deleted ON camera.publish_targets(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_publish_targets_update ON camera.publish_targets;
CREATE TRIGGER trg_camera_publish_targets_update
BEFORE UPDATE ON camera.publish_targets
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 모델 능력치(스펙 요약 JSON: 코덱/프로파일/최대 스트림 수/SDK 기능 등)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.model_capabilities (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),            -- PK
  model_id     UUID NOT NULL REFERENCES camera.models(id) ON DELETE CASCADE, -- 모델 FK(Unique)
  capabilities JSONB NOT NULL,                                        -- 능력치 JSON(검색 대상)
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at   TIMESTAMPTZ,
  UNIQUE (model_id)
);
COMMENT ON TABLE camera.model_capabilities IS '모델별 기능/능력치 JSON(코덱/프로파일/스트림/AI 등)';
CREATE INDEX IF NOT EXISTS idx_model_caps_gin ON camera.model_capabilities USING GIN (capabilities jsonb_path_ops);
CREATE INDEX IF NOT EXISTS idx_camera_model_capabilities_deleted ON camera.model_capabilities(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_model_capabilities_update ON camera.model_capabilities;
CREATE TRIGGER trg_camera_model_capabilities_update
BEFORE UPDATE ON camera.model_capabilities
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 펌웨어 관리(설치/릴리즈 이력, 장치별 버전 추적)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.firmwares (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),           -- PK
  device_id     UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE, -- 장치 FK
  version       TEXT NOT NULL,                                        -- 펌웨어 버전
  released_at   TIMESTAMPTZ,                                          -- 릴리즈 일시(벤더 기준)
  installed_at  TIMESTAMPTZ,                                          -- 설치 일시
  notes         TEXT,                                                 -- 비고(릴리즈 노트/이슈)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ
);
COMMENT ON TABLE camera.firmwares IS '장치별 펌웨어 릴리즈/설치 이력';
CREATE INDEX IF NOT EXISTS idx_fw_device ON camera.firmwares(device_id);
CREATE INDEX IF NOT EXISTS idx_camera_firmwares_deleted ON camera.firmwares(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_firmwares_update ON camera.firmwares;
CREATE TRIGGER trg_camera_firmwares_update
BEFORE UPDATE ON camera.firmwares
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 헬스체크(장치 상태/온도/SD상태/RTT/알람 등 주기 수집)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.health_checks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),         -- PK
  device_id       UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE, -- 장치 FK
  checked_at      TIMESTAMPTZ NOT NULL DEFAULT now(),                 -- 점검 시각
  reachable       BOOLEAN,                                            -- 도달성(핑/RTSP/HTTP 등)
  rtt_ms          INTEGER,                                            -- 왕복 지연(ms)
  temperature_c   NUMERIC(5,2),                                       -- 내부 온도(가능 시)
  sd_health       TEXT,                                               -- SD카드 상태(없음/정상/오류)
  last_alarm_code TEXT,                                               -- 마지막 알람 코드/유형
  extra           JSONB,                                              -- 추가 계측값(JSON)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at      TIMESTAMPTZ
);
COMMENT ON TABLE camera.health_checks IS '장치 주기 헬스체크(Reachability/RTT/온도/SD/알람)';
CREATE INDEX IF NOT EXISTS idx_health_device_time ON camera.health_checks(device_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_camera_health_checks_deleted ON camera.health_checks(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_health_checks_update ON camera.health_checks;
CREATE TRIGGER trg_camera_health_checks_update
BEFORE UPDATE ON camera.health_checks
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 감사 로그(Audit) - 행위 주체/행위/대상/메타, 규정 준수 및 추적
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.audit_logs (
  id            BIGSERIAL PRIMARY KEY,                                -- 증가 PK
  actor_type    TEXT NOT NULL,                                        -- 주체 타입(user/system/service 등)
  actor_id      TEXT,                                                 -- 주체 식별자(사용자ID/서비스명)
  action        TEXT NOT NULL,                                        -- 수행 동작(예: device.update)
  target_type   TEXT,                                                 -- 대상 타입(device/model 등)
  target_id     TEXT,                                                 -- 대상 식별자(UUID/키)
  meta          JSONB,                                                -- 추가 정보(JSON)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ
);
COMMENT ON TABLE camera.audit_logs IS '카메라 도메인 변경/접근 이력(감사/포렌식/규정준수)';
CREATE INDEX IF NOT EXISTS idx_cam_audit_time ON camera.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_camera_audit_logs_deleted ON camera.audit_logs(deleted_at);
DROP TRIGGER IF EXISTS trg_camera_audit_logs_update ON camera.audit_logs;
CREATE TRIGGER trg_camera_audit_logs_update
BEFORE UPDATE ON camera.audit_logs
FOR EACH ROW EXECUTE FUNCTION camera.set_updated_at();

-- =====================================================================
-- 장치 상태 변경 이력(상태 전이 추적: 이전/신규/시각/담당자/메모)
-- =====================================================================
CREATE TABLE IF NOT EXISTS camera.device_status_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),         -- PK
  device_id       UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE, -- 장치 FK
  previous_status camera.camera_status NOT NULL,                      -- 변경 전 상태
  new_status      camera.camera_status NOT NULL,                      -- 변경 후 상태
  changed_at      TIMESTAMPTZ NOT NULL DEFAULT now(),                 -- 변경 시각
  changed_by      TEXT,                                               -- 변경 주체(사용자/서비스)
  notes           TEXT                                                -- 비고(사유/요청ID 등)
);
COMMENT ON TABLE camera.device_status_history IS '장치 상태 전이 이력(승인/배포/복구/폐기 등)';
CREATE INDEX IF NOT EXISTS idx_device_status_history_device ON camera.device_status_history(device_id);
CREATE INDEX IF NOT EXISTS idx_device_status_history_changed_at ON camera.device_status_history(changed_at);

-- =====================================================================
-- 스키마/테이블 주석(요약)
-- =====================================================================
COMMENT ON SCHEMA camera IS 'Solo Lite - Camera Service (MSA 분리형)';
COMMENT ON TABLE camera.models IS '카메라 모델 카탈로그(데이터시트 기반)';
COMMENT ON TABLE camera.devices IS '카메라 장치 인벤토리(파트너 UUID 참조, 외부 FK 없음)';
COMMENT ON TABLE camera.stream_profiles IS '장치별 스트림 설정(main/sub)';
COMMENT ON TABLE camera.publish_targets IS '장치별 퍼블리시 목적지(RTMP/RTSP/SRT/RIST)';
COMMENT ON TABLE camera.model_capabilities IS '모델 기능/능력치 JSON(검색 최적화용 GIN)';
COMMENT ON TABLE camera.firmwares IS '장치별 펌웨어 릴리즈/설치 이력';
COMMENT ON TABLE camera.health_checks IS '장치 헬스체크(Reachability/RTT/온도/SD/알람 등)';
COMMENT ON TABLE camera.audit_logs IS '감사 로그(행위/대상/메타/타임라인)';
COMMENT ON TABLE camera.device_status_history IS '장치 상태 전이 이력(변경 추적)';
