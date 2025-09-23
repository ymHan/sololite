-- =====================================================================
-- SoloLite Saga Service Database Schema
-- =====================================================================
-- 서비스: 분산 트랜잭션 관리 (Saga 패턴)
-- 역할: 분산 트랜잭션, 보상 로직, 상태 관리, 트랜잭션 로그
-- 생성일: 2024-09-23
-- 버전: 1.0.0
-- =====================================================================

--
-- PostgreSQL database dump
--

\restrict 82QNCMd7DXOyPC7O6Kn2PLfvjBtSQoOYHFzhlPMtUtQZcQYWmfZCPdexq9hXpQT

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
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: admin_users_role_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.admin_users_role_enum AS ENUM (
    'SUPER_ADMIN',
    'ADMIN',
    'MODERATOR',
    'VIEWER'
);


--
-- Name: alerts_level_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.alerts_level_enum AS ENUM (
    'info',
    'warning',
    'error',
    'critical'
);


--
-- Name: audit_logs_action_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.audit_logs_action_enum AS ENUM (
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
-- Name: devices_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.devices_status_enum AS ENUM (
    'provisioned',
    'active',
    'inactive',
    'maintenance',
    'error'
);


--
-- Name: health_checks_check_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.health_checks_check_type_enum AS ENUM (
    'reachability',
    'rtt',
    'temperature',
    'sd_card',
    'alarm',
    'stream_quality',
    'disk_space'
);


--
-- Name: job_metadata_job_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.job_metadata_job_type_enum AS ENUM (
    'recording',
    'processing',
    'cleanup',
    'upload',
    'notification'
);


--
-- Name: metrics_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.metrics_type_enum AS ENUM (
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
-- Name: models_mount_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.models_mount_enum AS ENUM (
    'dome',
    'bullet',
    'ptz',
    'other'
);


--
-- Name: network_interfaces_interface_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.network_interfaces_interface_type_enum AS ENUM (
    'ethernet',
    'wifi',
    'cellular'
);


--
-- Name: publish_targets_protocol_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.publish_targets_protocol_enum AS ENUM (
    'rtmp',
    'rtsp',
    'srt',
    'rist'
);


--
-- Name: recording_reservations_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.recording_reservations_status_enum AS ENUM (
    'waiting',
    'queued',
    'recording',
    'processing',
    'completed',
    'failed',
    'cancelled'
);


--
-- Name: reservation_logs_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.reservation_logs_status_enum AS ENUM (
    'waiting',
    'queued',
    'recording',
    'processing',
    'completed',
    'failed',
    'cancelled'
);


--
-- Name: saga_states_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.saga_states_status_enum AS ENUM (
    'pending',
    'running',
    'completed',
    'failed',
    'cancelled'
);


--
-- Name: server_health_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.server_health_status_enum AS ENUM (
    'online',
    'offline',
    'maintenance',
    'error'
);


--
-- Name: stream_health_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.stream_health_status_enum AS ENUM (
    'active',
    'inactive',
    'error',
    'buffering'
);


--
-- Name: stream_profiles_stream_role_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.stream_profiles_stream_role_enum AS ENUM (
    'main',
    'sub1',
    'sub2',
    'sub3'
);


--
-- Name: streams_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.streams_status_enum AS ENUM (
    'active',
    'inactive',
    'error',
    'buffering'
);


--
-- Name: wowza_servers_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.wowza_servers_status_enum AS ENUM (
    'online',
    'offline',
    'maintenance',
    'error'
);


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: admin_audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_audit_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    "userId" uuid NOT NULL,
    username character varying(100) NOT NULL,
    action character varying(100) NOT NULL,
    "resourceType" character varying(100) NOT NULL,
    "resourceId" uuid,
    "oldValues" text,
    "newValues" text,
    "ipAddress" character varying(45) NOT NULL,
    "userAgent" text,
    description character varying(500),
    "isSuccess" boolean DEFAULT false NOT NULL,
    "errorMessage" text,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: admin_users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_users (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    username character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    "firstName" character varying(100) NOT NULL,
    "lastName" character varying(100) NOT NULL,
    role public.admin_users_role_enum DEFAULT 'VIEWER'::public.admin_users_role_enum NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "lastLoginAt" timestamp with time zone,
    "lastLoginIp" character varying(45),
    permissions jsonb,
    "createdBy" uuid,
    "updatedBy" uuid,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alerts (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    server_id uuid,
    stream_id uuid,
    level public.alerts_level_enum NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    metric_type character varying(100),
    threshold_value numeric(10,4),
    actual_value numeric(10,4),
    is_resolved boolean DEFAULT false NOT NULL,
    resolved_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    entity_type character varying NOT NULL,
    entity_id character varying NOT NULL,
    action public.audit_logs_action_enum NOT NULL,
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
-- Name: channels; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.channels (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    partner_id uuid NOT NULL,
    channel_key character varying(100) NOT NULL,
    name character varying(255) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: device_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.device_status_history (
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
-- Name: devices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.devices (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    "partnerId" uuid NOT NULL,
    "modelId" uuid NOT NULL,
    "cameraKey" text NOT NULL,
    name text,
    status public.devices_status_enum DEFAULT 'provisioned'::public.devices_status_enum NOT NULL,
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
-- Name: firmwares; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.firmwares (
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
-- Name: health_checks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.health_checks (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    check_type public.health_checks_check_type_enum NOT NULL,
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
-- Name: job_metadata; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_metadata (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    job_id character varying(100) NOT NULL,
    reservation_id uuid NOT NULL,
    queue_name character varying(100) NOT NULL,
    job_type public.job_metadata_job_type_enum DEFAULT 'recording'::public.job_metadata_job_type_enum NOT NULL,
    priority integer DEFAULT 0 NOT NULL,
    delay_ms integer DEFAULT 0 NOT NULL,
    job_data jsonb DEFAULT '{}'::jsonb NOT NULL,
    progress integer DEFAULT 0 NOT NULL,
    result_data jsonb,
    error_data jsonb,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: metrics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.metrics (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    server_id uuid,
    stream_id uuid,
    type public.metrics_type_enum NOT NULL,
    value numeric(10,4) NOT NULL,
    unit character varying(50),
    "timestamp" timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: model_capabilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.model_capabilities (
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
-- Name: models; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.models (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    vendor text NOT NULL,
    family text,
    "modelCode" text NOT NULL,
    mount public.models_mount_enum DEFAULT 'other'::public.models_mount_enum NOT NULL,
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
-- Name: monitoring_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.monitoring_configs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    server_id uuid NOT NULL,
    check_interval integer DEFAULT 60 NOT NULL,
    cpu_threshold numeric(5,2) DEFAULT '80'::numeric NOT NULL,
    memory_threshold numeric(5,2) DEFAULT '80'::numeric NOT NULL,
    disk_threshold numeric(5,2) DEFAULT '90'::numeric NOT NULL,
    bandwidth_threshold numeric(10,2) DEFAULT '1000'::numeric NOT NULL,
    latency_threshold numeric(8,3) DEFAULT '1000'::numeric NOT NULL,
    enable_alerts boolean DEFAULT true NOT NULL,
    alert_email character varying(255),
    alert_webhook character varying(500),
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: network_interfaces; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.network_interfaces (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    interface_name character varying NOT NULL,
    interface_type public.network_interfaces_interface_type_enum NOT NULL,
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
-- Name: partner_audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_audit_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    partner_id uuid NOT NULL,
    action character varying(100) NOT NULL,
    actor_id uuid,
    old_values jsonb,
    new_values jsonb,
    ip_address inet,
    user_agent text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: partner_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_permissions (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    partner_id uuid NOT NULL,
    permission_key character varying(100) NOT NULL,
    is_granted boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: partner_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_settings (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    partner_id uuid NOT NULL,
    setting_key character varying(100) NOT NULL,
    setting_value jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: partner_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_usage (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    partner_id uuid NOT NULL,
    month date NOT NULL,
    video_count integer DEFAULT 0 NOT NULL,
    storage_gb numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    api_calls_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: partners; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partners (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    name character varying(255) NOT NULL,
    api_key character(64) NOT NULL,
    api_key_expires_at timestamp with time zone,
    is_active boolean DEFAULT true NOT NULL,
    created_by uuid,
    updated_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: publish_targets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.publish_targets (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    target_name character varying NOT NULL,
    protocol public.publish_targets_protocol_enum NOT NULL,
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
-- Name: queue_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.queue_settings (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    queue_name character varying(100) NOT NULL,
    max_concurrency integer DEFAULT 1 NOT NULL,
    retry_attempts integer DEFAULT 3 NOT NULL,
    retry_delay_ms integer DEFAULT 2000 NOT NULL,
    remove_on_complete integer DEFAULT 100 NOT NULL,
    remove_on_fail integer DEFAULT 50 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: queue_statistics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.queue_statistics (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    queue_name character varying(100) NOT NULL,
    date date DEFAULT ('now'::text)::date NOT NULL,
    total_jobs integer DEFAULT 0 NOT NULL,
    completed_jobs integer DEFAULT 0 NOT NULL,
    failed_jobs integer DEFAULT 0 NOT NULL,
    cancelled_jobs integer DEFAULT 0 NOT NULL,
    avg_processing_time_ms integer DEFAULT 0 NOT NULL,
    max_processing_time_ms integer DEFAULT 0 NOT NULL,
    min_processing_time_ms integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: recording_reservations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recording_reservations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    partner_id uuid NOT NULL,
    channel_key character varying(100) NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    job_id character varying(100),
    status public.recording_reservations_status_enum DEFAULT 'waiting'::public.recording_reservations_status_enum NOT NULL,
    overlay_required boolean DEFAULT false NOT NULL,
    cancel_reason text,
    created_by uuid,
    created_by_type character varying(20),
    updated_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: reservation_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reservation_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    reservation_id uuid NOT NULL,
    status public.reservation_logs_status_enum NOT NULL,
    message text,
    error_code character varying(50),
    metadata jsonb,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: saga_states; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.saga_states (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    data jsonb,
    error text,
    metadata jsonb,
    "sagaId" character varying(255) NOT NULL,
    "currentStep" integer DEFAULT 0 NOT NULL,
    "executedSteps" text[] DEFAULT '{}'::text[] NOT NULL,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone,
    status public.saga_states_status_enum DEFAULT 'pending'::public.saga_states_status_enum NOT NULL
);


--
-- Name: server_health; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.server_health (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    server_id uuid NOT NULL,
    status public.server_health_status_enum NOT NULL,
    cpu_usage numeric(5,2) DEFAULT '0'::numeric NOT NULL,
    memory_usage numeric(5,2) DEFAULT '0'::numeric NOT NULL,
    disk_usage numeric(5,2) DEFAULT '0'::numeric NOT NULL,
    network_in integer DEFAULT 0 NOT NULL,
    network_out integer DEFAULT 0 NOT NULL,
    active_connections integer DEFAULT 0 NOT NULL,
    response_time numeric(8,3) DEFAULT '0'::numeric NOT NULL,
    last_check timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: stream_health; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stream_health (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    stream_id uuid NOT NULL,
    status public.stream_health_status_enum NOT NULL,
    bitrate numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    framerate numeric(8,2) DEFAULT '0'::numeric NOT NULL,
    dropped_frames integer DEFAULT 0 NOT NULL,
    latency numeric(8,3) DEFAULT '0'::numeric NOT NULL,
    connections integer DEFAULT 0 NOT NULL,
    bandwidth numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    last_check timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: stream_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stream_profiles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    device_id character varying NOT NULL,
    profile_name character varying NOT NULL,
    stream_role public.stream_profiles_stream_role_enum NOT NULL,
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
-- Name: streams; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.streams (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    server_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    application_name character varying(255) NOT NULL,
    stream_name character varying(255) NOT NULL,
    status public.streams_status_enum DEFAULT 'inactive'::public.streams_status_enum NOT NULL,
    source_url character varying(500),
    destination_url character varying(500),
    bitrate integer,
    framerate integer,
    resolution character varying(50),
    codec character varying(50),
    connections integer DEFAULT 0 NOT NULL,
    bandwidth numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    is_recording boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: system_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.system_configs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    "configKey" character varying(100) NOT NULL,
    category character varying(50) NOT NULL,
    "configValue" text NOT NULL,
    description text,
    "valueType" character varying(50) DEFAULT 'string'::character varying NOT NULL,
    "isEncrypted" boolean DEFAULT false NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    "updatedBy" uuid,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: wowza_servers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wowza_servers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    name character varying(255) NOT NULL,
    host character varying(255) NOT NULL,
    port integer NOT NULL,
    username character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    status public.wowza_servers_status_enum DEFAULT 'offline'::public.wowza_servers_status_enum NOT NULL,
    version character varying(100),
    description text,
    location character varying(255),
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: partner_permissions PK_02bc156e2ce67fa430753caba58; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_permissions
    ADD CONSTRAINT "PK_02bc156e2ce67fa430753caba58" PRIMARY KEY (id);


--
-- Name: admin_users PK_06744d221bb6145dc61e5dc441d; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_users
    ADD CONSTRAINT "PK_06744d221bb6145dc61e5dc441d" PRIMARY KEY (id);


--
-- Name: audit_logs PK_1bb179d048bbc581caa3b013439; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY (id);


--
-- Name: publish_targets PK_1dddc77f7e07fcfc4976b4c6f3f; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publish_targets
    ADD CONSTRAINT "PK_1dddc77f7e07fcfc4976b4c6f3f" PRIMARY KEY (id);


--
-- Name: partner_settings PK_25ec258b870291f743c1ff00248; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_settings
    ADD CONSTRAINT "PK_25ec258b870291f743c1ff00248" PRIMARY KEY (id);


--
-- Name: system_configs PK_29ac548e654c799fd885e1b9b71; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.system_configs
    ADD CONSTRAINT "PK_29ac548e654c799fd885e1b9b71" PRIMARY KEY (id);


--
-- Name: recording_reservations PK_324160b596857950958e6f483af; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_reservations
    ADD CONSTRAINT "PK_324160b596857950958e6f483af" PRIMARY KEY (id);


--
-- Name: streams PK_40440b6f569ebc02bc71c25c499; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.streams
    ADD CONSTRAINT "PK_40440b6f569ebc02bc71c25c499" PRIMARY KEY (id);


--
-- Name: metrics PK_5283cad666a83376e28a715bf0e; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics
    ADD CONSTRAINT "PK_5283cad666a83376e28a715bf0e" PRIMARY KEY (id);


--
-- Name: queue_settings PK_5a76adf1c7617fc5514f65826f4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.queue_settings
    ADD CONSTRAINT "PK_5a76adf1c7617fc5514f65826f4" PRIMARY KEY (id);


--
-- Name: alerts PK_60f895662df096bfcdfab7f4b96; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT "PK_60f895662df096bfcdfab7f4b96" PRIMARY KEY (id);


--
-- Name: stream_profiles PK_697311719c41040d39375742b15; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stream_profiles
    ADD CONSTRAINT "PK_697311719c41040d39375742b15" PRIMARY KEY (id);


--
-- Name: network_interfaces PK_6fe8238659b6714aaf0e01ec7de; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.network_interfaces
    ADD CONSTRAINT "PK_6fe8238659b6714aaf0e01ec7de" PRIMARY KEY (id);


--
-- Name: reservation_logs PK_74871dcf9ed2c7df8d0519d6645; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_logs
    ADD CONSTRAINT "PK_74871dcf9ed2c7df8d0519d6645" PRIMARY KEY (id);


--
-- Name: partners PK_998645b20820e4ab99aeae03b41; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partners
    ADD CONSTRAINT "PK_998645b20820e4ab99aeae03b41" PRIMARY KEY (id);


--
-- Name: stream_health PK_a8b9f4a9ac3ecc0a7c4c3e85216; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stream_health
    ADD CONSTRAINT "PK_a8b9f4a9ac3ecc0a7c4c3e85216" PRIMARY KEY (id);


--
-- Name: devices PK_b1514758245c12daf43486dd1f0; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT "PK_b1514758245c12daf43486dd1f0" PRIMARY KEY (id);


--
-- Name: server_health PK_b24628204d0b51b00eb262e1d1d; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_health
    ADD CONSTRAINT "PK_b24628204d0b51b00eb262e1d1d" PRIMARY KEY (id);


--
-- Name: partner_usage PK_b7edf19a3e20274be6bf32f156c; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_usage
    ADD CONSTRAINT "PK_b7edf19a3e20274be6bf32f156c" PRIMARY KEY (id);


--
-- Name: channels PK_bc603823f3f741359c2339389f9; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.channels
    ADD CONSTRAINT "PK_bc603823f3f741359c2339389f9" PRIMARY KEY (id);


--
-- Name: wowza_servers PK_c0781e8e9e51ea46364680ea3d4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wowza_servers
    ADD CONSTRAINT "PK_c0781e8e9e51ea46364680ea3d4" PRIMARY KEY (id);


--
-- Name: firmwares PK_c18df882af1ac7cc3b29993c6a4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.firmwares
    ADD CONSTRAINT "PK_c18df882af1ac7cc3b29993c6a4" PRIMARY KEY (id);


--
-- Name: queue_statistics PK_c4e33069cddec1ee737a8c41b27; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.queue_statistics
    ADD CONSTRAINT "PK_c4e33069cddec1ee737a8c41b27" PRIMARY KEY (id);


--
-- Name: health_checks PK_d44fff043c925e9cb7790950160; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_checks
    ADD CONSTRAINT "PK_d44fff043c925e9cb7790950160" PRIMARY KEY (id);


--
-- Name: monitoring_configs PK_d62197cda25985d3563a05259b8; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.monitoring_configs
    ADD CONSTRAINT "PK_d62197cda25985d3563a05259b8" PRIMARY KEY (id);


--
-- Name: partner_audit_logs PK_de634179ccc77b5753e89236530; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_audit_logs
    ADD CONSTRAINT "PK_de634179ccc77b5753e89236530" PRIMARY KEY (id);


--
-- Name: admin_audit_logs PK_de7a8fc2fbb525484c71a86bb96; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_audit_logs
    ADD CONSTRAINT "PK_de7a8fc2fbb525484c71a86bb96" PRIMARY KEY (id);


--
-- Name: job_metadata PK_e4909c5a361015cc634b9dd3db4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_metadata
    ADD CONSTRAINT "PK_e4909c5a361015cc634b9dd3db4" PRIMARY KEY (id);


--
-- Name: models PK_ef9ed7160ea69013636466bf2d5; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.models
    ADD CONSTRAINT "PK_ef9ed7160ea69013636466bf2d5" PRIMARY KEY (id);


--
-- Name: device_status_history PK_f4c1c12f22bc0847e159df048be; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_status_history
    ADD CONSTRAINT "PK_f4c1c12f22bc0847e159df048be" PRIMARY KEY (id);


--
-- Name: model_capabilities PK_ff7e4dddf65865845e11fc632da; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.model_capabilities
    ADD CONSTRAINT "PK_ff7e4dddf65865845e11fc632da" PRIMARY KEY (id);


--
-- Name: partner_usage UQ_0ff995465f214c9c4564a3ebd6e; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_usage
    ADD CONSTRAINT "UQ_0ff995465f214c9c4564a3ebd6e" UNIQUE (partner_id, month);


--
-- Name: admin_users UQ_2873882c38e8c07d98cb64f962d; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_users
    ADD CONSTRAINT "UQ_2873882c38e8c07d98cb64f962d" UNIQUE (username);


--
-- Name: partners UQ_3eafe348c5434a06b3d7be6bc4d; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partners
    ADD CONSTRAINT "UQ_3eafe348c5434a06b3d7be6bc4d" UNIQUE (api_key);


--
-- Name: system_configs UQ_629779e823a9cc065bf964a2415; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.system_configs
    ADD CONSTRAINT "UQ_629779e823a9cc065bf964a2415" UNIQUE ("configKey");


--
-- Name: partner_permissions UQ_9e2921918e4657121d588ef0738; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_permissions
    ADD CONSTRAINT "UQ_9e2921918e4657121d588ef0738" UNIQUE (partner_id, permission_key);


--
-- Name: partner_settings UQ_bb3ab9faf806cfc9efed31c021f; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_settings
    ADD CONSTRAINT "UQ_bb3ab9faf806cfc9efed31c021f" UNIQUE (partner_id, setting_key);


--
-- Name: admin_users UQ_dcd0c8a4b10af9c986e510b9ecc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_users
    ADD CONSTRAINT "UQ_dcd0c8a4b10af9c986e510b9ecc" UNIQUE (email);


--
-- Name: saga_states UQ_e084e65f2ebc8f7f0cf3544dc9a; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saga_states
    ADD CONSTRAINT "UQ_e084e65f2ebc8f7f0cf3544dc9a" UNIQUE ("sagaId");


--
-- Name: queue_settings UQ_f6cee40a6f70802e6a05d83c8cc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.queue_settings
    ADD CONSTRAINT "UQ_f6cee40a6f70802e6a05d83c8cc" UNIQUE (queue_name);


--
-- Name: job_metadata UQ_f8d87287134645aa1035b7ab021; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_metadata
    ADD CONSTRAINT "UQ_f8d87287134645aa1035b7ab021" UNIQUE (job_id);


--
-- Name: devices UQ_fbf869748565ace6384d099eb7c; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT "UQ_fbf869748565ace6384d099eb7c" UNIQUE ("cameraKey");


--
-- Name: channels UQ_fc17c26457c3c35b56ef41b89d4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.channels
    ADD CONSTRAINT "UQ_fc17c26457c3c35b56ef41b89d4" UNIQUE (channel_key);


--
-- Name: saga_states saga_states_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saga_states
    ADD CONSTRAINT saga_states_pkey PRIMARY KEY (id);


--
-- Name: IDX_0081af4f9687bd03cbd628ed49; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0081af4f9687bd03cbd628ed49" ON public.streams USING btree (status);


--
-- Name: IDX_0686b547c6026f3827ec6d3965; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0686b547c6026f3827ec6d3965" ON public.partner_usage USING btree (partner_id);


--
-- Name: IDX_0ff995465f214c9c4564a3ebd6; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0ff995465f214c9c4564a3ebd6" ON public.partner_usage USING btree (partner_id, month);


--
-- Name: IDX_109548e53193fa3b7043617eb8; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_109548e53193fa3b7043617eb8" ON public.models USING btree (vendor);


--
-- Name: IDX_17d360bde9ed244fb473025fa1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_17d360bde9ed244fb473025fa1" ON public.device_status_history USING btree (status);


--
-- Name: IDX_1c1f773901119f0163eab016fb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_1c1f773901119f0163eab016fb" ON public.saga_states USING btree ("createdAt");


--
-- Name: IDX_1cee4f03e648167ee28294647c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_1cee4f03e648167ee28294647c" ON public.stream_health USING btree (last_check);


--
-- Name: IDX_21c7cd3a26e61718ff3a8ac823; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_21c7cd3a26e61718ff3a8ac823" ON public.network_interfaces USING btree (device_id);


--
-- Name: IDX_2873882c38e8c07d98cb64f962; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_2873882c38e8c07d98cb64f962" ON public.admin_users USING btree (username);


--
-- Name: IDX_29439f7b31c04e304b8c0bd604; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_29439f7b31c04e304b8c0bd604" ON public.partner_permissions USING btree (deleted_at);


--
-- Name: IDX_2a978e936b5f229d258051af0c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_2a978e936b5f229d258051af0c" ON public.partner_settings USING btree (setting_key);


--
-- Name: IDX_2cd10fda8276bb995288acfbfb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_2cd10fda8276bb995288acfbfb" ON public.audit_logs USING btree (created_at);


--
-- Name: IDX_37e0b0893f778a55cff2ffc0bc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_37e0b0893f778a55cff2ffc0bc" ON public.channels USING btree (channel_key) WHERE (deleted_at IS NULL);


--
-- Name: IDX_391d67d4325b6d2ad10b922550; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_391d67d4325b6d2ad10b922550" ON public.server_health USING btree (last_check);


--
-- Name: IDX_3e50997c039c3f590e4daa2a2f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_3e50997c039c3f590e4daa2a2f" ON public.partner_permissions USING btree (permission_key);


--
-- Name: IDX_3eafe348c5434a06b3d7be6bc4; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_3eafe348c5434a06b3d7be6bc4" ON public.partners USING btree (api_key);


--
-- Name: IDX_40d08d5c6c40d985d3a852d06e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_40d08d5c6c40d985d3a852d06e" ON public.alerts USING btree (server_id);


--
-- Name: IDX_43e166de56d428d545402567fd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_43e166de56d428d545402567fd" ON public.partner_settings USING btree (partner_id);


--
-- Name: IDX_477b366b19609b695cee1dc1f8; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_477b366b19609b695cee1dc1f8" ON public.partners USING btree (is_active);


--
-- Name: IDX_51f63a5b02e9c59bf8641564c5; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_51f63a5b02e9c59bf8641564c5" ON public.admin_audit_logs USING btree ("createdAt");


--
-- Name: IDX_5704cd95a97444239e214b66ba; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5704cd95a97444239e214b66ba" ON public.model_capabilities USING btree (model_id);


--
-- Name: IDX_5ad88d0fa69fb016405bc8ddd8; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5ad88d0fa69fb016405bc8ddd8" ON public.alerts USING btree (level);


--
-- Name: IDX_5e50c7c27a9d65723fc3f7182d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5e50c7c27a9d65723fc3f7182d" ON public.admin_users USING btree ("isActive");


--
-- Name: IDX_5f549763afb2e95d1f8e1d6507; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5f549763afb2e95d1f8e1d6507" ON public.alerts USING btree (is_resolved);


--
-- Name: IDX_6003a3842bdda5d6c2f2e55f43; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_6003a3842bdda5d6c2f2e55f43" ON public.stream_health USING btree (created_at);


--
-- Name: IDX_60b4f4e6b1e6a3031a86882ef0; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_60b4f4e6b1e6a3031a86882ef0" ON public.wowza_servers USING btree (is_active);


--
-- Name: IDX_629779e823a9cc065bf964a241; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_629779e823a9cc065bf964a241" ON public.system_configs USING btree ("configKey");


--
-- Name: IDX_6a238e81353e6ad41c555b63db; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_6a238e81353e6ad41c555b63db" ON public.devices USING btree ("partnerId");


--
-- Name: IDX_710afd557709cbbd90626ca63a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_710afd557709cbbd90626ca63a" ON public.system_configs USING btree (category);


--
-- Name: IDX_7192dfc4fc0ac0e0eba8d266bb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7192dfc4fc0ac0e0eba8d266bb" ON public.monitoring_configs USING btree (server_id);


--
-- Name: IDX_7936de1f196aceded6840c9360; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7936de1f196aceded6840c9360" ON public.admin_audit_logs USING btree ("userId", action);


--
-- Name: IDX_80ad5ce9b981bf2c878aee695a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_80ad5ce9b981bf2c878aee695a" ON public.monitoring_configs USING btree (created_at);


--
-- Name: IDX_8462149656680b5d6fe9e2b85f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8462149656680b5d6fe9e2b85f" ON public.partner_audit_logs USING btree (actor_id);


--
-- Name: IDX_8469d6245dd2103f95dc6af736; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8469d6245dd2103f95dc6af736" ON public.alerts USING btree (stream_id);


--
-- Name: IDX_852970a32f8c192c01067227d1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_852970a32f8c192c01067227d1" ON public.models USING btree ("modelCode");


--
-- Name: IDX_85c204d8e47769ac183b32bf9c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_85c204d8e47769ac183b32bf9c" ON public.audit_logs USING btree (entity_id);


--
-- Name: IDX_87becb310933bce763689437a7; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_87becb310933bce763689437a7" ON public.publish_targets USING btree (device_id);


--
-- Name: IDX_8a216caab788fa5bd01ecc1403; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8a216caab788fa5bd01ecc1403" ON public.admin_audit_logs USING btree ("ipAddress");


--
-- Name: IDX_8be478f8216a77102a26be3fc1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8be478f8216a77102a26be3fc1" ON public.admin_users USING btree (role);


--
-- Name: IDX_90d1ccd6669cfa699e7c57cb1c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_90d1ccd6669cfa699e7c57cb1c" ON public.partner_audit_logs USING btree (action);


--
-- Name: IDX_9474a84b55d78b9ce060d0904d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9474a84b55d78b9ce060d0904d" ON public.admin_audit_logs USING btree ("resourceType", "resourceId");


--
-- Name: IDX_9812cc30f15e553c4a4cccbdff; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9812cc30f15e553c4a4cccbdff" ON public.wowza_servers USING btree (status);


--
-- Name: IDX_9a56f667c22a7afc04b8a45f83; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9a56f667c22a7afc04b8a45f83" ON public.alerts USING btree (created_at);


--
-- Name: IDX_a3ec514fed808ecac315a3e868; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a3ec514fed808ecac315a3e868" ON public.server_health USING btree (server_id);


--
-- Name: IDX_a8795b8fa77f435e792e7bba83; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a8795b8fa77f435e792e7bba83" ON public.metrics USING btree (type);


--
-- Name: IDX_a959d2c5463ce36944f2c3dac4; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a959d2c5463ce36944f2c3dac4" ON public.wowza_servers USING btree (created_at);


--
-- Name: IDX_acfee515d08def526baa0752af; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_acfee515d08def526baa0752af" ON public.device_status_history USING btree (device_id);


--
-- Name: IDX_aef9f2234ddd53b69b736ff553; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_aef9f2234ddd53b69b736ff553" ON public.partner_audit_logs USING btree (partner_id);


--
-- Name: IDX_b3ccddbda68157705c8c7f9921; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_b3ccddbda68157705c8c7f9921" ON public.channels USING btree (partner_id) WHERE (deleted_at IS NULL);


--
-- Name: IDX_b982ee6c776207c7dd18347ffe; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_b982ee6c776207c7dd18347ffe" ON public.queue_statistics USING btree (queue_name, date);


--
-- Name: IDX_bd2726fd31b35443f2245b93ba; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_bd2726fd31b35443f2245b93ba" ON public.audit_logs USING btree (user_id);


--
-- Name: IDX_bfa1bc0d67abe58ef38c2b3e88; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_bfa1bc0d67abe58ef38c2b3e88" ON public.partner_settings USING btree (deleted_at);


--
-- Name: IDX_c2e37e4ccea7a7044d2b8e0872; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c2e37e4ccea7a7044d2b8e0872" ON public.stream_health USING btree (stream_id);


--
-- Name: IDX_c37da3607f7214c3dda1803d09; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c37da3607f7214c3dda1803d09" ON public.devices USING btree (status);


--
-- Name: IDX_c707d2bbf2290a58023d4f9b16; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c707d2bbf2290a58023d4f9b16" ON public.saga_states USING btree (status);


--
-- Name: IDX_c93dd22ac4aca88737ba73ca8d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c93dd22ac4aca88737ba73ca8d" ON public.health_checks USING btree (device_id);


--
-- Name: IDX_cacb11c0178ccac54d839d37b7; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_cacb11c0178ccac54d839d37b7" ON public.server_health USING btree (status);


--
-- Name: IDX_cde32d67649f418c76e6a287b1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_cde32d67649f418c76e6a287b1" ON public.streams USING btree (created_at);


--
-- Name: IDX_cee5459245f652b75eb2759b4c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_cee5459245f652b75eb2759b4c" ON public.audit_logs USING btree (action);


--
-- Name: IDX_cfff33b48bf9512b35dbe2d371; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_cfff33b48bf9512b35dbe2d371" ON public.partner_usage USING btree (month);


--
-- Name: IDX_d50da26d8b46fabbcddf306236; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_d50da26d8b46fabbcddf306236" ON public.metrics USING btree (stream_id);


--
-- Name: IDX_da803e51053e8c7d58ff91dbcc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_da803e51053e8c7d58ff91dbcc" ON public.partner_permissions USING btree (partner_id);


--
-- Name: IDX_db615263e974dd022b60004d6b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_db615263e974dd022b60004d6b" ON public.partner_permissions USING btree (is_granted);


--
-- Name: IDX_dc6f197424b326d462eb953eca; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_dc6f197424b326d462eb953eca" ON public.metrics USING btree ("timestamp");


--
-- Name: IDX_dcd0c8a4b10af9c986e510b9ec; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_dcd0c8a4b10af9c986e510b9ec" ON public.admin_users USING btree (email);


--
-- Name: IDX_de8a333249bda0939a8f3382f1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_de8a333249bda0939a8f3382f1" ON public.stream_profiles USING btree (device_id);


--
-- Name: IDX_e084e65f2ebc8f7f0cf3544dc9; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_e084e65f2ebc8f7f0cf3544dc9" ON public.saga_states USING btree ("sagaId");


--
-- Name: IDX_e290370c49bcf6b7824788c093; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_e290370c49bcf6b7824788c093" ON public.metrics USING btree (server_id);


--
-- Name: IDX_e4b8a047f8b137fcec9e6bbacf; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_e4b8a047f8b137fcec9e6bbacf" ON public.firmwares USING btree (model_id);


--
-- Name: IDX_ea9ba3dfb39050f831ee3be40d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ea9ba3dfb39050f831ee3be40d" ON public.audit_logs USING btree (entity_type);


--
-- Name: IDX_ec69676dff88319d7bba17fbd3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ec69676dff88319d7bba17fbd3" ON public.partner_audit_logs USING btree (created_at);


--
-- Name: IDX_ee10d88d9d35616688405da274; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ee10d88d9d35616688405da274" ON public.server_health USING btree (created_at);


--
-- Name: IDX_f2030e79494ffc2209a9d74881; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_f2030e79494ffc2209a9d74881" ON public.metrics USING btree (created_at);


--
-- Name: IDX_f3135b8f2241a078614413e3c8; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_f3135b8f2241a078614413e3c8" ON public.device_status_history USING btree (changed_at);


--
-- Name: IDX_f5fc9081c471b87246e0ff93a7; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_f5fc9081c471b87246e0ff93a7" ON public.stream_health USING btree (status);


--
-- Name: IDX_f9817c13d7f7e67610c181097c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_f9817c13d7f7e67610c181097c" ON public.streams USING btree (server_id);


--
-- Name: IDX_fbf869748565ace6384d099eb7; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_fbf869748565ace6384d099eb7" ON public.devices USING btree ("cameraKey");


--
-- Name: saga_states update_saga_states_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_saga_states_updated_at BEFORE UPDATE ON public.saga_states FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: publish_targets FK_02780962dd7d3eca1888a0d3db5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publish_targets
    ADD CONSTRAINT "FK_02780962dd7d3eca1888a0d3db5" FOREIGN KEY ("deviceId") REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: partner_usage FK_0686b547c6026f3827ec6d39655; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_usage
    ADD CONSTRAINT "FK_0686b547c6026f3827ec6d39655" FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


--
-- Name: devices FK_0a0c0a4e6117bf4aea2cdd2a289; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT "FK_0a0c0a4e6117bf4aea2cdd2a289" FOREIGN KEY ("modelId") REFERENCES public.models(id) ON DELETE RESTRICT;


--
-- Name: job_metadata FK_17fb806315ded42e634f3f849f8; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_metadata
    ADD CONSTRAINT "FK_17fb806315ded42e634f3f849f8" FOREIGN KEY (reservation_id) REFERENCES public.recording_reservations(id);


--
-- Name: alerts FK_40d08d5c6c40d985d3a852d06e4; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT "FK_40d08d5c6c40d985d3a852d06e4" FOREIGN KEY (server_id) REFERENCES public.wowza_servers(id);


--
-- Name: reservation_logs FK_4194cbece7719eaae50784de32e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_logs
    ADD CONSTRAINT "FK_4194cbece7719eaae50784de32e" FOREIGN KEY (reservation_id) REFERENCES public.recording_reservations(id);


--
-- Name: partner_settings FK_43e166de56d428d545402567fd7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_settings
    ADD CONSTRAINT "FK_43e166de56d428d545402567fd7" FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


--
-- Name: network_interfaces FK_52852f05cec08d6f0b171444e95; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.network_interfaces
    ADD CONSTRAINT "FK_52852f05cec08d6f0b171444e95" FOREIGN KEY ("deviceId") REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: stream_profiles FK_580fc3962ebf6761884d4e606f3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stream_profiles
    ADD CONSTRAINT "FK_580fc3962ebf6761884d4e606f3" FOREIGN KEY ("deviceId") REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: device_status_history FK_5bb29277e5b0a9f50d650788b62; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_status_history
    ADD CONSTRAINT "FK_5bb29277e5b0a9f50d650788b62" FOREIGN KEY ("deviceId") REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: monitoring_configs FK_7192dfc4fc0ac0e0eba8d266bb3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.monitoring_configs
    ADD CONSTRAINT "FK_7192dfc4fc0ac0e0eba8d266bb3" FOREIGN KEY (server_id) REFERENCES public.wowza_servers(id);


--
-- Name: alerts FK_8469d6245dd2103f95dc6af7360; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT "FK_8469d6245dd2103f95dc6af7360" FOREIGN KEY (stream_id) REFERENCES public.streams(id);


--
-- Name: server_health FK_a3ec514fed808ecac315a3e8683; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_health
    ADD CONSTRAINT "FK_a3ec514fed808ecac315a3e8683" FOREIGN KEY (server_id) REFERENCES public.wowza_servers(id);


--
-- Name: partner_audit_logs FK_aef9f2234ddd53b69b736ff5535; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_audit_logs
    ADD CONSTRAINT "FK_aef9f2234ddd53b69b736ff5535" FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


--
-- Name: health_checks FK_baadcb1fc8c3d540aeae8732790; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_checks
    ADD CONSTRAINT "FK_baadcb1fc8c3d540aeae8732790" FOREIGN KEY ("deviceId") REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: stream_health FK_c2e37e4ccea7a7044d2b8e08723; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stream_health
    ADD CONSTRAINT "FK_c2e37e4ccea7a7044d2b8e08723" FOREIGN KEY (stream_id) REFERENCES public.streams(id);


--
-- Name: metrics FK_d50da26d8b46fabbcddf3062367; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics
    ADD CONSTRAINT "FK_d50da26d8b46fabbcddf3062367" FOREIGN KEY (stream_id) REFERENCES public.streams(id);


--
-- Name: partner_permissions FK_da803e51053e8c7d58ff91dbcc6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_permissions
    ADD CONSTRAINT "FK_da803e51053e8c7d58ff91dbcc6" FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


--
-- Name: metrics FK_e290370c49bcf6b7824788c0933; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics
    ADD CONSTRAINT "FK_e290370c49bcf6b7824788c0933" FOREIGN KEY (server_id) REFERENCES public.wowza_servers(id);


--
-- Name: recording_reservations FK_e7abde43184ce081cc510851245; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_reservations
    ADD CONSTRAINT "FK_e7abde43184ce081cc510851245" FOREIGN KEY (channel_key) REFERENCES public.channels(channel_key);


--
-- Name: model_capabilities FK_ec3101ce01c6b46b2589706ebd0; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.model_capabilities
    ADD CONSTRAINT "FK_ec3101ce01c6b46b2589706ebd0" FOREIGN KEY ("modelId") REFERENCES public.models(id) ON DELETE CASCADE;


--
-- Name: firmwares FK_f59c4c4a0eae2c4051eb1e6b81e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.firmwares
    ADD CONSTRAINT "FK_f59c4c4a0eae2c4051eb1e6b81e" FOREIGN KEY ("modelId") REFERENCES public.models(id) ON DELETE CASCADE;


--
-- Name: streams FK_f9817c13d7f7e67610c181097c5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.streams
    ADD CONSTRAINT "FK_f9817c13d7f7e67610c181097c5" FOREIGN KEY (server_id) REFERENCES public.wowza_servers(id);


--
-- PostgreSQL database dump complete
--

\unrestrict 82QNCMd7DXOyPC7O6Kn2PLfvjBtSQoOYHFzhlPMtUtQZcQYWmfZCPdexq9hXpQT

