--
-- PostgreSQL database dump
--

\restrict 09FkVryI8ArEQXsN5d0t25GkaeGp5RGR0wNdrnw4d5Fkdaxo3LhfW5Xxs2sWzL5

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
-- Name: saga; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA saga;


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
-- Name: api_keys_owner_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.api_keys_owner_type_enum AS ENUM (
    'user',
    'partner',
    'system',
    'service',
    'admin'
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
-- Name: saga_states; Type: TABLE; Schema: saga; Owner: -
--

CREATE TABLE saga.saga_states (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    saga_id text NOT NULL,
    status text NOT NULL,
    data jsonb,
    error text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    deleted_at timestamp without time zone,
    current_step integer DEFAULT 0,
    executed_steps text[] DEFAULT '{}'::text[],
    metadata jsonb
);


--
-- Name: saga_states saga_states_pkey; Type: CONSTRAINT; Schema: saga; Owner: -
--

ALTER TABLE ONLY saga.saga_states
    ADD CONSTRAINT saga_states_pkey PRIMARY KEY (id);


--
-- PostgreSQL database dump complete
--

\unrestrict 09FkVryI8ArEQXsN5d0t25GkaeGp5RGR0wNdrnw4d5Fkdaxo3LhfW5Xxs2sWzL5

