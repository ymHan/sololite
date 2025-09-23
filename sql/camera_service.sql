-- =====================================================================
-- SoloLite Camera Service Database Schema
-- =====================================================================
-- 서비스: 카메라 및 디바이스 관리
-- 역할: 카메라 모델, 장치 관리, 스트림 설정, 네트워크 관리
-- 생성일: 2024-09-23
-- 버전: 1.0.0
-- =====================================================================

--
-- PostgreSQL database dump
--

\restrict raL6p0bhoTC33C8JPtZO2XkvFfD3XGahPAgrWQnahiL6YaRvuPet2L03ec7BB8V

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
-- Name: camera_service; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA camera_service;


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
-- Name: audit_logs_action_enum; Type: TYPE; Schema: camera_service; Owner: -
--

CREATE TYPE camera_service.audit_logs_action_enum AS ENUM (
    'create',
    'update',
    'delete',
    'login',
    'logout',
    'config_change',
    'firmware_update',
    'status_change',
    'alarm_trigger',
    'health_check'
);


--
-- Name: devices_status_enum; Type: TYPE; Schema: camera_service; Owner: -
--

CREATE TYPE camera_service.devices_status_enum AS ENUM (
    'provisioned',
    'active',
    'inactive',
    'maintenance',
    'error'
);


--
-- Name: health_checks_check_type_enum; Type: TYPE; Schema: camera_service; Owner: -
--

CREATE TYPE camera_service.health_checks_check_type_enum AS ENUM (
    'reachability',
    'rtt',
    'temperature',
    'sd_card',
    'alarm',
    'stream_quality',
    'disk_space'
);


--
-- Name: models_mount_enum; Type: TYPE; Schema: camera_service; Owner: -
--

CREATE TYPE camera_service.models_mount_enum AS ENUM (
    'dome',
    'bullet',
    'ptz',
    'other'
);


--
-- Name: network_interfaces_interface_type_enum; Type: TYPE; Schema: camera_service; Owner: -
--

CREATE TYPE camera_service.network_interfaces_interface_type_enum AS ENUM (
    'ethernet',
    'wifi',
    'cellular'
);


--
-- Name: publish_targets_protocol_enum; Type: TYPE; Schema: camera_service; Owner: -
--

CREATE TYPE camera_service.publish_targets_protocol_enum AS ENUM (
    'rtmp',
    'rtsp',
    'srt',
    'rist'
);


--
-- Name: stream_profiles_stream_role_enum; Type: TYPE; Schema: camera_service; Owner: -
--

CREATE TYPE camera_service.stream_profiles_stream_role_enum AS ENUM (
    'main',
    'sub1',
    'sub2',
    'sub3'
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


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.audit_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    entity_type character varying NOT NULL,
    entity_id character varying NOT NULL,
    action camera_service.audit_logs_action_enum NOT NULL,
    user_id character varying,
    user_name character varying,
    ip_address character varying,
    user_agent character varying,
    old_values jsonb,
    new_values jsonb,
    message character varying,
    severity character varying DEFAULT 'info'::character varying NOT NULL,
    metadata jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: device_status_history; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.device_status_history (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    status character varying NOT NULL,
    previous_status character varying,
    reason character varying,
    message character varying,
    metadata jsonb,
    duration_seconds integer,
    changed_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    "deviceId" uuid NOT NULL
);


--
-- Name: devices; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.devices (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    "partnerId" uuid NOT NULL,
    "modelId" uuid NOT NULL,
    "cameraKey" text NOT NULL,
    name text,
    status camera_service.devices_status_enum DEFAULT 'provisioned'::camera_service.devices_status_enum NOT NULL,
    "credentialUsername" text,
    "locationLabel" text,
    latitude numeric(9,6),
    longitude numeric(9,6),
    "installHeightM" numeric(5,2),
    "orientationDeg" numeric(6,2),
    tags text[],
    meta jsonb,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: firmwares; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.firmwares (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    model_id character varying NOT NULL,
    version character varying NOT NULL,
    build_number character varying,
    release_date timestamp without time zone NOT NULL,
    file_size_bytes integer NOT NULL,
    checksum_md5 character varying,
    checksum_sha256 character varying,
    download_url character varying,
    is_stable boolean DEFAULT true NOT NULL,
    is_latest boolean DEFAULT false NOT NULL,
    release_notes text,
    compatibility_matrix jsonb,
    installation_instructions text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    "modelId" uuid NOT NULL
);


--
-- Name: health_checks; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.health_checks (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    check_type camera_service.health_checks_check_type_enum NOT NULL,
    status character varying NOT NULL,
    value character varying,
    unit character varying,
    threshold_warning integer,
    threshold_critical integer,
    message character varying,
    details jsonb,
    checked_at timestamp without time zone NOT NULL,
    next_check_at timestamp without time zone,
    is_enabled boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    "deviceId" uuid NOT NULL
);


--
-- Name: model_capabilities; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.model_capabilities (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    model_id character varying NOT NULL,
    max_resolution_width integer NOT NULL,
    max_resolution_height integer NOT NULL,
    max_frame_rate integer NOT NULL,
    supported_codecs text[] NOT NULL,
    supported_protocols text[] NOT NULL,
    has_audio boolean DEFAULT false NOT NULL,
    has_ptz boolean DEFAULT false NOT NULL,
    has_ir boolean DEFAULT false NOT NULL,
    has_wdr boolean DEFAULT false NOT NULL,
    has_ai_detection boolean DEFAULT false NOT NULL,
    max_channels integer DEFAULT 1 NOT NULL,
    storage_capacity_gb integer,
    power_consumption_w integer,
    operating_temperature_min integer,
    operating_temperature_max integer,
    ip_rating character varying,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    "modelId" uuid NOT NULL
);


--
-- Name: models; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.models (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    vendor text NOT NULL,
    family text,
    "modelCode" text NOT NULL,
    mount camera_service.models_mount_enum DEFAULT 'other'::camera_service.models_mount_enum NOT NULL,
    "sensorInches" numeric(4,2),
    "maxResolution" text,
    "maxFpsMain" integer,
    "varifocalRange" text,
    "apertureMax" text,
    "irDistanceM" integer,
    "wdrDb" integer,
    "audioInOut" text,
    "alarmInOut" text,
    "sdMaxGb" integer,
    "protectionIp" text,
    "protectionIk" text,
    poe boolean,
    power12vdc boolean,
    "codecSupport" text[],
    "onvifProfiles" text[],
    protocols text[],
    "operatingTemp" text,
    "totalBwMbps" integer,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: network_interfaces; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.network_interfaces (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    interface_name character varying NOT NULL,
    interface_type camera_service.network_interfaces_interface_type_enum NOT NULL,
    ip_address character varying,
    subnet_mask character varying,
    gateway character varying,
    mac_address character varying,
    is_primary boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    bandwidth_mbps integer,
    signal_strength integer,
    connection_quality character varying,
    last_seen_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    "deviceId" uuid NOT NULL
);


--
-- Name: publish_targets; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.publish_targets (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    target_name character varying NOT NULL,
    protocol camera_service.publish_targets_protocol_enum NOT NULL,
    server_url character varying NOT NULL,
    stream_key character varying,
    username character varying,
    password character varying,
    port integer,
    path character varying,
    is_enabled boolean DEFAULT true NOT NULL,
    is_primary boolean DEFAULT false NOT NULL,
    retry_count integer DEFAULT 3 NOT NULL,
    timeout_seconds integer DEFAULT 30 NOT NULL,
    last_connected_at timestamp without time zone,
    connection_status character varying DEFAULT 'disconnected'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    "deviceId" uuid NOT NULL
);


--
-- Name: stream_profiles; Type: TABLE; Schema: camera_service; Owner: -
--

CREATE TABLE camera_service.stream_profiles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    profile_name character varying NOT NULL,
    stream_role camera_service.stream_profiles_stream_role_enum NOT NULL,
    resolution_width integer NOT NULL,
    resolution_height integer NOT NULL,
    frame_rate integer NOT NULL,
    bitrate_kbps integer NOT NULL,
    codec character varying DEFAULT 'H264'::character varying NOT NULL,
    quality_level character varying DEFAULT 'medium'::character varying NOT NULL,
    is_enabled boolean DEFAULT true NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    stream_url character varying,
    rtsp_path character varying,
    authentication_required boolean DEFAULT false NOT NULL,
    username character varying,
    password character varying,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    "deviceId" uuid NOT NULL
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id bigint NOT NULL,
    actor_type text NOT NULL,
    actor_id text,
    action text NOT NULL,
    target_type text,
    target_id text,
    meta jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE audit_logs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.audit_logs IS '감사 로그(행위/대상/메타/타임라인)';


--
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.audit_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- Name: device_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.device_status_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    previous_status public.camera_status NOT NULL,
    new_status public.camera_status NOT NULL,
    changed_at timestamp with time zone DEFAULT now() NOT NULL,
    changed_by text,
    notes text
);


--
-- Name: TABLE device_status_history; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.device_status_history IS '장치 상태 전이 이력(변경 추적)';


--
-- Name: devices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.devices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    model_id uuid NOT NULL,
    camera_key text NOT NULL,
    name text,
    status public.camera_status DEFAULT 'provisioned'::public.camera_status NOT NULL,
    credential_username text,
    location_label text,
    latitude numeric(9,6),
    longitude numeric(9,6),
    install_height_m numeric(5,2),
    orientation_deg numeric(6,2),
    tags text[],
    meta jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE devices; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.devices IS '카메라 장치 인벤토리(파트너 UUID 참조, 외부 FK 없음)';


--
-- Name: firmwares; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.firmwares (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    version text NOT NULL,
    released_at timestamp with time zone,
    installed_at timestamp with time zone,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE firmwares; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.firmwares IS '장치별 펌웨어 릴리즈/설치 이력';


--
-- Name: health_checks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.health_checks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    checked_at timestamp with time zone DEFAULT now() NOT NULL,
    reachable boolean,
    rtt_ms integer,
    temperature_c numeric(5,2),
    sd_health text,
    last_alarm_code text,
    extra jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE health_checks; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.health_checks IS '장치 헬스체크(Reachability/RTT/온도/SD/알람 등)';


--
-- Name: model_capabilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.model_capabilities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    model_id uuid NOT NULL,
    capabilities jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE model_capabilities; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.model_capabilities IS '모델 기능/능력치 JSON(검색 최적화용 GIN)';


--
-- Name: models; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.models (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    vendor text NOT NULL,
    family text,
    model_code text NOT NULL,
    mount public.mount_type DEFAULT 'other'::public.mount_type NOT NULL,
    sensor_inches numeric(4,2),
    max_resolution text,
    max_fps_main integer,
    varifocal_range text,
    aperture_max text,
    ir_distance_m integer,
    wdr_db integer,
    audio_in_out text,
    alarm_in_out text,
    sd_max_gb integer,
    protection_ip text,
    protection_ik text,
    poe boolean,
    power_12vdc boolean,
    codec_support text[],
    onvif_profiles text[],
    protocols text[],
    operating_temp text,
    total_bw_mbps integer,
    notes text,
    extra jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE models; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.models IS '카메라 모델 카탈로그(데이터시트 기반)';


--
-- Name: network_interfaces; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.network_interfaces (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    if_type public.net_if_type DEFAULT 'ethernet'::public.net_if_type NOT NULL,
    mac_address text,
    ipv4_address inet,
    ipv4_gateway inet,
    ipv4_netmask inet,
    vlan_id integer,
    poe_enabled boolean,
    mtu integer,
    dns_servers inet[],
    ntp_servers text[],
    reachable boolean,
    last_checked_at timestamp with time zone,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE network_interfaces; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.network_interfaces IS '장치별 NIC 정보(IP/VLAN/MTU/NTP/DNS/Reachability)';


--
-- Name: publish_targets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.publish_targets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    protocol public.publish_protocol DEFAULT 'rtmp'::public.publish_protocol NOT NULL,
    name text NOT NULL,
    host text NOT NULL,
    port integer,
    app text,
    stream_key text,
    username_ref text,
    querystring text,
    is_primary boolean DEFAULT false NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    priority integer DEFAULT 100 NOT NULL,
    extra jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE publish_targets; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.publish_targets IS '장치별 퍼블리시 목적지(RTMP/RTSP/SRT/RIST)';


--
-- Name: stream_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stream_profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    device_id uuid NOT NULL,
    role public.stream_role NOT NULL,
    codec text NOT NULL,
    resolution text NOT NULL,
    fps integer NOT NULL,
    bitrate_kbps integer,
    gop integer,
    profile_name text,
    rotation_deg integer,
    roi_regions jsonb,
    dnr_3d boolean,
    wdr_mode text,
    ssa_enabled boolean,
    smart_codec boolean,
    ai_codec boolean,
    extra jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE stream_profiles; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.stream_profiles IS '장치별 스트림 설정(main/sub)';


--
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- Name: audit_logs PK_1bb179d048bbc581caa3b013439; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.audit_logs
    ADD CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY (id);


--
-- Name: publish_targets PK_1dddc77f7e07fcfc4976b4c6f3f; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.publish_targets
    ADD CONSTRAINT "PK_1dddc77f7e07fcfc4976b4c6f3f" PRIMARY KEY (id);


--
-- Name: stream_profiles PK_697311719c41040d39375742b15; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.stream_profiles
    ADD CONSTRAINT "PK_697311719c41040d39375742b15" PRIMARY KEY (id);


--
-- Name: network_interfaces PK_6fe8238659b6714aaf0e01ec7de; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.network_interfaces
    ADD CONSTRAINT "PK_6fe8238659b6714aaf0e01ec7de" PRIMARY KEY (id);


--
-- Name: devices PK_b1514758245c12daf43486dd1f0; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.devices
    ADD CONSTRAINT "PK_b1514758245c12daf43486dd1f0" PRIMARY KEY (id);


--
-- Name: firmwares PK_c18df882af1ac7cc3b29993c6a4; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.firmwares
    ADD CONSTRAINT "PK_c18df882af1ac7cc3b29993c6a4" PRIMARY KEY (id);


--
-- Name: health_checks PK_d44fff043c925e9cb7790950160; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.health_checks
    ADD CONSTRAINT "PK_d44fff043c925e9cb7790950160" PRIMARY KEY (id);


--
-- Name: models PK_ef9ed7160ea69013636466bf2d5; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.models
    ADD CONSTRAINT "PK_ef9ed7160ea69013636466bf2d5" PRIMARY KEY (id);


--
-- Name: device_status_history PK_f4c1c12f22bc0847e159df048be; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.device_status_history
    ADD CONSTRAINT "PK_f4c1c12f22bc0847e159df048be" PRIMARY KEY (id);


--
-- Name: model_capabilities PK_ff7e4dddf65865845e11fc632da; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.model_capabilities
    ADD CONSTRAINT "PK_ff7e4dddf65865845e11fc632da" PRIMARY KEY (id);


--
-- Name: devices UQ_fbf869748565ace6384d099eb7c; Type: CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.devices
    ADD CONSTRAINT "UQ_fbf869748565ace6384d099eb7c" UNIQUE ("cameraKey");


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: device_status_history device_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_status_history
    ADD CONSTRAINT device_status_history_pkey PRIMARY KEY (id);


--
-- Name: devices devices_camera_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_camera_key_key UNIQUE (camera_key);


--
-- Name: devices devices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_pkey PRIMARY KEY (id);


--
-- Name: firmwares firmwares_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.firmwares
    ADD CONSTRAINT firmwares_pkey PRIMARY KEY (id);


--
-- Name: health_checks health_checks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_checks
    ADD CONSTRAINT health_checks_pkey PRIMARY KEY (id);


--
-- Name: model_capabilities model_capabilities_model_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.model_capabilities
    ADD CONSTRAINT model_capabilities_model_id_key UNIQUE (model_id);


--
-- Name: model_capabilities model_capabilities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.model_capabilities
    ADD CONSTRAINT model_capabilities_pkey PRIMARY KEY (id);


--
-- Name: models models_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.models
    ADD CONSTRAINT models_pkey PRIMARY KEY (id);


--
-- Name: models models_vendor_model_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.models
    ADD CONSTRAINT models_vendor_model_code_key UNIQUE (vendor, model_code);


--
-- Name: network_interfaces network_interfaces_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.network_interfaces
    ADD CONSTRAINT network_interfaces_pkey PRIMARY KEY (id);


--
-- Name: publish_targets publish_targets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publish_targets
    ADD CONSTRAINT publish_targets_pkey PRIMARY KEY (id);


--
-- Name: stream_profiles stream_profiles_device_id_role_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stream_profiles
    ADD CONSTRAINT stream_profiles_device_id_role_key UNIQUE (device_id, role);


--
-- Name: stream_profiles stream_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stream_profiles
    ADD CONSTRAINT stream_profiles_pkey PRIMARY KEY (id);


--
-- Name: IDX_109548e53193fa3b7043617eb8; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_109548e53193fa3b7043617eb8" ON camera_service.models USING btree (vendor);


--
-- Name: IDX_17d360bde9ed244fb473025fa1; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_17d360bde9ed244fb473025fa1" ON camera_service.device_status_history USING btree (status);


--
-- Name: IDX_21c7cd3a26e61718ff3a8ac823; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_21c7cd3a26e61718ff3a8ac823" ON camera_service.network_interfaces USING btree (device_id);


--
-- Name: IDX_2cd10fda8276bb995288acfbfb; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_2cd10fda8276bb995288acfbfb" ON camera_service.audit_logs USING btree (created_at);


--
-- Name: IDX_5704cd95a97444239e214b66ba; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_5704cd95a97444239e214b66ba" ON camera_service.model_capabilities USING btree (model_id);


--
-- Name: IDX_6a238e81353e6ad41c555b63db; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_6a238e81353e6ad41c555b63db" ON camera_service.devices USING btree ("partnerId");


--
-- Name: IDX_852970a32f8c192c01067227d1; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_852970a32f8c192c01067227d1" ON camera_service.models USING btree ("modelCode");


--
-- Name: IDX_85c204d8e47769ac183b32bf9c; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_85c204d8e47769ac183b32bf9c" ON camera_service.audit_logs USING btree (entity_id);


--
-- Name: IDX_87becb310933bce763689437a7; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_87becb310933bce763689437a7" ON camera_service.publish_targets USING btree (device_id);


--
-- Name: IDX_acfee515d08def526baa0752af; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_acfee515d08def526baa0752af" ON camera_service.device_status_history USING btree (device_id);


--
-- Name: IDX_bd2726fd31b35443f2245b93ba; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_bd2726fd31b35443f2245b93ba" ON camera_service.audit_logs USING btree (user_id);


--
-- Name: IDX_c37da3607f7214c3dda1803d09; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_c37da3607f7214c3dda1803d09" ON camera_service.devices USING btree (status);


--
-- Name: IDX_c93dd22ac4aca88737ba73ca8d; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_c93dd22ac4aca88737ba73ca8d" ON camera_service.health_checks USING btree (device_id);


--
-- Name: IDX_cee5459245f652b75eb2759b4c; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_cee5459245f652b75eb2759b4c" ON camera_service.audit_logs USING btree (action);


--
-- Name: IDX_de8a333249bda0939a8f3382f1; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_de8a333249bda0939a8f3382f1" ON camera_service.stream_profiles USING btree (device_id);


--
-- Name: IDX_e4b8a047f8b137fcec9e6bbacf; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_e4b8a047f8b137fcec9e6bbacf" ON camera_service.firmwares USING btree (model_id);


--
-- Name: IDX_ea9ba3dfb39050f831ee3be40d; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_ea9ba3dfb39050f831ee3be40d" ON camera_service.audit_logs USING btree (entity_type);


--
-- Name: IDX_f3135b8f2241a078614413e3c8; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_f3135b8f2241a078614413e3c8" ON camera_service.device_status_history USING btree (changed_at);


--
-- Name: IDX_fbf869748565ace6384d099eb7; Type: INDEX; Schema: camera_service; Owner: -
--

CREATE INDEX "IDX_fbf869748565ace6384d099eb7" ON camera_service.devices USING btree ("cameraKey");


--
-- Name: idx_cam_audit_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cam_audit_time ON public.audit_logs USING btree (created_at DESC);


--
-- Name: idx_camera_audit_logs_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_audit_logs_deleted ON public.audit_logs USING btree (deleted_at);


--
-- Name: idx_camera_devices_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_devices_deleted ON public.devices USING btree (deleted_at);


--
-- Name: idx_camera_firmwares_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_firmwares_deleted ON public.firmwares USING btree (deleted_at);


--
-- Name: idx_camera_health_checks_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_health_checks_deleted ON public.health_checks USING btree (deleted_at);


--
-- Name: idx_camera_model_capabilities_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_model_capabilities_deleted ON public.model_capabilities USING btree (deleted_at);


--
-- Name: idx_camera_models_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_models_deleted ON public.models USING btree (deleted_at);


--
-- Name: idx_camera_netif_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_netif_deleted ON public.network_interfaces USING btree (deleted_at);


--
-- Name: idx_camera_publish_targets_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_publish_targets_deleted ON public.publish_targets USING btree (deleted_at);


--
-- Name: idx_camera_stream_profiles_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_camera_stream_profiles_deleted ON public.stream_profiles USING btree (deleted_at);


--
-- Name: idx_device_status_history_changed_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_device_status_history_changed_at ON public.device_status_history USING btree (changed_at);


--
-- Name: idx_device_status_history_device; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_device_status_history_device ON public.device_status_history USING btree (device_id);


--
-- Name: idx_devices_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_devices_partner ON public.devices USING btree (partner_id);


--
-- Name: idx_devices_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_devices_status ON public.devices USING btree (status);


--
-- Name: idx_fw_device; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fw_device ON public.firmwares USING btree (device_id);


--
-- Name: idx_health_device_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_health_device_time ON public.health_checks USING btree (device_id, checked_at DESC);


--
-- Name: idx_model_caps_gin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_model_caps_gin ON public.model_capabilities USING gin (capabilities jsonb_path_ops);


--
-- Name: idx_models_vendor_model; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_models_vendor_model ON public.models USING btree (vendor, model_code);


--
-- Name: idx_netif_device; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_netif_device ON public.network_interfaces USING btree (device_id);


--
-- Name: idx_publish_device; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_publish_device ON public.publish_targets USING btree (device_id);


--
-- Name: idx_publish_enabled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_publish_enabled ON public.publish_targets USING btree (enabled, priority);


--
-- Name: idx_stream_device; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_stream_device ON public.stream_profiles USING btree (device_id);


--
-- Name: audit_logs trg_camera_audit_logs_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_audit_logs_update BEFORE UPDATE ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: devices trg_camera_devices_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_devices_update BEFORE UPDATE ON public.devices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: firmwares trg_camera_firmwares_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_firmwares_update BEFORE UPDATE ON public.firmwares FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: health_checks trg_camera_health_checks_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_health_checks_update BEFORE UPDATE ON public.health_checks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: model_capabilities trg_camera_model_capabilities_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_model_capabilities_update BEFORE UPDATE ON public.model_capabilities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: models trg_camera_models_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_models_update BEFORE UPDATE ON public.models FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: network_interfaces trg_camera_netif_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_netif_update BEFORE UPDATE ON public.network_interfaces FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: publish_targets trg_camera_publish_targets_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_publish_targets_update BEFORE UPDATE ON public.publish_targets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: stream_profiles trg_camera_stream_profiles_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_camera_stream_profiles_update BEFORE UPDATE ON public.stream_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: publish_targets FK_02780962dd7d3eca1888a0d3db5; Type: FK CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.publish_targets
    ADD CONSTRAINT "FK_02780962dd7d3eca1888a0d3db5" FOREIGN KEY ("deviceId") REFERENCES camera_service.devices(id) ON DELETE CASCADE;


--
-- Name: devices FK_0a0c0a4e6117bf4aea2cdd2a289; Type: FK CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.devices
    ADD CONSTRAINT "FK_0a0c0a4e6117bf4aea2cdd2a289" FOREIGN KEY ("modelId") REFERENCES camera_service.models(id) ON DELETE RESTRICT;


--
-- Name: network_interfaces FK_52852f05cec08d6f0b171444e95; Type: FK CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.network_interfaces
    ADD CONSTRAINT "FK_52852f05cec08d6f0b171444e95" FOREIGN KEY ("deviceId") REFERENCES camera_service.devices(id) ON DELETE CASCADE;


--
-- Name: stream_profiles FK_580fc3962ebf6761884d4e606f3; Type: FK CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.stream_profiles
    ADD CONSTRAINT "FK_580fc3962ebf6761884d4e606f3" FOREIGN KEY ("deviceId") REFERENCES camera_service.devices(id) ON DELETE CASCADE;


--
-- Name: device_status_history FK_5bb29277e5b0a9f50d650788b62; Type: FK CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.device_status_history
    ADD CONSTRAINT "FK_5bb29277e5b0a9f50d650788b62" FOREIGN KEY ("deviceId") REFERENCES camera_service.devices(id) ON DELETE CASCADE;


--
-- Name: health_checks FK_baadcb1fc8c3d540aeae8732790; Type: FK CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.health_checks
    ADD CONSTRAINT "FK_baadcb1fc8c3d540aeae8732790" FOREIGN KEY ("deviceId") REFERENCES camera_service.devices(id) ON DELETE CASCADE;


--
-- Name: model_capabilities FK_ec3101ce01c6b46b2589706ebd0; Type: FK CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.model_capabilities
    ADD CONSTRAINT "FK_ec3101ce01c6b46b2589706ebd0" FOREIGN KEY ("modelId") REFERENCES camera_service.models(id) ON DELETE CASCADE;


--
-- Name: firmwares FK_f59c4c4a0eae2c4051eb1e6b81e; Type: FK CONSTRAINT; Schema: camera_service; Owner: -
--

ALTER TABLE ONLY camera_service.firmwares
    ADD CONSTRAINT "FK_f59c4c4a0eae2c4051eb1e6b81e" FOREIGN KEY ("modelId") REFERENCES camera_service.models(id) ON DELETE CASCADE;


--
-- Name: device_status_history device_status_history_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_status_history
    ADD CONSTRAINT device_status_history_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: devices devices_model_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_model_id_fkey FOREIGN KEY (model_id) REFERENCES public.models(id) ON DELETE RESTRICT;


--
-- Name: firmwares firmwares_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.firmwares
    ADD CONSTRAINT firmwares_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: health_checks health_checks_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_checks
    ADD CONSTRAINT health_checks_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: model_capabilities model_capabilities_model_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.model_capabilities
    ADD CONSTRAINT model_capabilities_model_id_fkey FOREIGN KEY (model_id) REFERENCES public.models(id) ON DELETE CASCADE;


--
-- Name: network_interfaces network_interfaces_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.network_interfaces
    ADD CONSTRAINT network_interfaces_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: publish_targets publish_targets_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publish_targets
    ADD CONSTRAINT publish_targets_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: stream_profiles stream_profiles_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stream_profiles
    ADD CONSTRAINT stream_profiles_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


-- =====================================================================
-- 시드 데이터 (Seed Data)
-- =====================================================================
-- 기본 카메라 모델, 스트림 프로필, 설정
-- =====================================================================

-- 기본 카메라 모델 생성
INSERT INTO models (
    name,
    manufacturer,
    model_number,
    description,
    mount,
    resolution,
    max_fps,
    has_audio,
    has_ptz,
    has_ir,
    has_wdr,
    has_ai_detection,
    max_channels
) VALUES 
-- 일반적인 IP 카메라 모델들
('AXIS M3046-V', 'AXIS', 'M3046-V', 'AXIS M3046-V 네트워크 카메라', 'ceiling', '1920x1080', 30, true, false, true, true, false, 1),
('Hikvision DS-2CD2143G0-I', 'Hikvision', 'DS-2CD2143G0-I', 'Hikvision 4MP 네트워크 카메라', 'wall', '2560x1440', 25, true, false, true, true, true, 1),
('Dahua IPC-HFW4431R-Z', 'Dahua', 'IPC-HFW4431R-Z', 'Dahua 4MP PTZ 네트워크 카메라', 'pole', '2560x1440', 25, true, true, true, true, true, 1),
('Sony SNC-VB770', 'Sony', 'SNC-VB770', 'Sony 4K 네트워크 카메라', 'ceiling', '3840x2160', 30, true, false, false, true, true, 1);

-- 기본 스트림 프로필 생성
INSERT INTO stream_profiles (
    name,
    description,
    resolution,
    bitrate,
    fps,
    codec,
    quality
) VALUES 
('HD Profile', 'HD 품질 스트림', '1920x1080', 2000, 30, 'H.264', 'high'),
('SD Profile', 'SD 품질 스트림', '1280x720', 1000, 30, 'H.264', 'medium'),
('4K Profile', '4K 품질 스트림', '3840x2160', 8000, 30, 'H.265', 'high'),
('Low Bandwidth', '저대역폭 스트림', '640x480', 500, 15, 'H.264', 'low');

-- 기본 퍼블리시 타깃 생성
INSERT INTO publish_targets (
    name,
    description,
    protocol,
    url_template,
    is_active
) VALUES 
('RTMP Primary', '주요 RTMP 스트림', 'rtmp', 'rtmp://stream.aisportstv.co.kr/live/{stream_key}', true),
('RTMP Secondary', '보조 RTMP 스트림', 'rtmp', 'rtmp://backup.aisportstv.co.kr/live/{stream_key}', true),
('HLS Primary', '주요 HLS 스트림', 'hls', 'https://stream.aisportstv.co.kr/hls/{stream_key}/playlist.m3u8', true),
('WebRTC', 'WebRTC 스트림', 'webrtc', 'wss://stream.aisportstv.co.kr/webrtc/{stream_key}', true);

-- =====================================================================
-- 시드 데이터 확인 쿼리 (주석 처리)
-- =====================================================================
-- 다음 쿼리들을 실행하여 시드 데이터가 올바르게 생성되었는지 확인할 수 있습니다:

-- 생성된 카메라 모델 확인
-- SELECT id, name, manufacturer, resolution, max_fps FROM models ORDER BY manufacturer, name;

-- 생성된 스트림 프로필 확인
-- SELECT id, name, resolution, bitrate, fps, quality FROM stream_profiles ORDER BY quality DESC;

-- 생성된 퍼블리시 타깃 확인
-- SELECT id, name, protocol, url_template, is_active FROM publish_targets ORDER BY name;

--
-- PostgreSQL database dump complete
--

\unrestrict raL6p0bhoTC33C8JPtZO2XkvFfD3XGahPAgrWQnahiL6YaRvuPet2L03ec7BB8V

