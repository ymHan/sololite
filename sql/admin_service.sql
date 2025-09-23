-- =====================================================================
-- SoloLite Admin Service Database Schema
-- =====================================================================
-- 서비스: 관리자 및 시스템 관리
-- 역할: 관리자 권한, 시스템 설정, 감사 로그, 관리자 API 키
-- 생성일: 2024-09-23
-- 버전: 1.0.0
-- =====================================================================

--
-- PostgreSQL database dump
--

\restrict g0bvhW8r4Zleh7O3EVMgyc2gN2PgJm4mbEvxGepSp0OPoVHYm6iLzeas5HZs3mk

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
-- Name: btree_gin; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gin WITH SCHEMA public;


--
-- Name: EXTENSION btree_gin; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION btree_gin IS 'support for indexing common datatypes in GIN';


--
-- Name: citext; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA public;


--
-- Name: EXTENSION citext; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION citext IS 'data type for case-insensitive character strings';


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
-- Name: admin_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.admin_status AS ENUM (
    'active',
    'locked',
    'suspended',
    'pending',
    'expired'
);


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
-- Name: audit_level; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.audit_level AS ENUM (
    'info',
    'warning',
    'error',
    'critical'
);


--
-- Name: login_result; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.login_result AS ENUM (
    'success',
    'invalid_credentials',
    'account_locked',
    'account_suspended',
    'mfa_required',
    'mfa_invalid',
    'rate_limited',
    'ip_blocked',
    'session_expired'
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
-- Name: archive_old_audit_logs(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.archive_old_audit_logs(retention_days integer DEFAULT 365) RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
  archived_count INTEGER;
BEGIN
  -- 오래된 파티션 삭제 (실제 운영에서는 아카이브 테이블로 이동)
  DELETE FROM audit_logs 
  WHERE created_at < NOW() - (retention_days || ' days')::INTERVAL;
  
  GET DIAGNOSTICS archived_count = ROW_COUNT;
  
  -- 로그 기록
  INSERT INTO audit_logs (action, resource_type, description, metadata)
  VALUES ('archive_audit_logs', 'system', 'Archived old audit logs', 
          jsonb_build_object('retention_days', retention_days, 'archived_count', archived_count));
  
  RETURN archived_count;
END;
$$;


--
-- Name: cleanup_expired_sessions(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cleanup_expired_sessions() RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
  cleaned_count INTEGER;
BEGIN
  UPDATE admin_sessions 
  SET deleted_at = NOW()
  WHERE expires_at < NOW() 
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  
  RETURN cleaned_count;
END;
$$;


--
-- Name: cleanup_old_login_attempts(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cleanup_old_login_attempts(retention_days integer DEFAULT 90) RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
  cleaned_count INTEGER;
BEGIN
  UPDATE admin_login_attempts 
  SET deleted_at = NOW()
  WHERE created_at < NOW() - (retention_days || ' days')::INTERVAL
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  
  RETURN cleaned_count;
END;
$$;


--
-- Name: create_audit_log_partition(date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_audit_log_partition(start_date date) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  partition_name TEXT;
  end_date DATE;
BEGIN
  partition_name := 'audit_logs_' || to_char(start_date, 'YYYY_MM');
  end_date := start_date + INTERVAL '1 month';
  
  EXECUTE format('CREATE TABLE IF NOT EXISTS %I PARTITION OF audit_logs
                  FOR VALUES FROM (%L) TO (%L)',
                  partition_name, start_date, end_date);
  
  -- 파티션별 인덱스 생성
  EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_actor ON %I(actor_admin_id)',
                  partition_name, partition_name);
  EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_action ON %I(action)',
                  partition_name, partition_name);
  EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_resource ON %I(resource_type, resource_id)',
                  partition_name, partition_name);
  EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_level ON %I(level)',
                  partition_name, partition_name);
END;
$$;


--
-- Name: handle_failed_login(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_failed_login() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW.success = FALSE THEN
    -- 관리자 계정의 실패 횟수 증가
    UPDATE admins 
    SET failed_login_attempts = failed_login_attempts + 1,
        locked_until = CASE 
          WHEN failed_login_attempts >= 4 THEN NOW() + INTERVAL '15 minutes'
          ELSE locked_until
        END
    WHERE id = NEW.admin_id;
  ELSE
    -- 성공 시 실패 횟수 초기화
    UPDATE admins 
    SET failed_login_attempts = 0,
        locked_until = NULL,
        last_login_at = NEW.created_at,
        last_login_ip = NEW.ip_address
    WHERE id = NEW.admin_id;
  END IF;
  
  RETURN NEW;
END;
$$;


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
-- Name: validate_email(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_email(email text) RETURNS boolean
    LANGUAGE plpgsql
    AS $_$
BEGIN
  RETURN email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$';
END;
$_$;


--
-- Name: validate_ip_address(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_ip_address(ip text) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
BEGIN
  RETURN ip::INET IS NOT NULL;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;


--
-- Name: validate_password_strength(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_password_strength(password text) RETURNS boolean
    LANGUAGE plpgsql
    AS $_$
BEGIN
  -- 최소 8자, 대문자, 소문자, 숫자, 특수문자 포함
  RETURN password ~ '^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$';
END;
$_$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: admin_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    admin_id uuid NOT NULL,
    session_token_hash text NOT NULL,
    refresh_token_hash text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    last_seen_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    user_agent text,
    user_agent_hash text,
    ip_address inet,
    country_code character varying(2),
    city character varying(100),
    is_mobile boolean DEFAULT false,
    device_fingerprint text,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_session_expiry CHECK ((expires_at > created_at)),
    CONSTRAINT chk_session_token_hash_length CHECK ((char_length(session_token_hash) >= 32))
);


--
-- Name: TABLE admin_sessions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.admin_sessions IS '관리자 세션 정보(지리적 정보 및 디바이스 추적)';


--
-- Name: admins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admins (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email public.citext NOT NULL,
    display_name character varying(100) NOT NULL,
    status public.admin_status DEFAULT 'pending'::public.admin_status NOT NULL,
    password_hash text NOT NULL,
    password_algo character varying(32) DEFAULT 'bcrypt'::character varying NOT NULL,
    password_updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    password_expires_at timestamp with time zone,
    last_login_at timestamp with time zone,
    last_login_ip inet,
    mfa_secret text,
    mfa_enabled boolean DEFAULT false NOT NULL,
    failed_login_attempts integer DEFAULT 0 NOT NULL,
    locked_until timestamp with time zone,
    is_super_admin boolean DEFAULT false NOT NULL,
    created_by uuid,
    approved_by uuid,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_display_name_length CHECK (((char_length((display_name)::text) >= 2) AND (char_length((display_name)::text) <= 100))),
    CONSTRAINT chk_email_format CHECK (public.validate_email((email)::text)),
    CONSTRAINT chk_failed_attempts CHECK (((failed_login_attempts >= 0) AND (failed_login_attempts <= 10))),
    CONSTRAINT chk_password_expiry CHECK (((password_expires_at IS NULL) OR (password_expires_at > created_at))),
    CONSTRAINT chk_password_hash_length CHECK ((char_length(password_hash) >= 60))
);


--
-- Name: TABLE admins; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.admins IS '관리자 계정(보안 강화, 승인 프로세스 포함)';


--
-- Name: active_admin_sessions_view; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.active_admin_sessions_view AS
 SELECT s.id,
    s.admin_id,
    a.email,
    a.display_name,
    s.last_seen_at,
    s.ip_address,
    s.country_code,
    s.city,
    s.is_mobile,
    s.expires_at
   FROM (public.admin_sessions s
     JOIN public.admins a ON ((s.admin_id = a.id)))
  WHERE ((s.deleted_at IS NULL) AND (s.expires_at > now()) AND (a.deleted_at IS NULL) AND (a.status = 'active'::public.admin_status));


--
-- Name: admin_api_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_api_keys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    admin_id uuid NOT NULL,
    name character varying(100) NOT NULL,
    api_key_hash text NOT NULL,
    api_key_prefix character varying(10) NOT NULL,
    scopes text[],
    expires_at timestamp with time zone,
    last_used_at timestamp with time zone,
    last_used_ip inet,
    usage_count bigint DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_api_key_hash_length CHECK ((char_length(api_key_hash) >= 32)),
    CONSTRAINT chk_api_key_name_length CHECK (((char_length((name)::text) >= 2) AND (char_length((name)::text) <= 100))),
    CONSTRAINT chk_usage_count CHECK ((usage_count >= 0))
);


--
-- Name: TABLE admin_api_keys; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.admin_api_keys IS '관리자 API Key 관리(사용 추적 및 범위 제한)';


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
-- Name: admin_login_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_login_attempts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    admin_id uuid,
    email public.citext,
    success boolean NOT NULL,
    result public.login_result NOT NULL,
    ip_address inet,
    user_agent text,
    user_agent_hash text,
    country_code character varying(2),
    city character varying(100),
    mfa_attempted boolean DEFAULT false,
    mfa_success boolean DEFAULT false,
    error_code character varying(64),
    error_message text,
    session_id uuid,
    risk_score integer DEFAULT 0,
    is_blocked boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_risk_score CHECK (((risk_score >= 0) AND (risk_score <= 100)))
);


--
-- Name: TABLE admin_login_attempts; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.admin_login_attempts IS '관리자 로그인 시도 기록(위험도 분석 및 지리적 정보)';


--
-- Name: admin_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_roles (
    admin_id uuid NOT NULL,
    role_id uuid NOT NULL,
    assigned_by uuid,
    assigned_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: TABLE admin_roles; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.admin_roles IS '관리자-역할 매핑(만료 시각 및 부여자 추적)';


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code character varying(128) NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    category character varying(64),
    is_system_permission boolean DEFAULT false NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_permission_code_format CHECK (((code)::text ~ '^[a-z][a-z0-9._]*$'::text)),
    CONSTRAINT chk_permission_name_length CHECK (((char_length((name)::text) >= 2) AND (char_length((name)::text) <= 100)))
);


--
-- Name: TABLE permissions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.permissions IS '권한 정의(카테고리 및 시스템 권한 구분)';


--
-- Name: role_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.role_permissions (
    role_id uuid NOT NULL,
    permission_id uuid NOT NULL,
    granted_by uuid,
    granted_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: TABLE role_permissions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.role_permissions IS '역할-권한 매핑(만료 시각 및 부여자 추적)';


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code character varying(64) NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    is_system_role boolean DEFAULT false NOT NULL,
    priority integer DEFAULT 0 NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_role_code_format CHECK (((code)::text ~ '^[A-Z][A-Z0-9_]*$'::text)),
    CONSTRAINT chk_role_name_length CHECK (((char_length((name)::text) >= 2) AND (char_length((name)::text) <= 100))),
    CONSTRAINT chk_role_priority CHECK (((priority >= 0) AND (priority <= 1000)))
);


--
-- Name: TABLE roles; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.roles IS '관리자 역할 정의(우선순위 및 시스템 역할 구분)';


--
-- Name: admin_permissions_view; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.admin_permissions_view AS
 SELECT DISTINCT a.id AS admin_id,
    a.email,
    a.display_name,
    r.id AS role_id,
    r.code AS role_code,
    r.name AS role_name,
    p.id AS permission_id,
    p.code AS permission_code,
    p.name AS permission_name,
    p.category AS permission_category,
    ar.expires_at AS role_expires_at,
    rp.expires_at AS permission_expires_at
   FROM ((((public.admins a
     LEFT JOIN public.admin_roles ar ON ((((a.id = ar.admin_id) AND (ar.expires_at IS NULL)) OR (ar.expires_at > now()))))
     LEFT JOIN public.roles r ON (((ar.role_id = r.id) AND (r.deleted_at IS NULL))))
     LEFT JOIN public.role_permissions rp ON ((((r.id = rp.role_id) AND (rp.expires_at IS NULL)) OR (rp.expires_at > now()))))
     LEFT JOIN public.permissions p ON (((rp.permission_id = p.id) AND (p.deleted_at IS NULL))))
  WHERE ((a.deleted_at IS NULL) AND (a.status = 'active'::public.admin_status));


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
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    actor_admin_id uuid,
    action character varying(128) NOT NULL,
    resource_type character varying(64) NOT NULL,
    resource_id uuid,
    description text,
    old_value jsonb,
    new_value jsonb,
    metadata jsonb,
    level public.audit_level DEFAULT 'info'::public.audit_level NOT NULL,
    ip_address inet,
    user_agent text,
    session_id uuid,
    request_id uuid,
    duration_ms integer
)
PARTITION BY RANGE (created_at);


--
-- Name: TABLE audit_logs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.audit_logs IS '관리자 행위 감사 로그(파티셔닝, 레벨별 분류)';


--
-- Name: ip_access_control; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ip_access_control (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ip_address inet NOT NULL,
    ip_range cidr,
    access_type character varying(20) NOT NULL,
    reason text,
    expires_at timestamp with time zone,
    is_active boolean DEFAULT true NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT ip_access_control_access_type_check CHECK (((access_type)::text = ANY ((ARRAY['whitelist'::character varying, 'blacklist'::character varying])::text[])))
);


--
-- Name: TABLE ip_access_control; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.ip_access_control IS 'IP 접근 제어(화이트리스트/블랙리스트)';


--
-- Name: saga_states; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.saga_states (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    "sagaId" character varying(255) NOT NULL,
    status public.saga_states_status_enum DEFAULT 'pending'::public.saga_states_status_enum NOT NULL,
    "currentStep" integer DEFAULT 0 NOT NULL,
    data jsonb,
    "executedSteps" text[] DEFAULT '{}'::text[] NOT NULL,
    error text,
    metadata jsonb,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: security_policies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.security_policies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    policy_type character varying(64) NOT NULL,
    config jsonb DEFAULT '{}'::jsonb NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE security_policies; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.security_policies IS '보안 정책 설정(비밀번호, 로그인, 세션 정책 등)';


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
-- Name: admin_users PK_06744d221bb6145dc61e5dc441d; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_users
    ADD CONSTRAINT "PK_06744d221bb6145dc61e5dc441d" PRIMARY KEY (id);


--
-- Name: system_configs PK_29ac548e654c799fd885e1b9b71; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.system_configs
    ADD CONSTRAINT "PK_29ac548e654c799fd885e1b9b71" PRIMARY KEY (id);


--
-- Name: saga_states PK_bb8657ba4180583da539f09196b; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saga_states
    ADD CONSTRAINT "PK_bb8657ba4180583da539f09196b" PRIMARY KEY (id);


--
-- Name: admin_audit_logs PK_de7a8fc2fbb525484c71a86bb96; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_audit_logs
    ADD CONSTRAINT "PK_de7a8fc2fbb525484c71a86bb96" PRIMARY KEY (id);


--
-- Name: admin_users UQ_2873882c38e8c07d98cb64f962d; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_users
    ADD CONSTRAINT "UQ_2873882c38e8c07d98cb64f962d" UNIQUE (username);


--
-- Name: system_configs UQ_629779e823a9cc065bf964a2415; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.system_configs
    ADD CONSTRAINT "UQ_629779e823a9cc065bf964a2415" UNIQUE ("configKey");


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
-- Name: admin_api_keys admin_api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_api_keys
    ADD CONSTRAINT admin_api_keys_pkey PRIMARY KEY (id);


--
-- Name: admin_login_attempts admin_login_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_login_attempts
    ADD CONSTRAINT admin_login_attempts_pkey PRIMARY KEY (id);


--
-- Name: admin_roles admin_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_roles
    ADD CONSTRAINT admin_roles_pkey PRIMARY KEY (admin_id, role_id);


--
-- Name: admin_sessions admin_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_sessions
    ADD CONSTRAINT admin_sessions_pkey PRIMARY KEY (id);


--
-- Name: admins admins_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_email_key UNIQUE (email);


--
-- Name: admins admins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id, created_at);


--
-- Name: ip_access_control ip_access_control_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_access_control
    ADD CONSTRAINT ip_access_control_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_code_key UNIQUE (code);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: role_permissions role_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY (role_id, permission_id);


--
-- Name: roles roles_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_code_key UNIQUE (code);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: security_policies security_policies_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_policies
    ADD CONSTRAINT security_policies_name_key UNIQUE (name);


--
-- Name: security_policies security_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_policies
    ADD CONSTRAINT security_policies_pkey PRIMARY KEY (id);


--
-- Name: IDX_1c1f773901119f0163eab016fb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_1c1f773901119f0163eab016fb" ON public.saga_states USING btree ("createdAt");


--
-- Name: IDX_2873882c38e8c07d98cb64f962; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_2873882c38e8c07d98cb64f962" ON public.admin_users USING btree (username);


--
-- Name: IDX_51f63a5b02e9c59bf8641564c5; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_51f63a5b02e9c59bf8641564c5" ON public.admin_audit_logs USING btree ("createdAt");


--
-- Name: IDX_5e50c7c27a9d65723fc3f7182d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5e50c7c27a9d65723fc3f7182d" ON public.admin_users USING btree ("isActive");


--
-- Name: IDX_629779e823a9cc065bf964a241; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_629779e823a9cc065bf964a241" ON public.system_configs USING btree ("configKey");


--
-- Name: IDX_710afd557709cbbd90626ca63a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_710afd557709cbbd90626ca63a" ON public.system_configs USING btree (category);


--
-- Name: IDX_7936de1f196aceded6840c9360; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7936de1f196aceded6840c9360" ON public.admin_audit_logs USING btree ("userId", action);


--
-- Name: IDX_8a216caab788fa5bd01ecc1403; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8a216caab788fa5bd01ecc1403" ON public.admin_audit_logs USING btree ("ipAddress");


--
-- Name: IDX_8be478f8216a77102a26be3fc1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8be478f8216a77102a26be3fc1" ON public.admin_users USING btree (role);


--
-- Name: IDX_9474a84b55d78b9ce060d0904d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9474a84b55d78b9ce060d0904d" ON public.admin_audit_logs USING btree ("resourceType", "resourceId");


--
-- Name: IDX_c707d2bbf2290a58023d4f9b16; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c707d2bbf2290a58023d4f9b16" ON public.saga_states USING btree (status);


--
-- Name: IDX_dcd0c8a4b10af9c986e510b9ec; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_dcd0c8a4b10af9c986e510b9ec" ON public.admin_users USING btree (email);


--
-- Name: IDX_e084e65f2ebc8f7f0cf3544dc9; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_e084e65f2ebc8f7f0cf3544dc9" ON public.saga_states USING btree ("sagaId");


--
-- Name: idx_admin_api_keys_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_api_keys_active ON public.admin_api_keys USING btree (is_active);


--
-- Name: idx_admin_api_keys_admin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_api_keys_admin ON public.admin_api_keys USING btree (admin_id);


--
-- Name: idx_admin_api_keys_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_api_keys_deleted ON public.admin_api_keys USING btree (deleted_at);


--
-- Name: idx_admin_api_keys_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_api_keys_expiry ON public.admin_api_keys USING btree (expires_at);


--
-- Name: idx_admin_api_keys_last_used; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_api_keys_last_used ON public.admin_api_keys USING btree (last_used_at DESC);


--
-- Name: idx_admin_login_attempts_admin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_login_attempts_admin ON public.admin_login_attempts USING btree (admin_id);


--
-- Name: idx_admin_login_attempts_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_login_attempts_created ON public.admin_login_attempts USING btree (created_at DESC);


--
-- Name: idx_admin_login_attempts_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_login_attempts_deleted ON public.admin_login_attempts USING btree (deleted_at);


--
-- Name: idx_admin_login_attempts_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_login_attempts_email ON public.admin_login_attempts USING btree (email);


--
-- Name: idx_admin_login_attempts_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_login_attempts_ip ON public.admin_login_attempts USING btree (ip_address);


--
-- Name: idx_admin_login_attempts_result; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_login_attempts_result ON public.admin_login_attempts USING btree (result);


--
-- Name: idx_admin_login_attempts_risk; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_login_attempts_risk ON public.admin_login_attempts USING btree (risk_score DESC);


--
-- Name: idx_admin_roles_admin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_roles_admin ON public.admin_roles USING btree (admin_id);


--
-- Name: idx_admin_roles_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_roles_expiry ON public.admin_roles USING btree (expires_at);


--
-- Name: idx_admin_roles_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_roles_role ON public.admin_roles USING btree (role_id);


--
-- Name: idx_admin_sessions_admin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_sessions_admin ON public.admin_sessions USING btree (admin_id);


--
-- Name: idx_admin_sessions_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_sessions_deleted ON public.admin_sessions USING btree (deleted_at);


--
-- Name: idx_admin_sessions_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_sessions_expiry ON public.admin_sessions USING btree (expires_at);


--
-- Name: idx_admin_sessions_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_sessions_ip ON public.admin_sessions USING btree (ip_address);


--
-- Name: idx_admin_sessions_last_seen; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admin_sessions_last_seen ON public.admin_sessions USING btree (last_seen_at DESC);


--
-- Name: idx_admins_approved_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admins_approved_by ON public.admins USING btree (approved_by);


--
-- Name: idx_admins_created_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admins_created_by ON public.admins USING btree (created_by);


--
-- Name: idx_admins_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admins_deleted ON public.admins USING btree (deleted_at);


--
-- Name: idx_admins_last_login; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admins_last_login ON public.admins USING btree (last_login_at DESC);


--
-- Name: idx_admins_password_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admins_password_expiry ON public.admins USING btree (password_expires_at);


--
-- Name: idx_admins_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admins_status ON public.admins USING btree (status);


--
-- Name: idx_ip_access_control_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ip_access_control_active ON public.ip_access_control USING btree (is_active);


--
-- Name: idx_ip_access_control_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ip_access_control_ip ON public.ip_access_control USING btree (ip_address);


--
-- Name: idx_ip_access_control_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ip_access_control_type ON public.ip_access_control USING btree (access_type);


--
-- Name: idx_permissions_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_permissions_category ON public.permissions USING btree (category);


--
-- Name: idx_permissions_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_permissions_code ON public.permissions USING btree (code);


--
-- Name: idx_permissions_system; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_permissions_system ON public.permissions USING btree (is_system_permission);


--
-- Name: idx_role_permissions_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_role_permissions_expiry ON public.role_permissions USING btree (expires_at);


--
-- Name: idx_role_permissions_permission; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_role_permissions_permission ON public.role_permissions USING btree (permission_id);


--
-- Name: idx_role_permissions_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_role_permissions_role ON public.role_permissions USING btree (role_id);


--
-- Name: idx_roles_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_roles_code ON public.roles USING btree (code);


--
-- Name: idx_roles_priority; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_roles_priority ON public.roles USING btree (priority DESC);


--
-- Name: idx_roles_system; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_roles_system ON public.roles USING btree (is_system_role);


--
-- Name: idx_security_policies_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_security_policies_active ON public.security_policies USING btree (is_active);


--
-- Name: idx_security_policies_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_security_policies_type ON public.security_policies USING btree (policy_type);


--
-- Name: admin_api_keys trg_admin_api_keys_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_admin_api_keys_updated BEFORE UPDATE ON public.admin_api_keys FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_login_attempts trg_admin_login_attempts_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_admin_login_attempts_update BEFORE UPDATE ON public.admin_login_attempts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_sessions trg_admin_sessions_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_admin_sessions_update BEFORE UPDATE ON public.admin_sessions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admins trg_admins_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_admins_updated BEFORE UPDATE ON public.admins FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_login_attempts trg_handle_failed_login; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_handle_failed_login AFTER INSERT ON public.admin_login_attempts FOR EACH ROW EXECUTE FUNCTION public.handle_failed_login();


--
-- Name: ip_access_control trg_ip_access_control_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_ip_access_control_updated BEFORE UPDATE ON public.ip_access_control FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: permissions trg_permissions_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_permissions_updated BEFORE UPDATE ON public.permissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: roles trg_roles_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_roles_updated BEFORE UPDATE ON public.roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: security_policies trg_security_policies_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_security_policies_updated BEFORE UPDATE ON public.security_policies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_api_keys admin_api_keys_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_api_keys
    ADD CONSTRAINT admin_api_keys_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.admins(id) ON DELETE CASCADE;


--
-- Name: admin_login_attempts admin_login_attempts_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_login_attempts
    ADD CONSTRAINT admin_login_attempts_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.admins(id);


--
-- Name: admin_roles admin_roles_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_roles
    ADD CONSTRAINT admin_roles_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.admins(id) ON DELETE CASCADE;


--
-- Name: admin_roles admin_roles_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_roles
    ADD CONSTRAINT admin_roles_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.admins(id);


--
-- Name: admin_roles admin_roles_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_roles
    ADD CONSTRAINT admin_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE CASCADE;


--
-- Name: admin_sessions admin_sessions_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_sessions
    ADD CONSTRAINT admin_sessions_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.admins(id) ON DELETE CASCADE;


--
-- Name: admins admins_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.admins(id);


--
-- Name: admins admins_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.admins(id);


--
-- Name: ip_access_control ip_access_control_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_access_control
    ADD CONSTRAINT ip_access_control_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.admins(id);


--
-- Name: permissions permissions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.admins(id);


--
-- Name: role_permissions role_permissions_granted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES public.admins(id);


--
-- Name: role_permissions role_permissions_permission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES public.permissions(id) ON DELETE CASCADE;


--
-- Name: role_permissions role_permissions_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE CASCADE;


--
-- Name: roles roles_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.admins(id);


--
-- Name: security_policies security_policies_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_policies
    ADD CONSTRAINT security_policies_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.admins(id);


-- =====================================================================
-- 시드 데이터 (Seed Data)
-- =====================================================================
-- 기본 관리자 계정, 역할, 권한 및 매핑 데이터
-- =====================================================================

-- 기본 관리자 계정 생성
INSERT INTO admins (
    email,
    display_name,
    password_hash,
    password_algo,
    is_super_admin,
    status
) VALUES 
-- 1. 슈퍼 관리자 계정
(
    'admin@aisportstv.co.kr',
    '시스템 관리자',
    '$2b$10$S2gKloJt7GO8DTcXLO8ATe2.hHhIisF6Gn/RbQNp7hHB4cl9AGVTe',  -- admin123!
    'bcrypt',
    true,
    'active'
),
-- 2. 일반 관리자 계정
(
    'manager@aisportstv.co.kr',
    '운영 관리자',
    '$2b$10$S2gKloJt7GO8DTcXLO8ATe2.hHhIisF6Gn/RbQNp7hHB4cl9AGVTe',  -- admin123!
    'bcrypt',
    false,
    'active'
),
-- 3. 파트너 관리자 계정
(
    'partner@aisportstv.co.kr',
    '파트너 관리자',
    '$2b$10$S2gKloJt7GO8DTcXLO8ATe2.hHhIisF6Gn/RbQNp7hHB4cl9AGVTe',  -- admin123!
    'bcrypt',
    false,
    'active'
);

-- 기본 역할 생성
INSERT INTO roles (code, name, description) VALUES 
('SUPER_ADMIN', '슈퍼 관리자', '시스템 전체 관리 권한'),
('ADMIN', '관리자', '일반 관리 권한'),
('MANAGER', '운영자', '운영 관리 권한'),
('PARTNER_ADMIN', '파트너 관리자', '파트너 관련 관리 권한');

-- 기본 권한 생성
INSERT INTO permissions (code, name, description) VALUES 
-- 사용자 관리
('user.create', '사용자 생성', '새 사용자 계정 생성'),
('user.read', '사용자 조회', '사용자 정보 조회'),
('user.update', '사용자 수정', '사용자 정보 수정'),
('user.delete', '사용자 삭제', '사용자 계정 삭제'),

-- 파트너 관리
('partner.create', '파트너 생성', '새 파트너 생성'),
('partner.read', '파트너 조회', '파트너 정보 조회'),
('partner.update', '파트너 수정', '파트너 정보 수정'),
('partner.delete', '파트너 삭제', '파트너 삭제'),

-- 카메라 관리
('camera.create', '카메라 생성', '새 카메라 등록'),
('camera.read', '카메라 조회', '카메라 정보 조회'),
('camera.update', '카메라 수정', '카메라 설정 수정'),
('camera.delete', '카메라 삭제', '카메라 삭제'),

-- 시스템 관리
('system.config', '시스템 설정', '시스템 설정 변경'),
('system.monitor', '시스템 모니터링', '시스템 상태 모니터링'),
('system.logs', '로그 조회', '시스템 로그 조회'),

-- 관리자 관리
('admin.create', '관리자 생성', '새 관리자 계정 생성'),
('admin.read', '관리자 조회', '관리자 정보 조회'),
('admin.update', '관리자 수정', '관리자 정보 수정'),
('admin.delete', '관리자 삭제', '관리자 계정 삭제');

-- 역할-권한 매핑
-- 슈퍼 관리자: 모든 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'SUPER_ADMIN';

-- 관리자: 사용자, 파트너, 카메라 관리 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'ADMIN' 
AND p.code IN (
    'user.create', 'user.read', 'user.update', 'user.delete',
    'partner.create', 'partner.read', 'partner.update', 'partner.delete',
    'camera.create', 'camera.read', 'camera.update', 'camera.delete',
    'system.monitor', 'system.logs'
);

-- 운영자: 조회 및 제한적 수정 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'MANAGER' 
AND p.code IN (
    'user.read', 'user.update',
    'partner.read', 'partner.update',
    'camera.read', 'camera.update',
    'system.monitor', 'system.logs'
);

-- 파트너 관리자: 파트너 관련 권한만
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'PARTNER_ADMIN' 
AND p.code IN (
    'partner.read', 'partner.update',
    'camera.read', 'camera.update'
);

-- 관리자-역할 매핑
-- 슈퍼 관리자 계정에 SUPER_ADMIN 역할 할당
INSERT INTO admin_roles (admin_id, role_id)
SELECT a.id, r.id
FROM admins a, roles r
WHERE a.email = 'admin@aisportstv.co.kr' AND r.code = 'SUPER_ADMIN';

-- 일반 관리자 계정에 ADMIN 역할 할당
INSERT INTO admin_roles (admin_id, role_id)
SELECT a.id, r.id
FROM admins a, roles r
WHERE a.email = 'manager@aisportstv.co.kr' AND r.code = 'ADMIN';

-- 파트너 관리자 계정에 PARTNER_ADMIN 역할 할당
INSERT INTO admin_roles (admin_id, role_id)
SELECT a.id, r.id
FROM admins a, roles r
WHERE a.email = 'partner@aisportstv.co.kr' AND r.code = 'PARTNER_ADMIN';

-- =====================================================================
-- 시드 데이터 확인 쿼리 (주석 처리)
-- =====================================================================
-- 다음 쿼리들을 실행하여 시드 데이터가 올바르게 생성되었는지 확인할 수 있습니다:

-- 생성된 관리자 확인
-- SELECT 
--     id,
--     email,
--     display_name,
--     status,
--     is_super_admin,
--     created_at
-- FROM admins 
-- WHERE deleted_at IS NULL
-- ORDER BY created_at;

-- 관리자별 역할 확인
-- SELECT 
--     a.email,
--     a.display_name,
--     r.code as role_code,
--     r.name as role_name
-- FROM admins a
-- JOIN admin_roles ar ON a.id = ar.admin_id
-- JOIN roles r ON ar.role_id = r.id
-- WHERE a.deleted_at IS NULL
-- ORDER BY a.email, r.code;

--
-- PostgreSQL database dump complete
--

\unrestrict g0bvhW8r4Zleh7O3EVMgyc2gN2PgJm4mbEvxGepSp0OPoVHYm6iLzeas5HZs3mk

