-- media_service.sql
-- DB: media_service (포착 플랫폼의 VOD/클립/썸네일 등 미디어 데이터 관리를 위한 스키마)

-- 확장: UUID 생성을 위해 pgcrypto 사용
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- public 스키마 사용
SET search_path TO public;

-- -------------------------------------------------------------------
-- ENUM 정의
-- 비디오 및 클립 상태를 나타내는 열거형
-- ingest    : 업로드 중이거나 가져오는 중인 영상
-- processing: 후처리(트랜스코딩/클립화 등) 중
-- ready     : 재생/배포 가능한 상태
-- archived  : 장기 보관용으로 아카이브된 상태
-- failed    : 처리 실패
-- deleted   : 논리적으로 삭제된 상태
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'video_status' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE video_status AS ENUM (
      'ingest',
      'processing',
      'ready',
      'archived',
      'failed',
      'deleted'
    );
  END IF;
END$$;

-- -------------------------------------------------------------------
-- 공용 함수: updated_at 자동 갱신
-- 모든 테이블에서 BEFORE UPDATE 트리거로 사용
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -------------------------------------------------------------------
-- TABLE: videos
-- 개별 VOD 파일 및 메타데이터를 저장
CREATE TABLE IF NOT EXISTS videos (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id        UUID NOT NULL,             -- 파트너 UUID (교차 DB FK 없음)
  channel_key       VARCHAR(100),              -- 채널 키(생성 카메라/채널 식별용)
  camera_id         UUID,                      -- 카메라 UUID (선택)
  file_path         TEXT NOT NULL,             -- 파일 경로(스토리지 경로)
  file_name         TEXT,                      -- 파일 이름(표시용)
  format            VARCHAR(16),               -- 포맷(예: mp4, webm)
  duration_seconds  INTEGER CHECK (duration_seconds >= 0),
  resolution        VARCHAR(32),               -- 예: 1920x1080
  status            video_status NOT NULL DEFAULT 'ingest',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at        TIMESTAMPTZ,
  created_by        UUID,
  updated_by        UUID
);

-- 트리거: videos.updated_at 자동 갱신
DROP TRIGGER IF EXISTS trg_videos_updated_at ON videos;
CREATE TRIGGER trg_videos_updated_at
BEFORE UPDATE ON videos
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_videos_partner_id    ON videos(partner_id);
CREATE INDEX IF NOT EXISTS idx_videos_status        ON videos(status);
CREATE INDEX IF NOT EXISTS idx_videos_deleted_at    ON videos(deleted_at);
CREATE INDEX IF NOT EXISTS idx_videos_channel_key   ON videos(channel_key);
CREATE INDEX IF NOT EXISTS idx_videos_camera_id     ON videos(camera_id);

-- -------------------------------------------------------------------
-- TABLE: clips
-- VOD 파일에서 추출한 클립 정보
CREATE TABLE IF NOT EXISTS clips (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id             UUID NOT NULL,              -- 원본 비디오 ID
  start_time_seconds   INTEGER NOT NULL,
  end_time_seconds     INTEGER NOT NULL,
  file_path            TEXT NOT NULL,
  file_name            TEXT,
  status               video_status NOT NULL DEFAULT 'processing',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at           TIMESTAMPTZ,
  created_by           UUID,
  updated_by           UUID,
  CONSTRAINT chk_clip_time_valid CHECK (
    start_time_seconds >= 0 AND end_time_seconds > start_time_seconds
  )
);

-- 트리거: clips.updated_at 자동 갱신
DROP TRIGGER IF EXISTS trg_clips_updated_at ON clips;
CREATE TRIGGER trg_clips_updated_at
BEFORE UPDATE ON clips
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_clips_video_id      ON clips(video_id);
CREATE INDEX IF NOT EXISTS idx_clips_status        ON clips(status);
CREATE INDEX IF NOT EXISTS idx_clips_deleted_at    ON clips(deleted_at);

-- -------------------------------------------------------------------
-- TABLE: thumbnails
-- VOD 또는 클립에서 생성된 썸네일/스프라이트 이미지 메타데이터
CREATE TABLE IF NOT EXISTS thumbnails (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id             UUID,                        -- 비디오 ID (옵션)
  clip_id              UUID,                        -- 클립 ID (옵션)
  file_path            TEXT NOT NULL,
  file_name            TEXT,
  width                INTEGER CHECK (width > 0),
  height               INTEGER CHECK (height > 0),
  frame_time_seconds   INTEGER,                      -- 썸네일 추출 시점(초 단위)
  created_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at           TIMESTAMPTZ,
  created_by           UUID,
  updated_by           UUID
);

-- 트리거: thumbnails.updated_at 자동 갱신
DROP TRIGGER IF EXISTS trg_thumbnails_updated_at ON thumbnails;
CREATE TRIGGER trg_thumbnails_updated_at
BEFORE UPDATE ON thumbnails
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_thumbnails_video_id     ON thumbnails(video_id);
CREATE INDEX IF NOT EXISTS idx_thumbnails_clip_id      ON thumbnails(clip_id);
CREATE INDEX IF NOT EXISTS idx_thumbnails_deleted_at    ON thumbnails(deleted_at);

-- -------------------------------------------------------------------
-- TABLE: sprite_indexes
-- WebVTT 파일과 WebP 스프라이트 시퀀스 정보를 저장
CREATE TABLE IF NOT EXISTS sprite_indexes (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id              UUID,                        -- VOD ID
  clip_id               UUID,                        -- 클립 ID
  vtt_path              TEXT NOT NULL,               -- WebVTT 파일 경로
  sprite_path           TEXT NOT NULL,               -- WebP 스프라이트 이미지 경로
  tile_width            INTEGER NOT NULL,
  tile_height           INTEGER NOT NULL,
  tiles_per_row         INTEGER NOT NULL,
  tiles_per_column      INTEGER NOT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at            TIMESTAMPTZ,
  created_by            UUID,
  updated_by            UUID
);

-- 트리거: sprite_indexes.updated_at 자동 갱신
DROP TRIGGER IF EXISTS trg_sprite_indexes_updated_at ON sprite_indexes;
CREATE TRIGGER trg_sprite_indexes_updated_at
BEFORE UPDATE ON sprite_indexes
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_sprite_indexes_video_id   ON sprite_indexes(video_id);
CREATE INDEX IF NOT EXISTS idx_sprite_indexes_clip_id    ON sprite_indexes(clip_id);
CREATE INDEX IF NOT EXISTS idx_sprite_indexes_deleted_at ON sprite_indexes(deleted_at);

-- -------------------------------------------------------------------
-- TABLE: media_audit_logs
-- 미디어 서비스에서 발생한 주요 작업에 대한 감사 로그를 기록
CREATE TABLE IF NOT EXISTS media_audit_logs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_id       UUID,                                -- 작업 수행자(admin/user)
  action         VARCHAR(128) NOT NULL,               -- 예: 'video.upload', 'clip.create'
  resource_type  VARCHAR(64) NOT NULL,                -- 예: 'video','clip','thumbnail'
  resource_id    UUID,                                -- 대상 리소스 ID
  description    TEXT,
  old_value      JSONB,
  new_value      JSONB,
  metadata       JSONB,
  deleted_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_media_audit_logs_actor     ON media_audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_media_audit_logs_action    ON media_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_media_audit_logs_resource  ON media_audit_logs(resource_id);
CREATE INDEX IF NOT EXISTS idx_media_audit_logs_deleted_at ON media_audit_logs(deleted_at);

-- wowza 노드 정적 정보
CREATE TABLE media.wowza_node (
  id               BIGSERIAL PRIMARY KEY,
  name             TEXT NOT NULL UNIQUE,   -- sl-v30-wowza-prd-01 등
  host             INET NOT NULL,          -- 192.168.1.31
  api_port         INT  NOT NULL DEFAULT 8087,
  rtmp_port        INT  NOT NULL DEFAULT 1935,
  hls_port_http    INT  NOT NULL DEFAULT 80,
  hls_port_https   INT  NOT NULL DEFAULT 443,
  enabled          BOOLEAN NOT NULL DEFAULT TRUE,
  vlan             INT NOT NULL,           -- 30 등
  weight_bias      INT NOT NULL DEFAULT 0, -- 수동 가중치(우선순위 미세조정)
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 주기 수집되는 메트릭 스냅샷(원본)
CREATE TABLE media.wowza_metric (
  id               BIGSERIAL PRIMARY KEY,
  node_id          BIGINT NOT NULL REFERENCES media.wowza_node(id) ON DELETE CASCADE,
  collected_at     TIMESTAMPTZ NOT NULL,
  cpu_pct          NUMERIC(5,2)  NULL, -- 0~100
  mem_pct          NUMERIC(5,2)  NULL,
  nic_out_mbps     NUMERIC(10,2) NULL,
  nic_in_mbps      NUMERIC(10,2) NULL,
  disk_iowait_pct  NUMERIC(5,2)  NULL,
  live_streams     INT           NULL,
  vod_sessions     INT           NULL,
  http_sessions    INT           NULL,
  rtmp_sessions    INT           NULL,
  health           TEXT          NULL,   -- e.g. "ok" / "degraded" / "down"
  raw_json         JSONB         NULL,   -- 원본 payload 보관(디버깅/향후지표)
  CONSTRAINT wowza_metric_unique UNIQUE(node_id, collected_at)
);

-- 최신 스냅샷(조회 성능/단순화)
CREATE TABLE media.wowza_metric_latest (
  node_id          BIGINT PRIMARY KEY REFERENCES media.wowza_node(id) ON DELETE CASCADE,
  collected_at     TIMESTAMPTZ NOT NULL,
  cpu_pct          NUMERIC(5,2),
  mem_pct          NUMERIC(5,2),
  nic_out_mbps     NUMERIC(10,2),
  nic_in_mbps      NUMERIC(10,2),
  disk_iowait_pct  NUMERIC(5,2),
  live_streams     INT,
  vod_sessions     INT,
  http_sessions    INT,
  rtmp_sessions    INT,
  health           TEXT,
  router_score     NUMERIC(8,3)  NULL, -- 계산된 종합점수(낮을수록/높을수록 선택, 정책에 따라)
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 필요시: 하루 단위 파티셔닝(테이블 상속/pg_partman) 또는 TTL 청소 작업
