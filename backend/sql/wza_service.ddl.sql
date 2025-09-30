--
-- PostgreSQL database dump
--

\restrict aJ4wfF2zY1cfNRDyYE9PhWxIDWov02A4JTDdi02zhSCIZaXYXZNBCMbilKZoyTa

-- Dumped from database version 16.10 (Ubuntu 16.10-1.pgdg22.04+1)
-- Dumped by pg_dump version 16.10 (Ubuntu 16.10-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: wza_monitor_service; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA wza_monitor_service;


--
-- Name: SCHEMA wza_monitor_service; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA wza_monitor_service IS 'WZA Monitor Service Database Schema';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA wza_monitor_service;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: alert_level_enum; Type: TYPE; Schema: wza_monitor_service; Owner: -
--

CREATE TYPE wza_monitor_service.alert_level_enum AS ENUM (
    'info',
    'warning',
    'error',
    'critical'
);


--
-- Name: metric_type_enum; Type: TYPE; Schema: wza_monitor_service; Owner: -
--

CREATE TYPE wza_monitor_service.metric_type_enum AS ENUM (
    'cpu_usage',
    'memory_usage',
    'disk_usage',
    'network_in',
    'network_out',
    'connections',
    'bandwidth',
    'latency',
    'frame_rate',
    'bitrate'
);


--
-- Name: server_status_enum; Type: TYPE; Schema: wza_monitor_service; Owner: -
--

CREATE TYPE wza_monitor_service.server_status_enum AS ENUM (
    'online',
    'offline',
    'maintenance',
    'error'
);


--
-- Name: stream_status_enum; Type: TYPE; Schema: wza_monitor_service; Owner: -
--

CREATE TYPE wza_monitor_service.stream_status_enum AS ENUM (
    'active',
    'inactive',
    'error',
    'buffering'
);


--
-- Name: ensure_wowza_metric_partition(date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ensure_wowza_metric_partition(p_month date) RETURNS void
    LANGUAGE plpgsql
    AS $_$
DECLARE
  part_name text := format('wowza_metric_%s', to_char(p_month,'YYYYMM'));
  start_ts  timestamptz := date_trunc('month', p_month);
  end_ts    timestamptz := (date_trunc('month', p_month) + interval '1 month');
BEGIN
  EXECUTE format($f$
    CREATE TABLE IF NOT EXISTS public.%I
      PARTITION OF public.wowza_metric
      FOR VALUES FROM (%L) TO (%L);
  $f$, part_name, start_ts, end_ts);
END$_$;


--
-- Name: fn_upsert_wowza_app_metric_latest(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_upsert_wowza_app_metric_latest() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  INSERT INTO public.wowza_app_metric_latest AS ml
    (node_id, app_name, collected_at,
     live_streams, hls_sessions, rtmp_sessions,
     dvr_backlog_sec, egress_mbps, errors_5m)
  VALUES
    (NEW.node_id, NEW.app_name, NEW.collected_at,
     NEW.live_streams, NEW.hls_sessions, NEW.rtmp_sessions,
     NEW.dvr_backlog_sec, NEW.egress_mbps, NEW.errors_5m)
  ON CONFLICT (node_id, app_name) DO UPDATE SET
    collected_at     = EXCLUDED.collected_at,
    live_streams     = EXCLUDED.live_streams,
    hls_sessions     = EXCLUDED.hls_sessions,
    rtmp_sessions    = EXCLUDED.rtmp_sessions,
    dvr_backlog_sec  = EXCLUDED.dvr_backlog_sec,
    egress_mbps      = EXCLUDED.egress_mbps,
    errors_5m        = EXCLUDED.errors_5m;
  RETURN NULL;
END;
$$;


--
-- Name: fn_upsert_wowza_metric_latest(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_upsert_wowza_metric_latest() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  INSERT INTO public.wowza_metric_latest AS ml
    (node_id, collected_at,
     cpu_pct, mem_pct,
     nic_out_mbps, nic_in_mbps,
     disk_iowait_pct,
     live_streams, vod_sessions, http_sessions, rtmp_sessions,
     health,
     updated_at,
     disk_used_pct, fs_free_gb, heap_used_pct, gc_pause_ms,
     jvm_uptime_sec, hls_segment_latency_ms)
  VALUES
    (NEW.node_id, NEW.collected_at,
     NEW.cpu_pct, NEW.mem_pct,
     NEW.nic_out_mbps, NEW.nic_in_mbps,
     NEW.disk_iowait_pct,
     NEW.live_streams, NEW.vod_sessions, NEW.http_sessions, NEW.rtmp_sessions,
     NEW.health,
     now(),
     NEW.disk_used_pct, NEW.fs_free_gb, NEW.heap_used_pct, NEW.gc_pause_ms,
     NEW.jvm_uptime_sec, NEW.hls_segment_latency_ms)
  ON CONFLICT (node_id) DO UPDATE SET
    collected_at            = EXCLUDED.collected_at,
    cpu_pct                 = EXCLUDED.cpu_pct,
    mem_pct                 = EXCLUDED.mem_pct,
    nic_out_mbps            = EXCLUDED.nic_out_mbps,
    nic_in_mbps             = EXCLUDED.nic_in_mbps,
    disk_iowait_pct         = EXCLUDED.disk_iowait_pct,
    live_streams            = EXCLUDED.live_streams,
    vod_sessions            = EXCLUDED.vod_sessions,
    http_sessions           = EXCLUDED.http_sessions,
    rtmp_sessions           = EXCLUDED.rtmp_sessions,
    health                  = EXCLUDED.health,
    updated_at              = now(),
    disk_used_pct           = EXCLUDED.disk_used_pct,
    fs_free_gb              = EXCLUDED.fs_free_gb,
    heap_used_pct           = EXCLUDED.heap_used_pct,
    gc_pause_ms             = EXCLUDED.gc_pause_ms,
    jvm_uptime_sec          = EXCLUDED.jvm_uptime_sec,
    hls_segment_latency_ms  = EXCLUDED.hls_segment_latency_ms;
  RETURN NULL;
END;
$$;


--
-- Name: korean_date_format(timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.korean_date_format(timestamp_value timestamp with time zone) RETURNS text
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN to_char(timestamp_value AT TIME ZONE 'Asia/Seoul', 'YYYY년 MM월 DD일 HH24시 MI분');
END$$;


--
-- Name: korean_datetime(timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.korean_datetime(timestamp_value timestamp with time zone) RETURNS text
    LANGUAGE plpgsql
    AS $$
  BEGIN
      RETURN to_char(timestamp_value AT TIME ZONE 'Asia/Seoul', 'YYYY-MM-DD HH24:MI:SS');
  END$$;


--
-- Name: post_create_wza_indexes(date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.post_create_wza_indexes(p_month date) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  part_name text := format('wowza_metric_%s', to_char(p_month,'YYYYMM'));
BEGIN
  EXECUTE format('CREATE INDEX IF NOT EXISTS %I_node_time ON public.%I (node_id, collected_at desc)', part_name||'_idx', part_name);
END$$;


--
-- Name: recalculate_router_scores(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.recalculate_router_scores() RETURNS void
    LANGUAGE sql
    AS $$
UPDATE wowza_metric_latest ml
SET router_score =
  CASE
    WHEN n.drain_mode OR NOT n.enabled THEN 1e9
    ELSE (COALESCE(ml.cpu_pct,0)*0.25
        + COALESCE(ml.mem_pct,0)*0.20
        + LEAST(COALESCE(ml.nic_out_mbps,0)/10.0, 30)*0.20
        + COALESCE(ml.live_streams,0)*0.15
        + (COALESCE(ml.http_sessions,0) + COALESCE(ml.rtmp_sessions,0))*0.15
        + COALESCE(ml.disk_iowait_pct,0)*0.05)
        + n.weight_bias
  END
FROM wowza_node n
WHERE n.id = ml.node_id;
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: wza_monitor_service; Owner: -
--

CREATE FUNCTION wza_monitor_service.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: wowza_app_metric; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_app_metric (
    node_id bigint NOT NULL,
    app_name text NOT NULL,
    collected_at timestamp with time zone NOT NULL,
    live_streams integer,
    hls_sessions integer,
    rtmp_sessions integer,
    dvr_backlog_sec integer,
    egress_mbps numeric(10,2),
    errors_5m integer
);


--
-- Name: wowza_app_metric_latest; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_app_metric_latest (
    node_id bigint NOT NULL,
    app_name text NOT NULL,
    collected_at timestamp with time zone NOT NULL,
    live_streams integer,
    hls_sessions integer,
    rtmp_sessions integer,
    dvr_backlog_sec integer,
    egress_mbps numeric(10,2),
    errors_5m integer
);


--
-- Name: wowza_metric; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_metric (
    node_id uuid NOT NULL,
    collected_at timestamp with time zone NOT NULL,
    router_score numeric
)
PARTITION BY RANGE (collected_at);


--
-- Name: wowza_metric_202509; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_metric_202509 (
    node_id uuid NOT NULL,
    collected_at timestamp with time zone NOT NULL,
    router_score numeric
);


--
-- Name: wowza_metric_old; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_metric_old (
    id bigint NOT NULL,
    node_id bigint NOT NULL,
    collected_at timestamp with time zone NOT NULL,
    cpu_pct numeric(5,2),
    mem_pct numeric(5,2),
    nic_out_mbps numeric(10,2),
    nic_in_mbps numeric(10,2),
    disk_iowait_pct numeric(5,2),
    live_streams integer,
    vod_sessions integer,
    http_sessions integer,
    rtmp_sessions integer,
    health text,
    raw_json jsonb,
    disk_used_pct numeric(5,2),
    fs_free_gb numeric(10,2),
    heap_used_pct numeric(5,2),
    gc_pause_ms integer,
    jvm_uptime_sec bigint,
    hls_segment_latency_ms integer
);


--
-- Name: wowza_metric_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.wowza_metric_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: wowza_metric_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.wowza_metric_id_seq OWNED BY public.wowza_metric_old.id;


--
-- Name: wowza_metric_latest; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_metric_latest (
    node_id bigint NOT NULL,
    collected_at timestamp with time zone NOT NULL,
    cpu_pct numeric(5,2),
    mem_pct numeric(5,2),
    nic_out_mbps numeric(10,2),
    nic_in_mbps numeric(10,2),
    disk_iowait_pct numeric(5,2),
    live_streams integer,
    vod_sessions integer,
    http_sessions integer,
    rtmp_sessions integer,
    health text,
    router_score numeric(8,3),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    disk_used_pct numeric(5,2),
    fs_free_gb numeric(10,2),
    heap_used_pct numeric(5,2),
    gc_pause_ms integer,
    jvm_uptime_sec bigint,
    hls_segment_latency_ms integer
);


--
-- Name: wowza_node; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_node (
    id bigint NOT NULL,
    name text NOT NULL,
    host inet NOT NULL,
    api_port integer DEFAULT 8087 NOT NULL,
    rtmp_port integer DEFAULT 1935 NOT NULL,
    hls_port_http integer DEFAULT 80 NOT NULL,
    hls_port_https integer DEFAULT 443 NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    vlan integer NOT NULL,
    weight_bias integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    last_seen timestamp with time zone,
    drain_mode boolean DEFAULT false NOT NULL,
    maintenance_until timestamp with time zone,
    max_sessions integer,
    max_egress_mbps integer
);


--
-- Name: wowza_node_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.wowza_node_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: wowza_node_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.wowza_node_id_seq OWNED BY public.wowza_node.id;


--
-- Name: wowza_node_partner_acl; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_node_partner_acl (
    node_id bigint NOT NULL,
    partner_id uuid NOT NULL,
    allowed boolean DEFAULT true NOT NULL
);


--
-- Name: alerts; Type: TABLE; Schema: wza_monitor_service; Owner: -
--

CREATE TABLE wza_monitor_service.alerts (
    id uuid DEFAULT wza_monitor_service.uuid_generate_v4() NOT NULL,
    server_id uuid,
    stream_id uuid,
    level wza_monitor_service.alert_level_enum NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    metric_type character varying(100),
    threshold_value numeric(10,4),
    actual_value numeric(10,4),
    is_resolved boolean DEFAULT false,
    resolved_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE alerts; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON TABLE wza_monitor_service.alerts IS 'Monitoring alerts and notifications';


--
-- Name: audit_logs; Type: TABLE; Schema: wza_monitor_service; Owner: -
--

CREATE TABLE wza_monitor_service.audit_logs (
    id uuid DEFAULT wza_monitor_service.uuid_generate_v4() NOT NULL,
    action character varying(255) NOT NULL,
    entity_type character varying(255) NOT NULL,
    entity_id character varying(255) NOT NULL,
    user_id character varying(255),
    user_name character varying(255),
    ip_address character varying(255),
    user_agent text,
    old_values jsonb,
    new_values jsonb,
    description text,
    level character varying(50) DEFAULT 'info'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: TABLE audit_logs; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON TABLE wza_monitor_service.audit_logs IS 'WZA Monitor Service 감사 로그 테이블';


--
-- Name: COLUMN audit_logs.action; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.action IS '수행된 작업';


--
-- Name: COLUMN audit_logs.entity_type; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.entity_type IS '엔티티 타입';


--
-- Name: COLUMN audit_logs.entity_id; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.entity_id IS '엔티티 ID';


--
-- Name: COLUMN audit_logs.user_id; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.user_id IS '사용자 ID';


--
-- Name: COLUMN audit_logs.user_name; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.user_name IS '사용자명';


--
-- Name: COLUMN audit_logs.ip_address; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.ip_address IS 'IP 주소';


--
-- Name: COLUMN audit_logs.user_agent; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.user_agent IS 'User Agent';


--
-- Name: COLUMN audit_logs.old_values; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.old_values IS '변경 전 값들 (JSON)';


--
-- Name: COLUMN audit_logs.new_values; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.new_values IS '변경 후 값들 (JSON)';


--
-- Name: COLUMN audit_logs.description; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.description IS '설명';


--
-- Name: COLUMN audit_logs.level; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON COLUMN wza_monitor_service.audit_logs.level IS '로그 레벨';


--
-- Name: metrics; Type: TABLE; Schema: wza_monitor_service; Owner: -
--

CREATE TABLE wza_monitor_service.metrics (
    id uuid DEFAULT wza_monitor_service.uuid_generate_v4() NOT NULL,
    server_id uuid,
    stream_id uuid,
    type wza_monitor_service.metric_type_enum NOT NULL,
    value numeric(10,4) NOT NULL,
    unit character varying(50),
    "timestamp" timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE metrics; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON TABLE wza_monitor_service.metrics IS 'Performance metrics collected from servers and streams';


--
-- Name: monitoring_configs; Type: TABLE; Schema: wza_monitor_service; Owner: -
--

CREATE TABLE wza_monitor_service.monitoring_configs (
    id uuid DEFAULT wza_monitor_service.uuid_generate_v4() NOT NULL,
    server_id uuid NOT NULL,
    check_interval integer DEFAULT 60,
    cpu_threshold numeric(5,2) DEFAULT 80,
    memory_threshold numeric(5,2) DEFAULT 80,
    disk_threshold numeric(5,2) DEFAULT 90,
    bandwidth_threshold numeric(10,2) DEFAULT 1000,
    latency_threshold numeric(8,3) DEFAULT 1000,
    enable_alerts boolean DEFAULT true,
    alert_email character varying(255),
    alert_webhook character varying(500),
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE monitoring_configs; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON TABLE wza_monitor_service.monitoring_configs IS 'Monitoring configuration settings';


--
-- Name: server_health; Type: TABLE; Schema: wza_monitor_service; Owner: -
--

CREATE TABLE wza_monitor_service.server_health (
    id uuid DEFAULT wza_monitor_service.uuid_generate_v4() NOT NULL,
    server_id uuid NOT NULL,
    status wza_monitor_service.server_status_enum NOT NULL,
    cpu_usage numeric(5,2) DEFAULT 0,
    memory_usage numeric(5,2) DEFAULT 0,
    disk_usage numeric(5,2) DEFAULT 0,
    network_in integer DEFAULT 0,
    network_out integer DEFAULT 0,
    active_connections integer DEFAULT 0,
    response_time numeric(8,3) DEFAULT 0,
    last_check timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE server_health; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON TABLE wza_monitor_service.server_health IS 'Server health monitoring data';


--
-- Name: stream_health; Type: TABLE; Schema: wza_monitor_service; Owner: -
--

CREATE TABLE wza_monitor_service.stream_health (
    id uuid DEFAULT wza_monitor_service.uuid_generate_v4() NOT NULL,
    stream_id uuid NOT NULL,
    status wza_monitor_service.stream_status_enum NOT NULL,
    bitrate numeric(10,2) DEFAULT 0,
    framerate numeric(8,2) DEFAULT 0,
    dropped_frames integer DEFAULT 0,
    latency numeric(8,3) DEFAULT 0,
    connections integer DEFAULT 0,
    bandwidth numeric(10,2) DEFAULT 0,
    last_check timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE stream_health; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON TABLE wza_monitor_service.stream_health IS 'Stream health monitoring data';


--
-- Name: streams; Type: TABLE; Schema: wza_monitor_service; Owner: -
--

CREATE TABLE wza_monitor_service.streams (
    id uuid DEFAULT wza_monitor_service.uuid_generate_v4() NOT NULL,
    server_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    application_name character varying(255) NOT NULL,
    stream_name character varying(255) NOT NULL,
    status wza_monitor_service.stream_status_enum DEFAULT 'inactive'::wza_monitor_service.stream_status_enum,
    source_url character varying(500),
    destination_url character varying(500),
    bitrate integer,
    framerate integer,
    resolution character varying(50),
    codec character varying(50),
    connections integer DEFAULT 0,
    bandwidth numeric(10,2) DEFAULT 0,
    is_recording boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone
);


--
-- Name: TABLE streams; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON TABLE wza_monitor_service.streams IS 'Stream configurations and status';


--
-- Name: wowza_servers; Type: TABLE; Schema: wza_monitor_service; Owner: -
--

CREATE TABLE wza_monitor_service.wowza_servers (
    id uuid DEFAULT wza_monitor_service.uuid_generate_v4() NOT NULL,
    name character varying(255) NOT NULL,
    host character varying(255) NOT NULL,
    port integer NOT NULL,
    username character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    status wza_monitor_service.server_status_enum DEFAULT 'offline'::wza_monitor_service.server_status_enum,
    version character varying(100),
    description text,
    location character varying(255),
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone
);


--
-- Name: TABLE wowza_servers; Type: COMMENT; Schema: wza_monitor_service; Owner: -
--

COMMENT ON TABLE wza_monitor_service.wowza_servers IS 'Wowza streaming servers configuration and status';


--
-- Name: wowza_metric_202509; Type: TABLE ATTACH; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric ATTACH PARTITION public.wowza_metric_202509 FOR VALUES FROM ('2025-09-01 00:00:00+09') TO ('2025-10-01 00:00:00+09');


--
-- Name: wowza_metric_old id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric_old ALTER COLUMN id SET DEFAULT nextval('public.wowza_metric_id_seq'::regclass);


--
-- Name: wowza_node id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node ALTER COLUMN id SET DEFAULT nextval('public.wowza_node_id_seq'::regclass);


--
-- Name: wowza_app_metric_latest wowza_app_metric_latest_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_app_metric_latest
    ADD CONSTRAINT wowza_app_metric_latest_pkey PRIMARY KEY (node_id, app_name);


--
-- Name: wowza_app_metric wowza_app_metric_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_app_metric
    ADD CONSTRAINT wowza_app_metric_pkey PRIMARY KEY (node_id, app_name, collected_at);


--
-- Name: wowza_metric_latest wowza_metric_latest_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric_latest
    ADD CONSTRAINT wowza_metric_latest_pkey PRIMARY KEY (node_id);


--
-- Name: wowza_metric_old wowza_metric_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric_old
    ADD CONSTRAINT wowza_metric_pkey PRIMARY KEY (id);


--
-- Name: wowza_metric_old wowza_metric_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric_old
    ADD CONSTRAINT wowza_metric_unique UNIQUE (node_id, collected_at);


--
-- Name: wowza_node wowza_node_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node
    ADD CONSTRAINT wowza_node_name_key UNIQUE (name);


--
-- Name: wowza_node_partner_acl wowza_node_partner_acl_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node_partner_acl
    ADD CONSTRAINT wowza_node_partner_acl_pkey PRIMARY KEY (node_id, partner_id);


--
-- Name: wowza_node wowza_node_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node
    ADD CONSTRAINT wowza_node_pkey PRIMARY KEY (id);


--
-- Name: alerts alerts_pkey; Type: CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.alerts
    ADD CONSTRAINT alerts_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: metrics metrics_pkey; Type: CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.metrics
    ADD CONSTRAINT metrics_pkey PRIMARY KEY (id);


--
-- Name: monitoring_configs monitoring_configs_pkey; Type: CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.monitoring_configs
    ADD CONSTRAINT monitoring_configs_pkey PRIMARY KEY (id);


--
-- Name: server_health server_health_pkey; Type: CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.server_health
    ADD CONSTRAINT server_health_pkey PRIMARY KEY (id);


--
-- Name: stream_health stream_health_pkey; Type: CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.stream_health
    ADD CONSTRAINT stream_health_pkey PRIMARY KEY (id);


--
-- Name: streams streams_pkey; Type: CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.streams
    ADD CONSTRAINT streams_pkey PRIMARY KEY (id);


--
-- Name: wowza_servers wowza_servers_pkey; Type: CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.wowza_servers
    ADD CONSTRAINT wowza_servers_pkey PRIMARY KEY (id);


--
-- Name: idx_waml_node_app; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_waml_node_app ON public.wowza_app_metric_latest USING btree (node_id, app_name);


--
-- Name: idx_wml_collected_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wml_collected_at ON public.wowza_metric_latest USING btree (collected_at DESC);


--
-- Name: idx_wml_router_score; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wml_router_score ON public.wowza_metric_latest USING btree (router_score, collected_at DESC);


--
-- Name: idx_wowza_app_metric_latest; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_app_metric_latest ON public.wowza_app_metric_latest USING btree (node_id, app_name);


--
-- Name: idx_wowza_metric_health_bad; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_metric_health_bad ON public.wowza_metric_old USING btree (health) WHERE (health IS DISTINCT FROM 'ok'::text);


--
-- Name: idx_wowza_metric_latest_node; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_metric_latest_node ON public.wowza_metric_latest USING btree (node_id);


--
-- Name: idx_wowza_metric_node_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_metric_node_time ON public.wowza_metric_old USING btree (node_id, collected_at DESC);


--
-- Name: idx_wowza_metric_rawjson; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_metric_rawjson ON public.wowza_metric_old USING gin (raw_json);


--
-- Name: idx_wowza_node_enabled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_node_enabled ON public.wowza_node USING btree (enabled);


--
-- Name: idx_wowza_node_vlan; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_node_vlan ON public.wowza_node USING btree (vlan);


--
-- Name: wowza_metric_202509_node_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX wowza_metric_202509_node_time ON public.wowza_metric_202509 USING btree (node_id, collected_at DESC);


--
-- Name: idx_alerts_created_at; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_alerts_created_at ON wza_monitor_service.alerts USING btree (created_at);


--
-- Name: idx_alerts_is_resolved; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_alerts_is_resolved ON wza_monitor_service.alerts USING btree (is_resolved);


--
-- Name: idx_alerts_level; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_alerts_level ON wza_monitor_service.alerts USING btree (level);


--
-- Name: idx_alerts_server_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_alerts_server_id ON wza_monitor_service.alerts USING btree (server_id);


--
-- Name: idx_alerts_stream_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_alerts_stream_id ON wza_monitor_service.alerts USING btree (stream_id);


--
-- Name: idx_audit_logs_action; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_audit_logs_action ON wza_monitor_service.audit_logs USING btree (action);


--
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_audit_logs_created_at ON wza_monitor_service.audit_logs USING btree (created_at);


--
-- Name: idx_audit_logs_entity_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_audit_logs_entity_id ON wza_monitor_service.audit_logs USING btree (entity_id);


--
-- Name: idx_audit_logs_entity_type; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_audit_logs_entity_type ON wza_monitor_service.audit_logs USING btree (entity_type);


--
-- Name: idx_audit_logs_level; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_audit_logs_level ON wza_monitor_service.audit_logs USING btree (level);


--
-- Name: idx_audit_logs_user_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_audit_logs_user_id ON wza_monitor_service.audit_logs USING btree (user_id);


--
-- Name: idx_metrics_created_at; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_metrics_created_at ON wza_monitor_service.metrics USING btree (created_at);


--
-- Name: idx_metrics_server_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_metrics_server_id ON wza_monitor_service.metrics USING btree (server_id);


--
-- Name: idx_metrics_stream_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_metrics_stream_id ON wza_monitor_service.metrics USING btree (stream_id);


--
-- Name: idx_metrics_timestamp; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_metrics_timestamp ON wza_monitor_service.metrics USING btree ("timestamp");


--
-- Name: idx_metrics_type; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_metrics_type ON wza_monitor_service.metrics USING btree (type);


--
-- Name: idx_monitoring_configs_created_at; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_monitoring_configs_created_at ON wza_monitor_service.monitoring_configs USING btree (created_at);


--
-- Name: idx_monitoring_configs_server_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_monitoring_configs_server_id ON wza_monitor_service.monitoring_configs USING btree (server_id);


--
-- Name: idx_server_health_created_at; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_server_health_created_at ON wza_monitor_service.server_health USING btree (created_at);


--
-- Name: idx_server_health_last_check; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_server_health_last_check ON wza_monitor_service.server_health USING btree (last_check);


--
-- Name: idx_server_health_server_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_server_health_server_id ON wza_monitor_service.server_health USING btree (server_id);


--
-- Name: idx_server_health_status; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_server_health_status ON wza_monitor_service.server_health USING btree (status);


--
-- Name: idx_stream_health_created_at; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_stream_health_created_at ON wza_monitor_service.stream_health USING btree (created_at);


--
-- Name: idx_stream_health_last_check; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_stream_health_last_check ON wza_monitor_service.stream_health USING btree (last_check);


--
-- Name: idx_stream_health_status; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_stream_health_status ON wza_monitor_service.stream_health USING btree (status);


--
-- Name: idx_stream_health_stream_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_stream_health_stream_id ON wza_monitor_service.stream_health USING btree (stream_id);


--
-- Name: idx_streams_created_at; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_streams_created_at ON wza_monitor_service.streams USING btree (created_at);


--
-- Name: idx_streams_server_id; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_streams_server_id ON wza_monitor_service.streams USING btree (server_id);


--
-- Name: idx_streams_status; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_streams_status ON wza_monitor_service.streams USING btree (status);


--
-- Name: idx_wowza_servers_created_at; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_wowza_servers_created_at ON wza_monitor_service.wowza_servers USING btree (created_at);


--
-- Name: idx_wowza_servers_is_active; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_wowza_servers_is_active ON wza_monitor_service.wowza_servers USING btree (is_active);


--
-- Name: idx_wowza_servers_status; Type: INDEX; Schema: wza_monitor_service; Owner: -
--

CREATE INDEX idx_wowza_servers_status ON wza_monitor_service.wowza_servers USING btree (status);


--
-- Name: wowza_app_metric trg_upsert_wowza_app_metric_latest; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_upsert_wowza_app_metric_latest AFTER INSERT ON public.wowza_app_metric FOR EACH ROW EXECUTE FUNCTION public.fn_upsert_wowza_app_metric_latest();


--
-- Name: wowza_metric_old trg_upsert_wowza_metric_latest; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_upsert_wowza_metric_latest AFTER INSERT ON public.wowza_metric_old FOR EACH ROW EXECUTE FUNCTION public.fn_upsert_wowza_metric_latest();


--
-- Name: audit_logs update_audit_logs_updated_at; Type: TRIGGER; Schema: wza_monitor_service; Owner: -
--

CREATE TRIGGER update_audit_logs_updated_at BEFORE UPDATE ON wza_monitor_service.audit_logs FOR EACH ROW EXECUTE FUNCTION wza_monitor_service.update_updated_at_column();


--
-- Name: wowza_app_metric_latest wowza_app_metric_latest_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_app_metric_latest
    ADD CONSTRAINT wowza_app_metric_latest_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- Name: wowza_app_metric wowza_app_metric_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_app_metric
    ADD CONSTRAINT wowza_app_metric_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- Name: wowza_metric_latest wowza_metric_latest_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric_latest
    ADD CONSTRAINT wowza_metric_latest_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- Name: wowza_metric_old wowza_metric_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric_old
    ADD CONSTRAINT wowza_metric_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- Name: wowza_node_partner_acl wowza_node_partner_acl_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node_partner_acl
    ADD CONSTRAINT wowza_node_partner_acl_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- Name: alerts alerts_server_id_fkey; Type: FK CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.alerts
    ADD CONSTRAINT alerts_server_id_fkey FOREIGN KEY (server_id) REFERENCES wza_monitor_service.wowza_servers(id) ON DELETE CASCADE;


--
-- Name: alerts alerts_stream_id_fkey; Type: FK CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.alerts
    ADD CONSTRAINT alerts_stream_id_fkey FOREIGN KEY (stream_id) REFERENCES wza_monitor_service.streams(id) ON DELETE CASCADE;


--
-- Name: metrics metrics_server_id_fkey; Type: FK CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.metrics
    ADD CONSTRAINT metrics_server_id_fkey FOREIGN KEY (server_id) REFERENCES wza_monitor_service.wowza_servers(id) ON DELETE CASCADE;


--
-- Name: metrics metrics_stream_id_fkey; Type: FK CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.metrics
    ADD CONSTRAINT metrics_stream_id_fkey FOREIGN KEY (stream_id) REFERENCES wza_monitor_service.streams(id) ON DELETE CASCADE;


--
-- Name: monitoring_configs monitoring_configs_server_id_fkey; Type: FK CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.monitoring_configs
    ADD CONSTRAINT monitoring_configs_server_id_fkey FOREIGN KEY (server_id) REFERENCES wza_monitor_service.wowza_servers(id) ON DELETE CASCADE;


--
-- Name: server_health server_health_server_id_fkey; Type: FK CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.server_health
    ADD CONSTRAINT server_health_server_id_fkey FOREIGN KEY (server_id) REFERENCES wza_monitor_service.wowza_servers(id) ON DELETE CASCADE;


--
-- Name: stream_health stream_health_stream_id_fkey; Type: FK CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.stream_health
    ADD CONSTRAINT stream_health_stream_id_fkey FOREIGN KEY (stream_id) REFERENCES wza_monitor_service.streams(id) ON DELETE CASCADE;


--
-- Name: streams streams_server_id_fkey; Type: FK CONSTRAINT; Schema: wza_monitor_service; Owner: -
--

ALTER TABLE ONLY wza_monitor_service.streams
    ADD CONSTRAINT streams_server_id_fkey FOREIGN KEY (server_id) REFERENCES wza_monitor_service.wowza_servers(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict aJ4wfF2zY1cfNRDyYE9PhWxIDWov02A4JTDdi02zhSCIZaXYXZNBCMbilKZoyTa

