--
-- PostgreSQL database dump
--

\restrict iqZTSOk9azgf6hoc8BpZRIfyWd4DfS7jPiw7djq9zcsP5miwOapXwoLIJecSY70

-- Dumped from database version 16.10
-- Dumped by pg_dump version 16.10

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
-- Name: audit; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA audit;


--
-- Name: auth; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA auth;


--
-- Name: camera; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA camera;


--
-- Name: events; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA events;


--
-- Name: monitoring; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA monitoring;


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: camera_device_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.camera_device_status AS ENUM (
    'provisioned',
    'active',
    'inactive',
    'maintenance',
    'error'
);


--
-- Name: camera_interface_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.camera_interface_type AS ENUM (
    'ethernet',
    'wifi',
    'cellular'
);


--
-- Name: camera_mount_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.camera_mount_type AS ENUM (
    'dome',
    'bullet',
    'ptz',
    'other'
);


--
-- Name: camera_protocol_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.camera_protocol_type AS ENUM (
    'rtmp',
    'rtsp',
    'srt',
    'rist'
);


--
-- Name: camera_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.camera_status AS ENUM (
    'provisioned',
    'active',
    'inactive',
    'decommissioned'
);


--
-- Name: camera_stream_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.camera_stream_role AS ENUM (
    'main',
    'sub1',
    'sub2',
    'sub3'
);


--
-- Name: credential_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.credential_status AS ENUM (
    'active',
    'rotating',
    'revoked'
);


--
-- Name: device_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.device_status AS ENUM (
    'active',
    'inactive',
    'revoked'
);


--
-- Name: mount_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.mount_type AS ENUM (
    'dome',
    'bullet',
    'ptz',
    'box',
    'turret',
    'other'
);


--
-- Name: net_if_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.net_if_type AS ENUM (
    'ethernet',
    'wifi',
    'cellular'
);


--
-- Name: publish_protocol; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.publish_protocol AS ENUM (
    'rtmp',
    'rtsp',
    'srt',
    'rist'
);


--
-- Name: stream_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.stream_role AS ENUM (
    'main',
    'sub1',
    'sub2',
    'sub3'
);


--
-- Name: list_supported_endpoints(uuid, text, text); Type: FUNCTION; Schema: camera; Owner: -
--

CREATE FUNCTION camera.list_supported_endpoints(p_model_id uuid, p_category text, p_method text DEFAULT NULL::text) RETURNS TABLE(api_id bigint, method text, path text)
    LANGUAGE sql
    AS $$
  SELECT a.id, a.method, a.path
  FROM camera.model_api_support s
  JOIN camera.api_endpoints a ON a.id=s.api_id
  WHERE s.model_id=p_model_id AND s.supported
    AND a.category=p_category
    AND (p_method IS NULL OR a.method=p_method)
    AND a.is_enabled;
$$;


--
-- Name: log_api_call(uuid, bigint, text, text, jsonb, jsonb, integer, jsonb, integer, text); Type: FUNCTION; Schema: camera; Owner: -
--

CREATE FUNCTION camera.log_api_call(p_device_id uuid, p_api_id bigint, p_method text, p_path text, p_params jsonb, p_body jsonb, p_status integer, p_resp jsonb, p_latency_ms integer, p_err text) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
  INSERT INTO camera.api_call_logs
  (device_id, api_id, request_method, request_path, request_params, request_body,
   status_code, response_body, latency_ms, error_message)
  VALUES (p_device_id, p_api_id, p_method, p_path, COALESCE(p_params,'{}'::jsonb),
          p_body, p_status, p_resp, p_latency_ms, p_err);
END $$;


--
-- Name: mark_event_handled(bigint, text); Type: FUNCTION; Schema: events; Owner: -
--

CREATE FUNCTION events.mark_event_handled(p_id bigint, p_note text DEFAULT NULL::text) RETURNS void
    LANGUAGE sql
    AS $$
  UPDATE events.device_events
  SET handled=TRUE, notes=COALESCE(notes,'') || COALESCE(' '||p_note,'')
  WHERE id=p_id;
$$;


--
-- Name: generate_uuid(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.generate_uuid() RETURNS uuid
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN uuid_generate_v4();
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
-- Name: set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;


--
-- Name: touch_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.touch_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN NEW.updated_at := NOW(); RETURN NEW; END $$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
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
-- Name: audit_logs; Type: TABLE; Schema: audit; Owner: -
--

CREATE TABLE audit.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    entity_type text NOT NULL,
    entity_id uuid NOT NULL,
    action text NOT NULL,
    user_id uuid,
    user_name text,
    ip_address text,
    user_agent text,
    old_values jsonb,
    new_values jsonb,
    message text,
    severity text DEFAULT 'info'::text,
    metadata jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone,
    CONSTRAINT audit_logs_action_check CHECK ((action = ANY (ARRAY['create'::text, 'update'::text, 'delete'::text, 'read'::text, 'login'::text, 'logout'::text])))
);


--
-- Name: camera_credentials; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.camera_credentials (
    id uuid DEFAULT public.generate_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    camera_id uuid NOT NULL,
    username text NOT NULL,
    password_hash text NOT NULL,
    status public.credential_status DEFAULT 'active'::public.credential_status NOT NULL,
    active_from timestamp with time zone DEFAULT now() NOT NULL,
    active_until timestamp with time zone,
    wowza_synced_at timestamp with time zone,
    CONSTRAINT camera_credentials_active_period_check CHECK (((active_until IS NULL) OR (active_until > active_from))),
    CONSTRAINT camera_credentials_camera_id_check CHECK ((camera_id IS NOT NULL)),
    CONSTRAINT camera_credentials_password_hash_check CHECK ((char_length(password_hash) >= 1)),
    CONSTRAINT camera_credentials_username_check CHECK ((char_length(username) >= 1))
);


--
-- Name: cameras; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.cameras (
    id uuid DEFAULT public.generate_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    partner_id uuid NOT NULL,
    camera_key text NOT NULL,
    model text,
    status public.device_status DEFAULT 'active'::public.device_status NOT NULL,
    note text,
    CONSTRAINT cameras_camera_key_length_check CHECK ((char_length(camera_key) >= 1)),
    CONSTRAINT cameras_partner_id_check CHECK ((partner_id IS NOT NULL))
);


--
-- Name: v_active_camera_credentials; Type: VIEW; Schema: auth; Owner: -
--

CREATE VIEW auth.v_active_camera_credentials AS
 SELECT c.id AS camera_id,
    c.partner_id,
    c.camera_key,
    c.model,
    c.status AS camera_status,
    c.note,
    cc.id AS credential_id,
    cc.username,
    cc.status AS credential_status,
    cc.active_from,
    cc.active_until,
    cc.wowza_synced_at,
    c.created_at,
    c.updated_at
   FROM (auth.cameras c
     LEFT JOIN auth.camera_credentials cc ON (((c.id = cc.camera_id) AND (cc.status = 'active'::public.credential_status) AND (cc.deleted_at IS NULL))))
  WHERE ((c.status = 'active'::public.device_status) AND (c.deleted_at IS NULL))
  ORDER BY c.created_at DESC;


--
-- Name: v_partner_camera_summary; Type: VIEW; Schema: auth; Owner: -
--

CREATE VIEW auth.v_partner_camera_summary AS
 SELECT partner_id,
    count(*) AS total_cameras,
    count(
        CASE
            WHEN (status = 'active'::public.device_status) THEN 1
            ELSE NULL::integer
        END) AS active_cameras,
    count(
        CASE
            WHEN (status = 'inactive'::public.device_status) THEN 1
            ELSE NULL::integer
        END) AS inactive_cameras,
    count(
        CASE
            WHEN (status = 'revoked'::public.device_status) THEN 1
            ELSE NULL::integer
        END) AS revoked_cameras,
    min(created_at) AS first_camera_created,
    max(created_at) AS last_camera_created
   FROM auth.cameras
  WHERE (deleted_at IS NULL)
  GROUP BY partner_id;


--
-- Name: api_call_logs; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.api_call_logs (
    id bigint NOT NULL,
    device_id uuid,
    api_id bigint NOT NULL,
    request_method text NOT NULL,
    request_path text NOT NULL,
    request_params jsonb DEFAULT '{}'::jsonb NOT NULL,
    request_body jsonb,
    status_code integer,
    response_body jsonb,
    latency_ms integer,
    ok boolean GENERATED ALWAYS AS (((status_code >= 200) AND (status_code <= 299))) STORED,
    error_message text,
    called_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: api_call_logs_id_seq; Type: SEQUENCE; Schema: camera; Owner: -
--

CREATE SEQUENCE camera.api_call_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: api_call_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: camera; Owner: -
--

ALTER SEQUENCE camera.api_call_logs_id_seq OWNED BY camera.api_call_logs.id;


--
-- Name: api_endpoints; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.api_endpoints (
    id bigint NOT NULL,
    vendor text DEFAULT 'dahua'::text NOT NULL,
    category text NOT NULL,
    method text NOT NULL,
    path text NOT NULL,
    params_schema jsonb DEFAULT '{}'::jsonb NOT NULL,
    response_schema jsonb DEFAULT '{}'::jsonb NOT NULL,
    description text,
    is_enabled boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT api_endpoints_method_check CHECK ((method = ANY (ARRAY['GET'::text, 'POST'::text, 'PUT'::text, 'DELETE'::text])))
);


--
-- Name: api_endpoints_id_seq; Type: SEQUENCE; Schema: camera; Owner: -
--

CREATE SEQUENCE camera.api_endpoints_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: api_endpoints_id_seq; Type: SEQUENCE OWNED BY; Schema: camera; Owner: -
--

ALTER SEQUENCE camera.api_endpoints_id_seq OWNED BY camera.api_endpoints.id;


--
-- Name: camera_sessions; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.camera_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    session_id text NOT NULL,
    device_id uuid NOT NULL,
    partner_id uuid NOT NULL,
    session_type character varying(20) NOT NULL,
    session_status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    session_start_time timestamp with time zone NOT NULL,
    session_end_time timestamp with time zone,
    last_activity_time timestamp with time zone NOT NULL,
    connection_info jsonb DEFAULT '{}'::jsonb NOT NULL,
    current_status jsonb DEFAULT '{}'::jsonb NOT NULL,
    current_pan_tilt jsonb DEFAULT '{}'::jsonb NOT NULL,
    current_zoom_focus jsonb DEFAULT '{}'::jsonb NOT NULL,
    active_commands integer DEFAULT 0 NOT NULL,
    total_commands integer DEFAULT 0 NOT NULL,
    error_count integer DEFAULT 0 NOT NULL,
    quality_score integer,
    server_ip inet,
    client_ip inet,
    termination_reason character varying(100),
    timeout_seconds integer DEFAULT 3600 NOT NULL,
    notification_settings jsonb DEFAULT '{}'::jsonb NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_camera_sessions_session_status CHECK (((session_status)::text = ANY (ARRAY[('active'::character varying)::text, ('paused'::character varying)::text, ('terminated'::character varying)::text, ('expired'::character varying)::text]))),
    CONSTRAINT chk_camera_sessions_session_type CHECK (((session_type)::text = ANY (ARRAY[('control'::character varying)::text, ('monitoring'::character varying)::text, ('recording'::character varying)::text, ('maintenance'::character varying)::text])))
);


--
-- Name: TABLE camera_sessions; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON TABLE camera.camera_sessions IS '카메라와의 실시간 제어 세션을 관리하는 테이블';


--
-- Name: COLUMN camera_sessions.session_id; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.session_id IS '세션 고유 ID';


--
-- Name: COLUMN camera_sessions.device_id; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.device_id IS '디바이스 ID';


--
-- Name: COLUMN camera_sessions.partner_id; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.partner_id IS '파트너 ID';


--
-- Name: COLUMN camera_sessions.session_type; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.session_type IS '세션 타입 (control, monitoring, recording, maintenance)';


--
-- Name: COLUMN camera_sessions.session_status; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.session_status IS '세션 상태 (active, paused, terminated, expired)';


--
-- Name: COLUMN camera_sessions.connection_info; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.connection_info IS '연결 정보 (프로토콜, 포트, 인증 정보 등)';


--
-- Name: COLUMN camera_sessions.current_status; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.current_status IS '현재 상태 정보';


--
-- Name: COLUMN camera_sessions.current_pan_tilt; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.current_pan_tilt IS '현재 패닐/틸트 위치';


--
-- Name: COLUMN camera_sessions.current_zoom_focus; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.current_zoom_focus IS '현재 줌/포커스 위치';


--
-- Name: COLUMN camera_sessions.quality_score; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.quality_score IS '세션 품질 점수 (0-100)';


--
-- Name: COLUMN camera_sessions.server_ip; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.server_ip IS '서버 IP 주소';


--
-- Name: COLUMN camera_sessions.client_ip; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.client_ip IS '클라이언트 IP 주소';


--
-- Name: COLUMN camera_sessions.termination_reason; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.termination_reason IS '세션 종료 사유';


--
-- Name: COLUMN camera_sessions.timeout_seconds; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.timeout_seconds IS '세션 타임아웃 시간 (초)';


--
-- Name: COLUMN camera_sessions.notification_settings; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.notification_settings IS '알림 설정';


--
-- Name: COLUMN camera_sessions.metadata; Type: COMMENT; Schema: camera; Owner: -
--

COMMENT ON COLUMN camera.camera_sessions.metadata IS '세션 메타데이터';


--
-- Name: devices; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.devices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    model_id uuid NOT NULL,
    camera_key text NOT NULL,
    name text NOT NULL,
    status text NOT NULL,
    credential_username text,
    credential_password text,
    location_label text,
    latitude numeric(9,6),
    longitude numeric(9,6),
    install_height_m numeric(5,2),
    orientation_deg numeric(6,2),
    tags text[] DEFAULT '{}'::text[],
    meta jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone,
    CONSTRAINT devices_status_check CHECK ((status = ANY (ARRAY['provisioned'::text, 'active'::text, 'inactive'::text, 'maintenance'::text, 'error'::text])))
);


--
-- Name: firmware_updates; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.firmware_updates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    firmware_id uuid NOT NULL,
    from_version text,
    to_version text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    progress_percent integer DEFAULT 0,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    error_message text,
    error_code text,
    retry_count integer DEFAULT 0,
    max_retries integer DEFAULT 3,
    download_url text,
    checksum_verified boolean DEFAULT false,
    backup_created boolean DEFAULT false,
    backup_path text,
    initiated_by uuid,
    scheduled_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    CONSTRAINT firmware_updates_progress_check CHECK (((progress_percent >= 0) AND (progress_percent <= 100))),
    CONSTRAINT firmware_updates_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'downloading'::text, 'downloaded'::text, 'installing'::text, 'verifying'::text, 'completed'::text, 'failed'::text, 'rolled_back'::text, 'cancelled'::text])))
);


--
-- Name: firmwares; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.firmwares (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    model_id uuid NOT NULL,
    version text NOT NULL,
    build_number text,
    release_date date NOT NULL,
    file_size_bytes bigint NOT NULL,
    checksum_md5 text,
    checksum_sha256 text,
    download_url text,
    is_stable boolean DEFAULT true,
    is_latest boolean DEFAULT false,
    release_notes text,
    compatibility_matrix jsonb,
    installation_instructions text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone
);


--
-- Name: model_api_support; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.model_api_support (
    model_id uuid NOT NULL,
    api_id bigint NOT NULL,
    supported boolean DEFAULT true NOT NULL,
    min_firmware text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: model_capabilities; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.model_capabilities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    model_id uuid NOT NULL,
    max_resolution_width integer NOT NULL,
    max_resolution_height integer NOT NULL,
    max_frame_rate integer NOT NULL,
    supported_codecs text[] DEFAULT '{}'::text[],
    supported_protocols text[] DEFAULT '{}'::text[],
    has_audio boolean DEFAULT false,
    has_ptz boolean DEFAULT false,
    has_ir boolean DEFAULT false,
    has_wdr boolean DEFAULT false,
    has_ai_detection boolean DEFAULT false,
    max_channels integer DEFAULT 1,
    storage_capacity_gb integer,
    power_consumption_w integer,
    operating_temperature_min integer,
    operating_temperature_max integer,
    ip_rating text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone
);


--
-- Name: models; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.models (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    vendor text NOT NULL,
    family text NOT NULL,
    model_code text NOT NULL,
    mount text NOT NULL,
    sensor_inches numeric(4,2) NOT NULL,
    max_resolution text NOT NULL,
    max_fps_main integer NOT NULL,
    varifocal_range text,
    aperture_max text,
    ir_distance_m integer,
    wdr_db integer,
    audio_in_out text,
    alarm_in_out text,
    sd_max_gb integer,
    protection_ip text,
    protection_ik text,
    poe boolean DEFAULT false,
    power_12vdc boolean DEFAULT false,
    codec_support text[] DEFAULT '{}'::text[],
    onvif_profiles text[] DEFAULT '{}'::text[],
    protocols text[] DEFAULT '{}'::text[],
    operating_temp text,
    total_bw_mbps integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone,
    CONSTRAINT models_mount_check CHECK ((mount = ANY (ARRAY['dome'::text, 'bullet'::text, 'ptz'::text, 'other'::text])))
);


--
-- Name: network_interfaces; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.network_interfaces (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    interface_name text NOT NULL,
    interface_type text NOT NULL,
    ip_address text,
    subnet_mask text,
    gateway text,
    mac_address text,
    is_primary boolean DEFAULT false,
    is_active boolean DEFAULT true,
    bandwidth_mbps integer,
    signal_strength integer,
    connection_quality text,
    last_seen_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone,
    CONSTRAINT network_interfaces_interface_type_check CHECK ((interface_type = ANY (ARRAY['ethernet'::text, 'wifi'::text, 'cellular'::text])))
);


--
-- Name: publish_targets; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.publish_targets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    target_name text NOT NULL,
    protocol text NOT NULL,
    server_url text NOT NULL,
    stream_key text,
    username text,
    password text,
    port integer,
    path text,
    is_enabled boolean DEFAULT true,
    is_primary boolean DEFAULT false,
    retry_count integer DEFAULT 3,
    timeout_seconds integer DEFAULT 30,
    last_connected_at timestamp without time zone,
    connection_status text DEFAULT 'disconnected'::text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone,
    CONSTRAINT publish_targets_protocol_check CHECK ((protocol = ANY (ARRAY['rtmp'::text, 'rtsp'::text, 'hls'::text, 'dash'::text, 'webrtc'::text])))
);


--
-- Name: stream_profiles; Type: TABLE; Schema: camera; Owner: -
--

CREATE TABLE camera.stream_profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    profile_name text NOT NULL,
    stream_role text NOT NULL,
    resolution_width integer NOT NULL,
    resolution_height integer NOT NULL,
    frame_rate integer NOT NULL,
    bitrate_kbps integer NOT NULL,
    codec text DEFAULT 'H264'::text,
    quality_level text DEFAULT 'medium'::text,
    is_enabled boolean DEFAULT true,
    is_default boolean DEFAULT false,
    stream_url text,
    rtsp_path text,
    authentication_required boolean DEFAULT false,
    username text,
    password text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone,
    CONSTRAINT stream_profiles_stream_role_check CHECK ((stream_role = ANY (ARRAY['main'::text, 'sub1'::text, 'sub2'::text, 'sub3'::text])))
);


--
-- Name: v_active_devices_with_network; Type: VIEW; Schema: camera; Owner: -
--

CREATE VIEW camera.v_active_devices_with_network AS
 SELECT d.id AS device_id,
    d.partner_id,
    d.camera_key,
    d.name,
    d.status,
    d.location_label,
    d.latitude,
    d.longitude,
    m.vendor,
    m.family,
    m.model_code,
    ni.interface_name,
    ni.ip_address,
    ni.mac_address,
    ni.is_primary,
    ni.connection_quality,
    d.created_at
   FROM ((camera.devices d
     LEFT JOIN camera.models m ON ((d.model_id = m.id)))
     LEFT JOIN camera.network_interfaces ni ON (((d.id = ni.device_id) AND (ni.deleted_at IS NULL))))
  WHERE ((d.status = 'active'::text) AND (d.deleted_at IS NULL))
  ORDER BY d.created_at DESC;


--
-- Name: v_device_last_api_status; Type: VIEW; Schema: camera; Owner: -
--

CREATE VIEW camera.v_device_last_api_status AS
 SELECT DISTINCT ON (device_id, api_id) device_id,
    api_id,
    status_code,
    ok,
    latency_ms,
    called_at
   FROM camera.api_call_logs l
  ORDER BY device_id, api_id, called_at DESC;


--
-- Name: v_devices_stream_profiles; Type: VIEW; Schema: camera; Owner: -
--

CREATE VIEW camera.v_devices_stream_profiles AS
 SELECT d.id AS device_id,
    d.partner_id,
    d.camera_key,
    d.name,
    sp.id AS profile_id,
    sp.profile_name,
    sp.stream_role,
    sp.resolution_width,
    sp.resolution_height,
    sp.frame_rate,
    sp.codec,
    sp.stream_url,
    sp.is_enabled,
    sp.is_default
   FROM (camera.devices d
     JOIN camera.stream_profiles sp ON (((d.id = sp.device_id) AND (sp.deleted_at IS NULL))))
  WHERE (d.deleted_at IS NULL)
  ORDER BY d.camera_key, sp.stream_role;


--
-- Name: v_partner_device_summary; Type: VIEW; Schema: camera; Owner: -
--

CREATE VIEW camera.v_partner_device_summary AS
 SELECT partner_id,
    count(*) AS total_devices,
    count(
        CASE
            WHEN (status = 'active'::text) THEN 1
            ELSE NULL::integer
        END) AS active_devices,
    count(
        CASE
            WHEN (status = 'inactive'::text) THEN 1
            ELSE NULL::integer
        END) AS inactive_devices,
    count(
        CASE
            WHEN (status = 'maintenance'::text) THEN 1
            ELSE NULL::integer
        END) AS maintenance_devices,
    count(
        CASE
            WHEN (status = 'error'::text) THEN 1
            ELSE NULL::integer
        END) AS error_devices,
    min(created_at) AS first_device_created,
    max(created_at) AS last_device_created
   FROM camera.devices
  WHERE (deleted_at IS NULL)
  GROUP BY partner_id;


--
-- Name: device_events; Type: TABLE; Schema: events; Owner: -
--

CREATE TABLE events.device_events (
    id bigint NOT NULL,
    device_id uuid NOT NULL,
    vendor text DEFAULT 'dahua'::text NOT NULL,
    event_type text NOT NULL,
    severity text,
    event_time timestamp with time zone NOT NULL,
    received_at timestamp with time zone DEFAULT now() NOT NULL,
    payload_raw jsonb NOT NULL,
    correl_id text,
    handled boolean DEFAULT false NOT NULL,
    notes text
);


--
-- Name: device_events_id_seq; Type: SEQUENCE; Schema: events; Owner: -
--

CREATE SEQUENCE events.device_events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: device_events_id_seq; Type: SEQUENCE OWNED BY; Schema: events; Owner: -
--

ALTER SEQUENCE events.device_events_id_seq OWNED BY events.device_events.id;


--
-- Name: device_status_history; Type: TABLE; Schema: monitoring; Owner: -
--

CREATE TABLE monitoring.device_status_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    status text NOT NULL,
    previous_status text,
    reason text,
    message text,
    metadata jsonb,
    duration_seconds integer,
    changed_at timestamp without time zone DEFAULT now(),
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone
);


--
-- Name: health_checks; Type: TABLE; Schema: monitoring; Owner: -
--

CREATE TABLE monitoring.health_checks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    check_type text NOT NULL,
    status text NOT NULL,
    value numeric,
    unit text,
    threshold_warning numeric,
    threshold_critical numeric,
    message text,
    details jsonb,
    checked_at timestamp without time zone DEFAULT now(),
    next_check_at timestamp without time zone,
    is_enabled boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone,
    CONSTRAINT health_checks_check_type_check CHECK ((check_type = ANY (ARRAY['reachability'::text, 'rtt'::text, 'temperature'::text, 'sd_card'::text, 'alarm'::text, 'stream_quality'::text, 'disk_space'::text]))),
    CONSTRAINT health_checks_status_check CHECK ((status = ANY (ARRAY['ok'::text, 'warning'::text, 'critical'::text, 'unknown'::text])))
);


--
-- Name: api_call_logs id; Type: DEFAULT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.api_call_logs ALTER COLUMN id SET DEFAULT nextval('camera.api_call_logs_id_seq'::regclass);


--
-- Name: api_endpoints id; Type: DEFAULT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.api_endpoints ALTER COLUMN id SET DEFAULT nextval('camera.api_endpoints_id_seq'::regclass);


--
-- Name: device_events id; Type: DEFAULT; Schema: events; Owner: -
--

ALTER TABLE ONLY events.device_events ALTER COLUMN id SET DEFAULT nextval('events.device_events_id_seq'::regclass);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: audit; Owner: -
--

ALTER TABLE ONLY audit.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: camera_credentials camera_credentials_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.camera_credentials
    ADD CONSTRAINT camera_credentials_pkey PRIMARY KEY (id);


--
-- Name: cameras cameras_camera_key_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.cameras
    ADD CONSTRAINT cameras_camera_key_key UNIQUE (camera_key);


--
-- Name: cameras cameras_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.cameras
    ADD CONSTRAINT cameras_pkey PRIMARY KEY (id);


--
-- Name: api_call_logs api_call_logs_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.api_call_logs
    ADD CONSTRAINT api_call_logs_pkey PRIMARY KEY (id);


--
-- Name: api_endpoints api_endpoints_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.api_endpoints
    ADD CONSTRAINT api_endpoints_pkey PRIMARY KEY (id);


--
-- Name: api_endpoints api_endpoints_vendor_method_path_key; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.api_endpoints
    ADD CONSTRAINT api_endpoints_vendor_method_path_key UNIQUE (vendor, method, path);


--
-- Name: camera_sessions camera_sessions_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.camera_sessions
    ADD CONSTRAINT camera_sessions_pkey PRIMARY KEY (id);


--
-- Name: camera_sessions camera_sessions_session_id_key; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.camera_sessions
    ADD CONSTRAINT camera_sessions_session_id_key UNIQUE (session_id);


--
-- Name: devices devices_camera_key_key; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.devices
    ADD CONSTRAINT devices_camera_key_key UNIQUE (camera_key);


--
-- Name: devices devices_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.devices
    ADD CONSTRAINT devices_pkey PRIMARY KEY (id);


--
-- Name: firmware_updates firmware_updates_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.firmware_updates
    ADD CONSTRAINT firmware_updates_pkey PRIMARY KEY (id);


--
-- Name: firmwares firmwares_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.firmwares
    ADD CONSTRAINT firmwares_pkey PRIMARY KEY (id);


--
-- Name: model_api_support model_api_support_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.model_api_support
    ADD CONSTRAINT model_api_support_pkey PRIMARY KEY (model_id, api_id);


--
-- Name: model_capabilities model_capabilities_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.model_capabilities
    ADD CONSTRAINT model_capabilities_pkey PRIMARY KEY (id);


--
-- Name: models models_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.models
    ADD CONSTRAINT models_pkey PRIMARY KEY (id);


--
-- Name: network_interfaces network_interfaces_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.network_interfaces
    ADD CONSTRAINT network_interfaces_pkey PRIMARY KEY (id);


--
-- Name: publish_targets publish_targets_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.publish_targets
    ADD CONSTRAINT publish_targets_pkey PRIMARY KEY (id);


--
-- Name: stream_profiles stream_profiles_pkey; Type: CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.stream_profiles
    ADD CONSTRAINT stream_profiles_pkey PRIMARY KEY (id);


--
-- Name: device_events device_events_pkey; Type: CONSTRAINT; Schema: events; Owner: -
--

ALTER TABLE ONLY events.device_events
    ADD CONSTRAINT device_events_pkey PRIMARY KEY (id);


--
-- Name: device_status_history device_status_history_pkey; Type: CONSTRAINT; Schema: monitoring; Owner: -
--

ALTER TABLE ONLY monitoring.device_status_history
    ADD CONSTRAINT device_status_history_pkey PRIMARY KEY (id);


--
-- Name: health_checks health_checks_pkey; Type: CONSTRAINT; Schema: monitoring; Owner: -
--

ALTER TABLE ONLY monitoring.health_checks
    ADD CONSTRAINT health_checks_pkey PRIMARY KEY (id);


--
-- Name: idx_audit_logs_action; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_audit_logs_action ON audit.audit_logs USING btree (action);


--
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_audit_logs_created_at ON audit.audit_logs USING btree (created_at);


--
-- Name: idx_audit_logs_entity_id; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_audit_logs_entity_id ON audit.audit_logs USING btree (entity_id);


--
-- Name: idx_audit_logs_entity_type; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_audit_logs_entity_type ON audit.audit_logs USING btree (entity_type);


--
-- Name: idx_audit_logs_entity_type_id; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_audit_logs_entity_type_id ON audit.audit_logs USING btree (entity_type, entity_id);


--
-- Name: idx_audit_logs_user_id; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_audit_logs_user_id ON audit.audit_logs USING btree (user_id);


--
-- Name: idx_camera_credentials_active_from; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_camera_credentials_active_from ON auth.camera_credentials USING btree (active_from);


--
-- Name: idx_camera_credentials_active_until; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_camera_credentials_active_until ON auth.camera_credentials USING btree (active_until);


--
-- Name: idx_camera_credentials_camera_id; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_camera_credentials_camera_id ON auth.camera_credentials USING btree (camera_id);


--
-- Name: idx_camera_credentials_camera_status; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_camera_credentials_camera_status ON auth.camera_credentials USING btree (camera_id, status);


--
-- Name: idx_camera_credentials_deleted_at; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_camera_credentials_deleted_at ON auth.camera_credentials USING btree (deleted_at);


--
-- Name: idx_camera_credentials_status; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_camera_credentials_status ON auth.camera_credentials USING btree (status);


--
-- Name: idx_cameras_camera_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_cameras_camera_key ON auth.cameras USING btree (camera_key);


--
-- Name: idx_cameras_deleted_at; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_cameras_deleted_at ON auth.cameras USING btree (deleted_at);


--
-- Name: idx_cameras_partner_id; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_cameras_partner_id ON auth.cameras USING btree (partner_id);


--
-- Name: idx_cameras_partner_status; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_cameras_partner_status ON auth.cameras USING btree (partner_id, status);


--
-- Name: idx_cameras_status; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_cameras_status ON auth.cameras USING btree (status);


--
-- Name: idx_camera_sessions_deleted_at; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_camera_sessions_deleted_at ON camera.camera_sessions USING btree (deleted_at);


--
-- Name: idx_camera_sessions_device_id; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_camera_sessions_device_id ON camera.camera_sessions USING btree (device_id);


--
-- Name: idx_camera_sessions_device_session_status; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_camera_sessions_device_session_status ON camera.camera_sessions USING btree (device_id, session_status);


--
-- Name: idx_camera_sessions_partner_id; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_camera_sessions_partner_id ON camera.camera_sessions USING btree (partner_id);


--
-- Name: idx_camera_sessions_session_start_time; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_camera_sessions_session_start_time ON camera.camera_sessions USING btree (session_start_time DESC);


--
-- Name: idx_camera_sessions_session_status; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_camera_sessions_session_status ON camera.camera_sessions USING btree (session_status);


--
-- Name: idx_devices_camera_key; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_devices_camera_key ON camera.devices USING btree (camera_key);


--
-- Name: idx_devices_deleted_at; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_devices_deleted_at ON camera.devices USING btree (deleted_at);


--
-- Name: idx_devices_model_id; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_devices_model_id ON camera.devices USING btree (model_id);


--
-- Name: idx_devices_partner_id; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_devices_partner_id ON camera.devices USING btree (partner_id);


--
-- Name: idx_devices_partner_status; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_devices_partner_status ON camera.devices USING btree (partner_id, status);


--
-- Name: idx_devices_status; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_devices_status ON camera.devices USING btree (status);


--
-- Name: idx_firmware_updates_deleted_at; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_firmware_updates_deleted_at ON camera.firmware_updates USING btree (deleted_at);


--
-- Name: idx_firmware_updates_device_id; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_firmware_updates_device_id ON camera.firmware_updates USING btree (device_id);


--
-- Name: idx_firmware_updates_scheduled_at; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_firmware_updates_scheduled_at ON camera.firmware_updates USING btree (scheduled_at);


--
-- Name: idx_firmware_updates_status; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_firmware_updates_status ON camera.firmware_updates USING btree (status);


--
-- Name: idx_models_deleted_at; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_models_deleted_at ON camera.models USING btree (deleted_at);


--
-- Name: idx_models_family; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_models_family ON camera.models USING btree (family);


--
-- Name: idx_models_model_code; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_models_model_code ON camera.models USING btree (model_code);


--
-- Name: idx_models_vendor; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_models_vendor ON camera.models USING btree (vendor);


--
-- Name: idx_network_if_device; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_network_if_device ON camera.network_interfaces USING btree (device_id);


--
-- Name: idx_network_interfaces_device_id; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_network_interfaces_device_id ON camera.network_interfaces USING btree (device_id);


--
-- Name: idx_network_interfaces_ip_address; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_network_interfaces_ip_address ON camera.network_interfaces USING btree (ip_address);


--
-- Name: idx_network_interfaces_is_primary; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_network_interfaces_is_primary ON camera.network_interfaces USING btree (is_primary);


--
-- Name: idx_publish_targets_device_id; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_publish_targets_device_id ON camera.publish_targets USING btree (device_id);


--
-- Name: idx_publish_targets_is_primary; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_publish_targets_is_primary ON camera.publish_targets USING btree (is_primary);


--
-- Name: idx_publish_targets_protocol; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_publish_targets_protocol ON camera.publish_targets USING btree (protocol);


--
-- Name: idx_stream_profiles_default; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_stream_profiles_default ON camera.stream_profiles USING btree (device_id, is_default);


--
-- Name: idx_stream_profiles_device_id; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_stream_profiles_device_id ON camera.stream_profiles USING btree (device_id);


--
-- Name: idx_stream_profiles_is_default; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_stream_profiles_is_default ON camera.stream_profiles USING btree (is_default);


--
-- Name: idx_stream_profiles_stream_role; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX idx_stream_profiles_stream_role ON camera.stream_profiles USING btree (stream_role);


--
-- Name: ix_api_call_logs_api_time; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX ix_api_call_logs_api_time ON camera.api_call_logs USING btree (api_id, called_at DESC);


--
-- Name: ix_api_call_logs_device_time; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX ix_api_call_logs_device_time ON camera.api_call_logs USING btree (device_id, called_at DESC);


--
-- Name: ix_api_call_logs_ok; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX ix_api_call_logs_ok ON camera.api_call_logs USING btree (ok);


--
-- Name: ix_endpoints_cat; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX ix_endpoints_cat ON camera.api_endpoints USING btree (vendor, category, method);


--
-- Name: ix_model_api_support_api; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX ix_model_api_support_api ON camera.model_api_support USING btree (api_id);


--
-- Name: ix_model_api_support_model; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX ix_model_api_support_model ON camera.model_api_support USING btree (model_id);


--
-- Name: ix_model_api_support_supported; Type: INDEX; Schema: camera; Owner: -
--

CREATE INDEX ix_model_api_support_supported ON camera.model_api_support USING btree (supported);


--
-- Name: uq_api_endpoints_vmp; Type: INDEX; Schema: camera; Owner: -
--

CREATE UNIQUE INDEX uq_api_endpoints_vmp ON camera.api_endpoints USING btree (vendor, method, path);


--
-- Name: ix_device_events_device_time; Type: INDEX; Schema: events; Owner: -
--

CREATE INDEX ix_device_events_device_time ON events.device_events USING btree (device_id, event_time DESC);


--
-- Name: ix_device_events_handled; Type: INDEX; Schema: events; Owner: -
--

CREATE INDEX ix_device_events_handled ON events.device_events USING btree (handled);


--
-- Name: ix_device_events_type_time; Type: INDEX; Schema: events; Owner: -
--

CREATE INDEX ix_device_events_type_time ON events.device_events USING btree (event_type, event_time DESC);


--
-- Name: idx_device_status_history_changed_at; Type: INDEX; Schema: monitoring; Owner: -
--

CREATE INDEX idx_device_status_history_changed_at ON monitoring.device_status_history USING btree (changed_at);


--
-- Name: idx_device_status_history_device_id; Type: INDEX; Schema: monitoring; Owner: -
--

CREATE INDEX idx_device_status_history_device_id ON monitoring.device_status_history USING btree (device_id);


--
-- Name: idx_device_status_history_status; Type: INDEX; Schema: monitoring; Owner: -
--

CREATE INDEX idx_device_status_history_status ON monitoring.device_status_history USING btree (status);


--
-- Name: idx_health_checks_check_type; Type: INDEX; Schema: monitoring; Owner: -
--

CREATE INDEX idx_health_checks_check_type ON monitoring.health_checks USING btree (check_type);


--
-- Name: idx_health_checks_checked_at; Type: INDEX; Schema: monitoring; Owner: -
--

CREATE INDEX idx_health_checks_checked_at ON monitoring.health_checks USING btree (checked_at);


--
-- Name: idx_health_checks_device_id; Type: INDEX; Schema: monitoring; Owner: -
--

CREATE INDEX idx_health_checks_device_id ON monitoring.health_checks USING btree (device_id);


--
-- Name: idx_health_checks_status; Type: INDEX; Schema: monitoring; Owner: -
--

CREATE INDEX idx_health_checks_status ON monitoring.health_checks USING btree (status);


--
-- Name: audit_logs update_audit_logs_updated_at; Type: TRIGGER; Schema: audit; Owner: -
--

CREATE TRIGGER update_audit_logs_updated_at BEFORE UPDATE ON audit.audit_logs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: camera_credentials update_camera_credentials_updated_at; Type: TRIGGER; Schema: auth; Owner: -
--

CREATE TRIGGER update_camera_credentials_updated_at BEFORE UPDATE ON auth.camera_credentials FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: cameras update_cameras_updated_at; Type: TRIGGER; Schema: auth; Owner: -
--

CREATE TRIGGER update_cameras_updated_at BEFORE UPDATE ON auth.cameras FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: api_endpoints trg_touch_api_endpoints; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER trg_touch_api_endpoints BEFORE UPDATE ON camera.api_endpoints FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: model_api_support trg_touch_model_api_support; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER trg_touch_model_api_support BEFORE UPDATE ON camera.model_api_support FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: camera_sessions update_camera_sessions_updated_at; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER update_camera_sessions_updated_at BEFORE UPDATE ON camera.camera_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: devices update_devices_updated_at; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON camera.devices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: firmware_updates update_firmware_updates_updated_at; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER update_firmware_updates_updated_at BEFORE UPDATE ON camera.firmware_updates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: models update_models_updated_at; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER update_models_updated_at BEFORE UPDATE ON camera.models FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: network_interfaces update_network_interfaces_updated_at; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER update_network_interfaces_updated_at BEFORE UPDATE ON camera.network_interfaces FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: publish_targets update_publish_targets_updated_at; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER update_publish_targets_updated_at BEFORE UPDATE ON camera.publish_targets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: stream_profiles update_stream_profiles_updated_at; Type: TRIGGER; Schema: camera; Owner: -
--

CREATE TRIGGER update_stream_profiles_updated_at BEFORE UPDATE ON camera.stream_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: device_status_history update_device_status_history_updated_at; Type: TRIGGER; Schema: monitoring; Owner: -
--

CREATE TRIGGER update_device_status_history_updated_at BEFORE UPDATE ON monitoring.device_status_history FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: health_checks update_health_checks_updated_at; Type: TRIGGER; Schema: monitoring; Owner: -
--

CREATE TRIGGER update_health_checks_updated_at BEFORE UPDATE ON monitoring.health_checks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: camera_credentials camera_credentials_camera_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.camera_credentials
    ADD CONSTRAINT camera_credentials_camera_id_fkey FOREIGN KEY (camera_id) REFERENCES auth.cameras(id) ON DELETE CASCADE;


--
-- Name: api_call_logs api_call_logs_api_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.api_call_logs
    ADD CONSTRAINT api_call_logs_api_id_fkey FOREIGN KEY (api_id) REFERENCES camera.api_endpoints(id) ON DELETE SET NULL;


--
-- Name: api_call_logs api_call_logs_device_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.api_call_logs
    ADD CONSTRAINT api_call_logs_device_id_fkey FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE SET NULL;


--
-- Name: devices devices_model_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.devices
    ADD CONSTRAINT devices_model_id_fkey FOREIGN KEY (model_id) REFERENCES camera.models(id) ON DELETE CASCADE;


--
-- Name: firmwares firmwares_model_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.firmwares
    ADD CONSTRAINT firmwares_model_id_fkey FOREIGN KEY (model_id) REFERENCES camera.models(id) ON DELETE CASCADE;


--
-- Name: camera_sessions fk_camera_sessions_device_id; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.camera_sessions
    ADD CONSTRAINT fk_camera_sessions_device_id FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE CASCADE;


--
-- Name: firmware_updates fk_firmware_updates_device_id; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.firmware_updates
    ADD CONSTRAINT fk_firmware_updates_device_id FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE CASCADE;


--
-- Name: firmware_updates fk_firmware_updates_firmware_id; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.firmware_updates
    ADD CONSTRAINT fk_firmware_updates_firmware_id FOREIGN KEY (firmware_id) REFERENCES camera.firmwares(id) ON DELETE CASCADE;


--
-- Name: model_api_support model_api_support_api_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.model_api_support
    ADD CONSTRAINT model_api_support_api_id_fkey FOREIGN KEY (api_id) REFERENCES camera.api_endpoints(id) ON DELETE CASCADE;


--
-- Name: model_api_support model_api_support_model_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.model_api_support
    ADD CONSTRAINT model_api_support_model_id_fkey FOREIGN KEY (model_id) REFERENCES camera.models(id) ON DELETE CASCADE;


--
-- Name: model_capabilities model_capabilities_model_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.model_capabilities
    ADD CONSTRAINT model_capabilities_model_id_fkey FOREIGN KEY (model_id) REFERENCES camera.models(id) ON DELETE CASCADE;


--
-- Name: network_interfaces network_interfaces_device_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.network_interfaces
    ADD CONSTRAINT network_interfaces_device_id_fkey FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE CASCADE;


--
-- Name: publish_targets publish_targets_device_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.publish_targets
    ADD CONSTRAINT publish_targets_device_id_fkey FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE CASCADE;


--
-- Name: stream_profiles stream_profiles_device_id_fkey; Type: FK CONSTRAINT; Schema: camera; Owner: -
--

ALTER TABLE ONLY camera.stream_profiles
    ADD CONSTRAINT stream_profiles_device_id_fkey FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE CASCADE;


--
-- Name: device_events device_events_device_id_fkey; Type: FK CONSTRAINT; Schema: events; Owner: -
--

ALTER TABLE ONLY events.device_events
    ADD CONSTRAINT device_events_device_id_fkey FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE CASCADE;


--
-- Name: device_status_history device_status_history_device_id_fkey; Type: FK CONSTRAINT; Schema: monitoring; Owner: -
--

ALTER TABLE ONLY monitoring.device_status_history
    ADD CONSTRAINT device_status_history_device_id_fkey FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE CASCADE;


--
-- Name: health_checks health_checks_device_id_fkey; Type: FK CONSTRAINT; Schema: monitoring; Owner: -
--

ALTER TABLE ONLY monitoring.health_checks
    ADD CONSTRAINT health_checks_device_id_fkey FOREIGN KEY (device_id) REFERENCES camera.devices(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict iqZTSOk9azgf6hoc8BpZRIfyWd4DfS7jPiw7djq9zcsP5miwOapXwoLIJecSY70

