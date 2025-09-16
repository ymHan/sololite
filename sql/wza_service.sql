--
-- PostgreSQL database dump
--

-- Dumped from database version 16.10 (Ubuntu 16.10-1.pgdg22.04+1)
-- Dumped by pg_dump version 17.0

-- Started on 2025-09-16 15:20:00

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 235 (class 1255 OID 16482)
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
-- TOC entry 236 (class 1255 OID 16456)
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
-- TOC entry 234 (class 1255 OID 16495)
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


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 220 (class 1259 OID 16458)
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
-- TOC entry 221 (class 1259 OID 16470)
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
-- TOC entry 218 (class 1259 OID 16412)
-- Name: wowza_metric; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_metric (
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
-- TOC entry 217 (class 1259 OID 16411)
-- Name: wowza_metric_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.wowza_metric_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 3408 (class 0 OID 0)
-- Dependencies: 217
-- Name: wowza_metric_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.wowza_metric_id_seq OWNED BY public.wowza_metric.id;


--
-- TOC entry 219 (class 1259 OID 16437)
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
-- TOC entry 216 (class 1259 OID 16393)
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
-- TOC entry 215 (class 1259 OID 16392)
-- Name: wowza_node_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.wowza_node_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 3409 (class 0 OID 0)
-- Dependencies: 215
-- Name: wowza_node_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.wowza_node_id_seq OWNED BY public.wowza_node.id;


--
-- TOC entry 222 (class 1259 OID 16484)
-- Name: wowza_node_partner_acl; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_node_partner_acl (
    node_id bigint NOT NULL,
    partner_id uuid NOT NULL,
    allowed boolean DEFAULT true NOT NULL
);


--
-- TOC entry 3218 (class 2604 OID 16415)
-- Name: wowza_metric id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric ALTER COLUMN id SET DEFAULT nextval('public.wowza_metric_id_seq'::regclass);


--
-- TOC entry 3208 (class 2604 OID 16396)
-- Name: wowza_node id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node ALTER COLUMN id SET DEFAULT nextval('public.wowza_node_id_seq'::regclass);


--
-- TOC entry 3400 (class 0 OID 16458)
-- Dependencies: 220
-- Data for Name: wowza_app_metric; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.wowza_app_metric (node_id, app_name, collected_at, live_streams, hls_sessions, rtmp_sessions, dvr_backlog_sec, egress_mbps, errors_5m) FROM stdin;
\.


--
-- TOC entry 3401 (class 0 OID 16470)
-- Dependencies: 221
-- Data for Name: wowza_app_metric_latest; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.wowza_app_metric_latest (node_id, app_name, collected_at, live_streams, hls_sessions, rtmp_sessions, dvr_backlog_sec, egress_mbps, errors_5m) FROM stdin;
\.


--
-- TOC entry 3398 (class 0 OID 16412)
-- Dependencies: 218
-- Data for Name: wowza_metric; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.wowza_metric (id, node_id, collected_at, cpu_pct, mem_pct, nic_out_mbps, nic_in_mbps, disk_iowait_pct, live_streams, vod_sessions, http_sessions, rtmp_sessions, health, raw_json, disk_used_pct, fs_free_gb, heap_used_pct, gc_pause_ms, jvm_uptime_sec, hls_segment_latency_ms) FROM stdin;
\.


--
-- TOC entry 3399 (class 0 OID 16437)
-- Dependencies: 219
-- Data for Name: wowza_metric_latest; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.wowza_metric_latest (node_id, collected_at, cpu_pct, mem_pct, nic_out_mbps, nic_in_mbps, disk_iowait_pct, live_streams, vod_sessions, http_sessions, rtmp_sessions, health, router_score, updated_at, disk_used_pct, fs_free_gb, heap_used_pct, gc_pause_ms, jvm_uptime_sec, hls_segment_latency_ms) FROM stdin;
\.


--
-- TOC entry 3396 (class 0 OID 16393)
-- Dependencies: 216
-- Data for Name: wowza_node; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.wowza_node (id, name, host, api_port, rtmp_port, hls_port_http, hls_port_https, enabled, vlan, weight_bias, created_at, updated_at, last_seen, drain_mode, maintenance_until, max_sessions, max_egress_mbps) FROM stdin;
\.


--
-- TOC entry 3402 (class 0 OID 16484)
-- Dependencies: 222
-- Data for Name: wowza_node_partner_acl; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.wowza_node_partner_acl (node_id, partner_id, allowed) FROM stdin;
\.


--
-- TOC entry 3410 (class 0 OID 0)
-- Dependencies: 217
-- Name: wowza_metric_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.wowza_metric_id_seq', 1, false);


--
-- TOC entry 3411 (class 0 OID 0)
-- Dependencies: 215
-- Name: wowza_node_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.wowza_node_id_seq', 1, false);


--
-- TOC entry 3242 (class 2606 OID 16497)
-- Name: wowza_app_metric_latest wowza_app_metric_latest_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_app_metric_latest
    ADD CONSTRAINT wowza_app_metric_latest_pkey PRIMARY KEY (node_id, app_name);


--
-- TOC entry 3239 (class 2606 OID 16464)
-- Name: wowza_app_metric wowza_app_metric_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_app_metric
    ADD CONSTRAINT wowza_app_metric_pkey PRIMARY KEY (node_id, app_name, collected_at);


--
-- TOC entry 3237 (class 2606 OID 16444)
-- Name: wowza_metric_latest wowza_metric_latest_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric_latest
    ADD CONSTRAINT wowza_metric_latest_pkey PRIMARY KEY (node_id);


--
-- TOC entry 3231 (class 2606 OID 16419)
-- Name: wowza_metric wowza_metric_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric
    ADD CONSTRAINT wowza_metric_pkey PRIMARY KEY (id);


--
-- TOC entry 3233 (class 2606 OID 16421)
-- Name: wowza_metric wowza_metric_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric
    ADD CONSTRAINT wowza_metric_unique UNIQUE (node_id, collected_at);


--
-- TOC entry 3224 (class 2606 OID 16410)
-- Name: wowza_node wowza_node_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node
    ADD CONSTRAINT wowza_node_name_key UNIQUE (name);


--
-- TOC entry 3244 (class 2606 OID 16489)
-- Name: wowza_node_partner_acl wowza_node_partner_acl_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node_partner_acl
    ADD CONSTRAINT wowza_node_partner_acl_pkey PRIMARY KEY (node_id, partner_id);


--
-- TOC entry 3226 (class 2606 OID 16408)
-- Name: wowza_node wowza_node_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node
    ADD CONSTRAINT wowza_node_pkey PRIMARY KEY (id);


--
-- TOC entry 3240 (class 1259 OID 16502)
-- Name: idx_waml_node_app; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_waml_node_app ON public.wowza_app_metric_latest USING btree (node_id, app_name);


--
-- TOC entry 3234 (class 1259 OID 16501)
-- Name: idx_wml_collected_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wml_collected_at ON public.wowza_metric_latest USING btree (collected_at DESC);


--
-- TOC entry 3235 (class 1259 OID 16500)
-- Name: idx_wml_router_score; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wml_router_score ON public.wowza_metric_latest USING btree (router_score, collected_at DESC);


--
-- TOC entry 3227 (class 1259 OID 16455)
-- Name: idx_wowza_metric_health_bad; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_metric_health_bad ON public.wowza_metric USING btree (health) WHERE (health IS DISTINCT FROM 'ok'::text);


--
-- TOC entry 3228 (class 1259 OID 16453)
-- Name: idx_wowza_metric_node_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_metric_node_time ON public.wowza_metric USING btree (node_id, collected_at DESC);


--
-- TOC entry 3229 (class 1259 OID 16454)
-- Name: idx_wowza_metric_rawjson; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_metric_rawjson ON public.wowza_metric USING gin (raw_json);


--
-- TOC entry 3221 (class 1259 OID 16451)
-- Name: idx_wowza_node_enabled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_node_enabled ON public.wowza_node USING btree (enabled);


--
-- TOC entry 3222 (class 1259 OID 16452)
-- Name: idx_wowza_node_vlan; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wowza_node_vlan ON public.wowza_node USING btree (vlan);


--
-- TOC entry 3251 (class 2620 OID 16498)
-- Name: wowza_app_metric trg_upsert_wowza_app_metric_latest; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_upsert_wowza_app_metric_latest AFTER INSERT ON public.wowza_app_metric FOR EACH ROW EXECUTE FUNCTION public.fn_upsert_wowza_app_metric_latest();


--
-- TOC entry 3250 (class 2620 OID 16499)
-- Name: wowza_metric trg_upsert_wowza_metric_latest; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_upsert_wowza_metric_latest AFTER INSERT ON public.wowza_metric FOR EACH ROW EXECUTE FUNCTION public.fn_upsert_wowza_metric_latest();


--
-- TOC entry 3248 (class 2606 OID 16477)
-- Name: wowza_app_metric_latest wowza_app_metric_latest_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_app_metric_latest
    ADD CONSTRAINT wowza_app_metric_latest_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- TOC entry 3247 (class 2606 OID 16465)
-- Name: wowza_app_metric wowza_app_metric_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_app_metric
    ADD CONSTRAINT wowza_app_metric_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- TOC entry 3246 (class 2606 OID 16445)
-- Name: wowza_metric_latest wowza_metric_latest_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric_latest
    ADD CONSTRAINT wowza_metric_latest_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- TOC entry 3245 (class 2606 OID 16422)
-- Name: wowza_metric wowza_metric_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_metric
    ADD CONSTRAINT wowza_metric_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


--
-- TOC entry 3249 (class 2606 OID 16490)
-- Name: wowza_node_partner_acl wowza_node_partner_acl_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_node_partner_acl
    ADD CONSTRAINT wowza_node_partner_acl_node_id_fkey FOREIGN KEY (node_id) REFERENCES public.wowza_node(id) ON DELETE CASCADE;


-- Completed on 2025-09-16 15:20:00

--
-- PostgreSQL database dump complete
--

