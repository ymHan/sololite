-- =====================================================================
-- camera_service.sql  (PostgreSQL / MSA 완전 분리형)
-- =====================================================================

CREATE SCHEMA IF NOT EXISTS camera;

-- ---------------------------------------------------------------------
-- 공통 enum
-- ---------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'camera_status') THEN
    CREATE TYPE camera.camera_status AS ENUM ('provisioned', 'active', 'inactive', 'decommissioned');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'publish_protocol') THEN
    CREATE TYPE camera.publish_protocol AS ENUM ('rtmp', 'rtsp', 'srt', 'rist');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'net_if_type') THEN
    CREATE TYPE camera.net_if_type AS ENUM ('ethernet', 'wifi', 'cellular');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'stream_role') THEN
    CREATE TYPE camera.stream_role AS ENUM ('main', 'sub1', 'sub2', 'sub3');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mount_type') THEN
    CREATE TYPE camera.mount_type AS ENUM ('dome', 'bullet', 'ptz', 'box', 'turret', 'other');
  END IF;
END$$;

-- ---------------------------------------------------------------------
-- 카메라 모델 카탈로그
-- (데이터시트 값 입력용: 제조사/모델명/센서/최대해상도/IR/WDR/코덱/보호등급 등)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS camera.models (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor            TEXT NOT NULL,              -- 예: 'Dahua'
  family            TEXT,                       -- 예: 'WizMind 4 Series'
  model_code        TEXT NOT NULL,              -- 예: 'DH-IPC-HFW4841T-ZAS', 'DH-IPC-HDBW4841R-ZAS'
  mount             camera.mount_type NOT NULL DEFAULT 'other',
  sensor_inches     NUMERIC(4,2),               -- 예: 1/2.8" -> 0.50 로 저장하거나 주석/notes로 보완
  max_resolution    TEXT,                       -- 예: '3840x2160'
  max_fps_main      INTEGER,                    -- 예: 30
  varifocal_range   TEXT,                       -- 예: '2.7–13.5mm'
  aperture_max      TEXT,                       -- 예: 'F1.5'
  ir_distance_m     INTEGER,                    -- 예: 40, 60
  wdr_db            INTEGER,                    -- 예: 120
  audio_in_out      TEXT,                       -- 예: '1in/1out', 'Built-in MIC'
  alarm_in_out      TEXT,                       -- 예: '1in/1out'
  sd_max_gb         INTEGER,                    -- 예: 256, 512
  protection_ip     TEXT,                       -- 예: 'IP67'
  protection_ik     TEXT,                       -- 예: 'IK10'
  poe               BOOLEAN,                    -- 802.3af 지원 여부
  power_12vdc       BOOLEAN,
  codec_support     TEXT[],                     -- 예: {'H.265','H.264','MJPEG','AI H.265','AI H.264'}
  onvif_profiles    TEXT[],                     -- 예: {'S','G','T'}
  protocols         TEXT[],                     -- 예: {'RTSP','RTMP','RTP','HTTP','HTTPS', ...}
  operating_temp    TEXT,                       -- 예: '-30°C~60°C'
  total_bw_mbps     INTEGER,                    -- 대역폭 스펙 표기(옵션)
  notes             TEXT,                       -- 비고
  extra             JSONB,                      -- 원문 스펙을 JSON으로 보관(유연성)
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (vendor, model_code)
);
CREATE INDEX IF NOT EXISTS idx_models_vendor_model ON camera.models(vendor, model_code);

-- ---------------------------------------------------------------------
-- 카메라 장치(인벤토리)
-- partner_id는 외부 서비스 참조용 UUID 문자열 (FK 없음)
-- 자격증명은 auth-service에서 관리. 여기서는 credential_username만 참조(선택)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS camera.devices (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id          UUID NOT NULL,
  model_id            UUID NOT NULL REFERENCES camera.models(id) ON DELETE RESTRICT,
  camera_key          TEXT NOT NULL UNIQUE,   -- 외부 키 (예: CH-000123)
  name                TEXT,                   -- 표시용 명칭
  status              camera.camera_status NOT NULL DEFAULT 'provisioned',
  credential_username TEXT,                   -- auth-service에 등록된 소스 계정명(비밀번호는 없음)
  location_label      TEXT,                   -- 경기장/코트/게이트 등
  latitude            NUMERIC(9,6),
  longitude           NUMERIC(9,6),
  install_height_m    NUMERIC(5,2),
  orientation_deg     NUMERIC(6,2),           -- 방위각
  tags                TEXT[],                 -- 자유 태깅
  meta                JSONB,                  -- 자유 확장 필드
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_devices_partner ON camera.devices(partner_id);
CREATE INDEX IF NOT EXISTS idx_devices_status ON camera.devices(status);

-- ---------------------------------------------------------------------
-- 네트워크 인터페이스(복수 NIC 지원)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS camera.network_interfaces (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id       UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE,
  if_type         camera.net_if_type NOT NULL DEFAULT 'ethernet',
  mac_address     TEXT,
  ipv4_address    INET,
  ipv4_gateway    INET,
  ipv4_netmask    INET,
  vlan_id         INTEGER,
  poe_enabled     BOOLEAN,               -- PoE 사용 여부(스위치 측)
  mtu             INTEGER,
  dns_servers     INET[],
  ntp_servers     TEXT[],
  reachable       BOOLEAN DEFAULT NULL,  -- 헬스체크 결과
  last_checked_at TIMESTAMPTZ,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_netif_device ON camera.network_interfaces(device_id);

-- ---------------------------------------------------------------------
-- 스트림 프로필(모델별/장치별 메인·서브 스트림 설정)
-- 예: main(4K@30), sub1(1080p), sub2(720p)...
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS camera.stream_profiles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id       UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE,
  role            camera.stream_role NOT NULL,        -- main | sub1 | sub2 | sub3
  codec           TEXT NOT NULL,                      -- 'H.265' | 'H.264' | 'MJPEG' 등
  resolution      TEXT NOT NULL,                      -- '3840x2160' 등
  fps             INTEGER NOT NULL,                   -- 프레임레이트
  bitrate_kbps    INTEGER,                            -- CBR/VBR 상한
  gop             INTEGER,                            -- GOP 길이(프레임 수)
  profile_name    TEXT,                               -- 장치 내부 프로필명(선택)
  rotation_deg    INTEGER,                            -- 0/90/180/270
  roi_regions     JSONB,                              -- ROI 영역 정의(옵션)
  dnr_3d          BOOLEAN,                            -- 3D NR 사용
  wdr_mode        TEXT,                               -- 'on/off' 혹은 '120dB'
  ssa_enabled     BOOLEAN,                            -- Scene Self-Adaptation
  smart_codec     BOOLEAN,                            -- Smart H.265+/H.264+
  ai_codec        BOOLEAN,                            -- AI H.265/AI H.264
  extra           JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (device_id, role)
);
CREATE INDEX IF NOT EXISTS idx_stream_device ON camera.stream_profiles(device_id);

-- ---------------------------------------------------------------------
-- 퍼블리시 타깃(인제스트/중계 목적지)
-- Wowza, FOS(오버레이), MediaMTX 등으로 송출할 목적지 목록
-- 비밀번호는 저장하지 않음( auth-service 또는 장치 내부에만 존재 )
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS camera.publish_targets (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id        UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE,
  protocol         camera.publish_protocol NOT NULL DEFAULT 'rtmp',
  name             TEXT NOT NULL,           -- 예: 'wowza-live', 'fos-overlay'
  host             TEXT NOT NULL,           -- 예: 'wowza-01.svc.local'
  port             INTEGER,                 -- 예: 1935
  app              TEXT,                    -- 예: 'live'
  stream_key       TEXT,                    -- 예: 'ch-000123' (필요 시)
  username_ref     TEXT,                    -- 자격증명 레퍼런스(계정명 등)
  querystring      TEXT,                    -- 예: 'token=xxx' (Playback용과 혼동 주의)
  is_primary       BOOLEAN NOT NULL DEFAULT FALSE,
  enabled          BOOLEAN NOT NULL DEFAULT TRUE,
  priority         INTEGER NOT NULL DEFAULT 100, -- 낮을수록 우선
  extra            JSONB,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_publish_device ON camera.publish_targets(device_id);
CREATE INDEX IF NOT EXISTS idx_publish_enabled ON camera.publish_targets(enabled, priority);

-- ---------------------------------------------------------------------
-- 기능/이벤트/스토리지/보안 등 모델 레벨의 정규칼럼으로 커버 못하는 항목 저장
-- (데이터시트 원문을 그대로 JSON으로 보관 → 검색을 위해 key 인덱스 생성 권장)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS camera.model_capabilities (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id     UUID NOT NULL REFERENCES camera.models(id) ON DELETE CASCADE,
  capabilities JSONB NOT NULL,  -- 예: {"ivss":["tripwire","intrusion"],"face_detection":true,"sd":{"max_gb":512}, ...}
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (model_id)
);
CREATE INDEX IF NOT EXISTS idx_model_caps_gin ON camera.model_capabilities USING GIN (capabilities jsonb_path_ops);

-- ---------------------------------------------------------------------
-- 운영/펌웨어/상태 모니터링(선택)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS camera.firmwares (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id     UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE,
  version       TEXT NOT NULL,
  released_at   TIMESTAMPTZ,
  installed_at  TIMESTAMPTZ,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fw_device ON camera.firmwares(device_id);

CREATE TABLE IF NOT EXISTS camera.health_checks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id       UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE,
  checked_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  reachable       BOOLEAN,
  rtt_ms          INTEGER,
  temperature_c   NUMERIC(5,2),
  sd_health       TEXT,         -- 'ok','full','error' 등
  last_alarm_code TEXT,
  extra           JSONB
);
CREATE INDEX IF NOT EXISTS idx_health_device_time ON camera.health_checks(device_id, checked_at DESC);

-- ---------------------------------------------------------------------
-- 감사 로그(선택: 수정 이력 추적)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS camera.audit_logs (
  id            BIGSERIAL PRIMARY KEY,
  actor_type    TEXT NOT NULL,        -- 'user'|'service'|'device'
  actor_id      TEXT,
  action        TEXT NOT NULL,        -- 'device.create','stream.update','target.add', ...
  target_type   TEXT,
  target_id     TEXT,
  meta          JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cam_audit_time ON camera.audit_logs(created_at DESC);

-- ---------------------------------------------------------------------
-- 시드/가드(선택)
-- ---------------------------------------------------------------------
COMMENT ON SCHEMA camera IS 'Solo Lite - Camera Service (MSA 분리형)';
COMMENT ON TABLE camera.models IS '카메라 모델 카탈로그(데이터시트 기반)';
COMMENT ON TABLE camera.devices IS '카메라 장치 인벤토리(파트너 UUID 참조, 외부 FK 없음)';
COMMENT ON TABLE camera.stream_profiles IS '장치별 스트림 설정(main/sub)';
COMMENT ON TABLE camera.publish_targets IS '장치별 퍼블리시 목적지(RTMP/RTSP 등)';
