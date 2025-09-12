-- wowza 노드 정적 정보
CREATE TABLE wowza_node (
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
CREATE TABLE wowza_metric (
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
CREATE TABLE wowza_metric_latest (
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
