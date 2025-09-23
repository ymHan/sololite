-- =====================================================================
-- SoloLite Auth Service Database Schema
-- =====================================================================
-- 서비스: 인증 및 권한 관리
-- 역할: 사용자 인증, API 키 관리, 권한 제어, 세션 관리
-- 생성일: 2024-09-23
-- 버전: 1.0.0
-- =====================================================================

--
-- PostgreSQL database dump
--

\restrict D2Wrs7YKRK2zGcdiSRlRTCGelu9EdKYomRd8BabGfdN29dbsSdCkXa2KNIAukHA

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
-- Name: action_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.action_type AS ENUM (
    'login',
    'logout',
    'create',
    'update',
    'delete',
    'grant',
    'revoke',
    'rotate'
);


--
-- Name: actor_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.actor_type AS ENUM (
    'user',
    'system',
    'service',
    'partner',
    'api_key'
);


--
-- Name: credential_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.credential_status AS ENUM (
    'active',
    'rotating',
    'revoked',
    'expired'
);


--
-- Name: device_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.device_status AS ENUM (
    'active',
    'inactive',
    'revoked',
    'maintenance'
);


--
-- Name: owner_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.owner_type AS ENUM (
    'user',
    'system',
    'service',
    'partner'
);


--
-- Name: revoke_reason; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.revoke_reason AS ENUM (
    'logout',
    'security_breach',
    'expired',
    'admin_revoke',
    'suspicious_activity'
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
-- Name: user_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_status AS ENUM (
    'active',
    'inactive',
    'locked',
    'suspended',
    'pending'
);


--
-- Name: cleanup_expired_sessions(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cleanup_expired_sessions() RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM user_sessions 
  WHERE expires_at < now() 
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;


--
-- Name: cleanup_expired_tokens(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cleanup_expired_tokens() RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM revoked_tokens 
  WHERE expires_at < now() 
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;


--
-- Name: get_api_key_stats(public.owner_type, uuid, timestamp with time zone, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_api_key_stats(p_owner_type public.owner_type DEFAULT NULL::public.owner_type, p_owner_id uuid DEFAULT NULL::uuid, p_start_date timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end_date timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS TABLE(total_keys bigint, active_keys bigint, expired_keys bigint, total_usage bigint, avg_usage_per_key numeric, top_used_keys jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    WITH stats AS (
        SELECT 
            COUNT(*) as total_count,
            COUNT(*) FILTER (WHERE is_active = TRUE AND deleted_at IS NULL) as active_count,
            COUNT(*) FILTER (WHERE expires_at IS NOT NULL AND expires_at < now() AND deleted_at IS NULL) as expired_count,
            COALESCE(SUM(usage_count), 0) as total_usage,
            COALESCE(AVG(usage_count), 0) as avg_usage
        FROM api_keys
        WHERE 
            (p_owner_type IS NULL OR owner_type = p_owner_type)
            AND (p_owner_id IS NULL OR owner_id = p_owner_id)
            AND (p_start_date IS NULL OR created_at >= p_start_date)
            AND (p_end_date IS NULL OR created_at <= p_end_date)
    ),
    top_keys AS (
        SELECT jsonb_agg(
            jsonb_build_object(
                'key_id', key_id,
                'name', name,
                'usage_count', usage_count,
                'last_used_at', last_used_at
            ) ORDER BY usage_count DESC
        ) as top_keys_json
        FROM (
            SELECT key_id, name, usage_count, last_used_at
            FROM api_keys
            WHERE 
                (p_owner_type IS NULL OR owner_type = p_owner_type)
                AND (p_owner_id IS NULL OR owner_id = p_owner_id)
                AND (p_start_date IS NULL OR created_at >= p_start_date)
                AND (p_end_date IS NULL OR created_at <= p_end_date)
                AND deleted_at IS NULL
            ORDER BY usage_count DESC
            LIMIT 10
        ) top_10
    )
    SELECT 
        stats.total_count,
        stats.active_count,
        stats.expired_count,
        stats.total_usage,
        stats.avg_usage,
        COALESCE(top_keys.top_keys_json, '[]'::jsonb)
    FROM stats, top_keys;
END;
$$;


--
-- Name: lock_user(uuid, interval); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.lock_user(user_uuid uuid, lock_duration interval DEFAULT '01:00:00'::interval) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
BEGIN
  UPDATE users 
  SET 
    locked_until = now() + lock_duration,
    updated_at = now()
  WHERE id = user_uuid 
    AND deleted_at IS NULL;
  
  RETURN FOUND;
END;
$$;


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;


--
-- Name: unlock_user(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.unlock_user(user_uuid uuid) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
BEGIN
  UPDATE users 
  SET 
    locked_until = NULL,
    failed_login_attempts = 0,
    updated_at = now()
  WHERE id = user_uuid 
    AND deleted_at IS NULL;
  
  RETURN FOUND;
END;
$$;


--
-- Name: update_api_key_usage(text, inet); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_api_key_usage(p_key_id text, p_client_ip inet DEFAULT NULL::inet) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE api_keys 
    SET 
        usage_count = usage_count + 1,
        last_used_at = now(),
        last_used_ip = COALESCE(p_client_ip, last_used_ip),
        updated_at = now()
    WHERE key_id = p_key_id 
      AND deleted_at IS NULL;
    
    RETURN FOUND;
END;
$$;


--
-- Name: validate_api_key(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_api_key(p_key_id text, p_key_secret_hash text) RETURNS TABLE(id uuid, owner_type public.owner_type, owner_id uuid, name text, scopes text[], is_active boolean, expires_at timestamp with time zone, usage_count bigint, rate_limit_per_hour integer, is_valid boolean, error_message text)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ak.id,
        ak.owner_type,
        ak.owner_id,
        ak.name,
        ak.scopes,
        ak.is_active,
        ak.expires_at,
        ak.usage_count,
        ak.rate_limit_per_hour,
        CASE 
            WHEN ak.id IS NULL THEN FALSE
            WHEN ak.key_secret_hash != p_key_secret_hash THEN FALSE
            WHEN ak.deleted_at IS NOT NULL THEN FALSE
            WHEN ak.is_active = FALSE THEN FALSE
            WHEN ak.expires_at IS NOT NULL AND ak.expires_at < now() THEN FALSE
            ELSE TRUE
        END as is_valid,
        CASE 
            WHEN ak.id IS NULL THEN 'API key not found'
            WHEN ak.key_secret_hash != p_key_secret_hash THEN 'Invalid API key'
            WHEN ak.deleted_at IS NOT NULL THEN 'API key is deleted'
            WHEN ak.is_active = FALSE THEN 'API key is inactive'
            WHEN ak.expires_at IS NOT NULL AND ak.expires_at < now() THEN 'API key expired'
            ELSE NULL
        END as error_message
    FROM api_keys ak
    WHERE ak.key_id = p_key_id;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: camera_credentials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.camera_credentials (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    camera_id uuid NOT NULL,
    username text NOT NULL,
    password_hash text NOT NULL,
    status public.credential_status DEFAULT 'active'::public.credential_status NOT NULL,
    active_from timestamp with time zone DEFAULT now() NOT NULL,
    active_until timestamp with time zone,
    wowza_synced_at timestamp with time zone,
    last_used_at timestamp with time zone,
    usage_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_camera_credentials_active_until_after_active_from CHECK (((active_until IS NULL) OR (active_until > active_from))),
    CONSTRAINT chk_camera_credentials_usage_count_non_negative CHECK ((usage_count >= 0))
);


--
-- Name: TABLE camera_credentials; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.camera_credentials IS '카메라 장치 접근 자격증명(회전/만료 지원)';


--
-- Name: cameras; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cameras (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    camera_key text NOT NULL,
    model text,
    serial_number text,
    firmware_version text,
    status public.device_status DEFAULT 'active'::public.device_status NOT NULL,
    last_seen_at timestamp with time zone,
    note text,
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_cameras_camera_key_format CHECK ((camera_key ~ '^[A-Za-z0-9_-]+$'::text)),
    CONSTRAINT chk_cameras_status_valid CHECK ((status = ANY (ARRAY['active'::public.device_status, 'inactive'::public.device_status, 'revoked'::public.device_status, 'maintenance'::public.device_status])))
);


--
-- Name: TABLE cameras; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cameras IS '카메라 장치 인증 관리(파트너 소속/상태/모델)';


--
-- Name: active_cameras; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.active_cameras AS
 SELECT c.id,
    c.partner_id,
    c.camera_key,
    c.model,
    c.serial_number,
    c.firmware_version,
    c.status,
    c.last_seen_at,
    c.created_at,
    cc.id AS credential_id,
    cc.username,
    cc.status AS credential_status,
    cc.active_until
   FROM (public.cameras c
     LEFT JOIN public.camera_credentials cc ON (((c.id = cc.camera_id) AND (cc.deleted_at IS NULL) AND (cc.status = 'active'::public.credential_status) AND ((cc.active_until IS NULL) OR (cc.active_until > now())))))
  WHERE ((c.deleted_at IS NULL) AND (c.status = 'active'::public.device_status));


--
-- Name: VIEW active_cameras; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON VIEW public.active_cameras IS '활성 카메라 및 자격증명 조회 뷰';


--
-- Name: api_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.api_keys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_type public.owner_type NOT NULL,
    owner_id uuid,
    key_id text NOT NULL,
    key_secret_hash text NOT NULL,
    name text,
    scopes text[],
    is_active boolean DEFAULT true NOT NULL,
    expires_at timestamp with time zone,
    last_used_at timestamp with time zone,
    last_used_ip inet,
    usage_count bigint DEFAULT 0 NOT NULL,
    rate_limit_per_hour integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_api_keys_key_id_format CHECK ((key_id ~ '^[A-Za-z0-9_-]+$'::text)),
    CONSTRAINT chk_api_keys_rate_limit_positive CHECK (((rate_limit_per_hour IS NULL) OR (rate_limit_per_hour > 0))),
    CONSTRAINT chk_api_keys_usage_count_non_negative CHECK ((usage_count >= 0))
);


--
-- Name: TABLE api_keys; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.api_keys IS 'API Key 관리(내부/서버 간 인증)';


--
-- Name: COLUMN api_keys.owner_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.owner_type IS '소유자 타입 (user, partner, system, service)';


--
-- Name: COLUMN api_keys.owner_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.owner_id IS '소유자 ID (UUID, nullable)';


--
-- Name: COLUMN api_keys.key_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.key_id IS '공개 키 ID (sk_live_xxxxxxxxxxxx 형식)';


--
-- Name: COLUMN api_keys.key_secret_hash; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.key_secret_hash IS '비밀 키 해시 (SHA-256)';


--
-- Name: COLUMN api_keys.name; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.name IS 'API 키 이름/설명';


--
-- Name: COLUMN api_keys.scopes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.scopes IS '허용된 스코프 목록 (*는 모든 권한)';


--
-- Name: COLUMN api_keys.is_active; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.is_active IS '활성 여부';


--
-- Name: COLUMN api_keys.expires_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.expires_at IS '만료 시각 (NULL이면 만료 없음)';


--
-- Name: COLUMN api_keys.last_used_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.last_used_at IS '마지막 사용 시각';


--
-- Name: COLUMN api_keys.last_used_ip; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.last_used_ip IS '마지막 사용 IP 주소';


--
-- Name: COLUMN api_keys.usage_count; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.usage_count IS '총 사용 횟수';


--
-- Name: COLUMN api_keys.rate_limit_per_hour; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.api_keys.rate_limit_per_hour IS '시간당 요청 제한 (NULL이면 제한 없음)';


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id bigint NOT NULL,
    actor_type public.actor_type NOT NULL,
    actor_id text,
    action public.action_type NOT NULL,
    target_type text,
    target_id text,
    resource_type text,
    resource_id text,
    ip_address inet,
    user_agent text,
    success boolean DEFAULT true NOT NULL,
    error_message text,
    meta jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
)
PARTITION BY RANGE (created_at);


--
-- Name: TABLE audit_logs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.audit_logs IS '인증/인가 서비스 내 감사 로그(행위 추적)';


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
-- Name: ip_access_control; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ip_access_control (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    ip_address inet NOT NULL,
    ip_range inet,
    type text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    description text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_ip_access_control_ip_or_range CHECK (((ip_address IS NOT NULL) OR (ip_range IS NOT NULL))),
    CONSTRAINT chk_ip_access_control_type_valid CHECK ((type = ANY (ARRAY['whitelist'::text, 'blacklist'::text])))
);


--
-- Name: TABLE ip_access_control; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.ip_access_control IS 'IP 접근 제어 규칙 (화이트리스트/블랙리스트)';


--
-- Name: login_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.login_attempts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    email public.citext,
    ip_address inet NOT NULL,
    user_agent text,
    success boolean NOT NULL,
    failure_reason text,
    mfa_attempted boolean DEFAULT false NOT NULL,
    mfa_success boolean,
    country_code character(2),
    city text,
    risk_score integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_login_attempts_mfa_success_if_attempted CHECK (((NOT mfa_attempted) OR (mfa_success IS NOT NULL))),
    CONSTRAINT chk_login_attempts_risk_score_range CHECK (((risk_score >= 0) AND (risk_score <= 100)))
);


--
-- Name: TABLE login_attempts; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.login_attempts IS '로그인 시도 기록 (보안 분석용)';


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    category text NOT NULL,
    is_system_permission boolean DEFAULT false NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_permissions_category_format CHECK ((category ~ '^[a-z_]+$'::text)),
    CONSTRAINT chk_permissions_code_format CHECK ((code ~ '^[a-z]+(\.[a-z_]+)*$'::text))
);


--
-- Name: TABLE permissions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.permissions IS '권한(Permission) 정의 테이블';


--
-- Name: revoked_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.revoked_tokens (
    jti text NOT NULL,
    subject_id uuid,
    subject_type text NOT NULL,
    reason public.revoke_reason NOT NULL,
    revoked_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    revoked_by uuid,
    metadata jsonb,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE revoked_tokens; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.revoked_tokens IS '리보크된 JWT 토큰 목록(JTI 기준)';


--
-- Name: role_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.role_permissions (
    role_id uuid NOT NULL,
    permission_id uuid NOT NULL,
    granted_by uuid,
    granted_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE role_permissions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.role_permissions IS '역할-권한 매핑(다대다 관계)';


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    is_system_role boolean DEFAULT false NOT NULL,
    priority integer DEFAULT 0 NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_roles_code_format CHECK ((code ~ '^[A-Z_]+$'::text)),
    CONSTRAINT chk_roles_priority_non_negative CHECK ((priority >= 0))
);


--
-- Name: TABLE roles; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.roles IS '역할(Role) 정의 테이블';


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
    name text NOT NULL,
    type text NOT NULL,
    config jsonb NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_security_policies_name_format CHECK ((name ~ '^[A-Za-z0-9_-]+$'::text)),
    CONSTRAINT chk_security_policies_type_valid CHECK ((type = ANY (ARRAY['password'::text, 'login'::text, 'api'::text, 'mfa'::text, 'session'::text])))
);


--
-- Name: TABLE security_policies; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.security_policies IS '보안 정책 설정 (비밀번호, 로그인, API 정책 등)';


--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_roles (
    user_id uuid NOT NULL,
    role_id uuid NOT NULL,
    granted_by uuid,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone
);


--
-- Name: TABLE user_roles; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.user_roles IS '사용자-역할 매핑(다대다 관계)';


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid,
    email public.citext NOT NULL,
    phone text,
    password_hash text,
    password_algo text DEFAULT 'bcrypt'::text,
    mfa_secret text,
    mfa_enabled boolean DEFAULT false NOT NULL,
    status public.user_status DEFAULT 'active'::public.user_status NOT NULL,
    display_name text,
    is_system boolean DEFAULT false NOT NULL,
    failed_login_attempts integer DEFAULT 0 NOT NULL,
    locked_until timestamp with time zone,
    password_changed_at timestamp with time zone,
    password_expires_at timestamp with time zone,
    last_login_at timestamp with time zone,
    last_login_ip inet,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_users_email_format CHECK ((email OPERATOR(public.~*) '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::public.citext)),
    CONSTRAINT chk_users_failed_attempts_max CHECK ((failed_login_attempts <= 10)),
    CONSTRAINT chk_users_failed_attempts_non_negative CHECK ((failed_login_attempts >= 0)),
    CONSTRAINT chk_users_partner_id_not_null_if_partner_user CHECK ((is_system OR (partner_id IS NOT NULL))),
    CONSTRAINT chk_users_password_hash_not_null_if_active CHECK (((status <> 'active'::public.user_status) OR (password_hash IS NOT NULL)))
);


--
-- Name: TABLE users; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.users IS '사용자 계정(파트너 사용자/시스템 계정 포함)';


--
-- Name: user_permissions; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.user_permissions AS
 SELECT DISTINCT u.id AS user_id,
    u.email,
    u.display_name,
    r.id AS role_id,
    r.code AS role_code,
    r.name AS role_name,
    p.id AS permission_id,
    p.code AS permission_code,
    p.name AS permission_name,
    p.category AS permission_category,
    ur.granted_at AS role_granted_at,
    ur.expires_at AS role_expires_at,
    rp.granted_at AS permission_granted_at
   FROM ((((public.users u
     LEFT JOIN public.user_roles ur ON (((u.id = ur.user_id) AND ((ur.expires_at IS NULL) OR (ur.expires_at > now())))))
     LEFT JOIN public.roles r ON (((ur.role_id = r.id) AND (r.deleted_at IS NULL))))
     LEFT JOIN public.role_permissions rp ON ((r.id = rp.role_id)))
     LEFT JOIN public.permissions p ON (((rp.permission_id = p.id) AND (p.deleted_at IS NULL))))
  WHERE ((u.deleted_at IS NULL) AND (u.status = 'active'::public.user_status) AND ((ur.expires_at IS NULL) OR (ur.expires_at > now())));


--
-- Name: VIEW user_permissions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON VIEW public.user_permissions IS '사용자 권한 조회 뷰 (활성 사용자의 모든 권한)';


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    session_token_hash text NOT NULL,
    refresh_token_hash text,
    ip_address inet,
    user_agent text,
    device_fingerprint text,
    country_code character(2),
    city text,
    is_mobile boolean DEFAULT false NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    last_accessed_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_user_sessions_expires_after_created CHECK ((expires_at > created_at)),
    CONSTRAINT chk_user_sessions_last_accessed_after_created CHECK ((last_accessed_at >= created_at))
);


--
-- Name: TABLE user_sessions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.user_sessions IS '사용자 세션 관리';


--
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- Name: saga_states PK_bb8657ba4180583da539f09196b; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saga_states
    ADD CONSTRAINT "PK_bb8657ba4180583da539f09196b" PRIMARY KEY (id);


--
-- Name: saga_states UQ_e084e65f2ebc8f7f0cf3544dc9a; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saga_states
    ADD CONSTRAINT "UQ_e084e65f2ebc8f7f0cf3544dc9a" UNIQUE ("sagaId");


--
-- Name: api_keys api_keys_key_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_key_id_key UNIQUE (key_id);


--
-- Name: api_keys api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id, created_at);


--
-- Name: camera_credentials camera_credentials_camera_id_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.camera_credentials
    ADD CONSTRAINT camera_credentials_camera_id_username_key UNIQUE (camera_id, username);


--
-- Name: camera_credentials camera_credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.camera_credentials
    ADD CONSTRAINT camera_credentials_pkey PRIMARY KEY (id);


--
-- Name: cameras cameras_camera_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cameras
    ADD CONSTRAINT cameras_camera_key_key UNIQUE (camera_key);


--
-- Name: cameras cameras_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cameras
    ADD CONSTRAINT cameras_pkey PRIMARY KEY (id);


--
-- Name: ip_access_control ip_access_control_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_access_control
    ADD CONSTRAINT ip_access_control_pkey PRIMARY KEY (id);


--
-- Name: login_attempts login_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.login_attempts
    ADD CONSTRAINT login_attempts_pkey PRIMARY KEY (id);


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
-- Name: revoked_tokens revoked_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.revoked_tokens
    ADD CONSTRAINT revoked_tokens_pkey PRIMARY KEY (jti);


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
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (user_id, role_id);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: IDX_1c1f773901119f0163eab016fb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_1c1f773901119f0163eab016fb" ON public.saga_states USING btree ("createdAt");


--
-- Name: IDX_c707d2bbf2290a58023d4f9b16; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c707d2bbf2290a58023d4f9b16" ON public.saga_states USING btree (status);


--
-- Name: IDX_e084e65f2ebc8f7f0cf3544dc9; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_e084e65f2ebc8f7f0cf3544dc9" ON public.saga_states USING btree ("sagaId");


--
-- Name: idx_api_keys_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_keys_deleted ON public.api_keys USING btree (deleted_at) WHERE (deleted_at IS NOT NULL);


--
-- Name: idx_api_keys_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_keys_expires ON public.api_keys USING btree (expires_at) WHERE ((expires_at IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: idx_api_keys_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_keys_is_active ON public.api_keys USING btree (is_active) WHERE (deleted_at IS NULL);


--
-- Name: idx_api_keys_last_used; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_keys_last_used ON public.api_keys USING btree (last_used_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_api_keys_owner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_keys_owner ON public.api_keys USING btree (owner_type, owner_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_api_keys_scopes; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_keys_scopes ON public.api_keys USING gin (scopes) WHERE ((scopes IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: idx_auth_api_keys_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_api_keys_expires ON public.api_keys USING btree (expires_at) WHERE ((expires_at IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: idx_auth_api_keys_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_api_keys_is_active ON public.api_keys USING btree (is_active) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_api_keys_last_used; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_api_keys_last_used ON public.api_keys USING btree (last_used_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_api_keys_owner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_api_keys_owner ON public.api_keys USING btree (owner_type, owner_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_api_keys_scopes; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_api_keys_scopes ON public.api_keys USING gin (scopes) WHERE (scopes IS NOT NULL);


--
-- Name: idx_auth_camcred_active_until; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_camcred_active_until ON public.camera_credentials USING btree (active_until) WHERE ((active_until IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: idx_auth_camcred_camera; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_camcred_camera ON public.camera_credentials USING btree (camera_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_camcred_last_used; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_camcred_last_used ON public.camera_credentials USING btree (last_used_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_camcred_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_camcred_status ON public.camera_credentials USING btree (status) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_cameras_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_cameras_key ON public.cameras USING btree (camera_key) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_cameras_last_seen; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_cameras_last_seen ON public.cameras USING btree (last_seen_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_cameras_metadata; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_cameras_metadata ON public.cameras USING gin (metadata) WHERE (metadata IS NOT NULL);


--
-- Name: idx_auth_cameras_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_cameras_partner ON public.cameras USING btree (partner_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_cameras_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_cameras_status ON public.cameras USING btree (status) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_ip_access_control_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_ip_access_control_active ON public.ip_access_control USING btree (is_active) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_ip_access_control_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_ip_access_control_ip ON public.ip_access_control USING btree (ip_address) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_ip_access_control_range; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_ip_access_control_range ON public.ip_access_control USING btree (ip_range) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_ip_access_control_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_ip_access_control_type ON public.ip_access_control USING btree (type) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_login_attempts_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_login_attempts_created ON public.login_attempts USING btree (created_at DESC);


--
-- Name: idx_auth_login_attempts_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_login_attempts_email ON public.login_attempts USING btree (email) WHERE (email IS NOT NULL);


--
-- Name: idx_auth_login_attempts_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_login_attempts_ip ON public.login_attempts USING btree (ip_address);


--
-- Name: idx_auth_login_attempts_risk; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_login_attempts_risk ON public.login_attempts USING btree (risk_score DESC);


--
-- Name: idx_auth_login_attempts_success; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_login_attempts_success ON public.login_attempts USING btree (success);


--
-- Name: idx_auth_login_attempts_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_login_attempts_user ON public.login_attempts USING btree (user_id) WHERE (user_id IS NOT NULL);


--
-- Name: idx_auth_permissions_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_permissions_category ON public.permissions USING btree (category) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_permissions_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_permissions_code ON public.permissions USING btree (code) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_permissions_system; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_permissions_system ON public.permissions USING btree (is_system_permission) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_revoked_tokens_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_revoked_tokens_expires ON public.revoked_tokens USING btree (expires_at) WHERE (expires_at IS NOT NULL);


--
-- Name: idx_auth_revoked_tokens_reason; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_revoked_tokens_reason ON public.revoked_tokens USING btree (reason);


--
-- Name: idx_auth_revoked_tokens_revoked_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_revoked_tokens_revoked_at ON public.revoked_tokens USING btree (revoked_at DESC);


--
-- Name: idx_auth_revoked_tokens_subject; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_revoked_tokens_subject ON public.revoked_tokens USING btree (subject_id, subject_type);


--
-- Name: idx_auth_role_permissions_granted_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_role_permissions_granted_by ON public.role_permissions USING btree (granted_by);


--
-- Name: idx_auth_roles_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_roles_code ON public.roles USING btree (code) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_roles_priority; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_roles_priority ON public.roles USING btree (priority) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_roles_system; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_roles_system ON public.roles USING btree (is_system_role) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_security_policies_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_security_policies_active ON public.security_policies USING btree (is_active) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_security_policies_config; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_security_policies_config ON public.security_policies USING gin (config);


--
-- Name: idx_auth_security_policies_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_security_policies_type ON public.security_policies USING btree (type) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_user_roles_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_user_roles_expires ON public.user_roles USING btree (expires_at) WHERE (expires_at IS NOT NULL);


--
-- Name: idx_auth_user_roles_granted_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_user_roles_granted_by ON public.user_roles USING btree (granted_by);


--
-- Name: idx_auth_user_sessions_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_user_sessions_expires ON public.user_sessions USING btree (expires_at) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_user_sessions_last_accessed; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_user_sessions_last_accessed ON public.user_sessions USING btree (last_accessed_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_user_sessions_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_user_sessions_token ON public.user_sessions USING btree (session_token_hash) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_user_sessions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_user_sessions_user ON public.user_sessions USING btree (user_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_users_email ON public.users USING btree (email) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_users_last_login; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_users_last_login ON public.users USING btree (last_login_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_users_locked; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_users_locked ON public.users USING btree (locked_until) WHERE ((locked_until IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: idx_auth_users_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_users_partner ON public.users USING btree (partner_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_auth_users_password_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_users_password_expires ON public.users USING btree (password_expires_at) WHERE ((password_expires_at IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: idx_auth_users_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_users_status ON public.users USING btree (status) WHERE (deleted_at IS NULL);


--
-- Name: api_keys trg_api_keys_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_api_keys_update BEFORE UPDATE ON public.api_keys FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: api_keys trg_auth_api_keys_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_api_keys_update BEFORE UPDATE ON public.api_keys FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: audit_logs trg_auth_audit_logs_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_audit_logs_update BEFORE UPDATE ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: camera_credentials trg_auth_camcred_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_camcred_update BEFORE UPDATE ON public.camera_credentials FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: cameras trg_auth_cameras_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_cameras_update BEFORE UPDATE ON public.cameras FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: ip_access_control trg_auth_ip_access_control_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_ip_access_control_update BEFORE UPDATE ON public.ip_access_control FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: permissions trg_auth_permissions_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_permissions_update BEFORE UPDATE ON public.permissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: revoked_tokens trg_auth_revoked_tokens_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_revoked_tokens_update BEFORE UPDATE ON public.revoked_tokens FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: roles trg_auth_roles_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_roles_update BEFORE UPDATE ON public.roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: security_policies trg_auth_security_policies_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_security_policies_update BEFORE UPDATE ON public.security_policies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: user_sessions trg_auth_user_sessions_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_user_sessions_update BEFORE UPDATE ON public.user_sessions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: users trg_auth_users_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auth_users_update BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: camera_credentials camera_credentials_camera_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.camera_credentials
    ADD CONSTRAINT camera_credentials_camera_id_fkey FOREIGN KEY (camera_id) REFERENCES public.cameras(id) ON DELETE CASCADE;


--
-- Name: login_attempts login_attempts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.login_attempts
    ADD CONSTRAINT login_attempts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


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
-- Name: user_roles user_roles_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE CASCADE;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_sessions user_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


-- =====================================================================
-- 시드 데이터 (Seed Data)
-- =====================================================================
-- 기본 사용자 역할, 권한, 시스템 설정
-- =====================================================================

-- 기본 사용자 역할 생성
INSERT INTO roles (name, description, is_system_role) VALUES 
('user', '일반 사용자', true),
('admin', '관리자', true),
('partner', '파트너', true),
('system', '시스템', true);

-- 기본 권한 생성
INSERT INTO permissions (name, description, is_system_permission) VALUES 
-- 사용자 권한
('user.read', '사용자 정보 조회', true),
('user.write', '사용자 정보 수정', true),
('user.delete', '사용자 삭제', true),

-- API 권한
('api.read', 'API 읽기 권한', true),
('api.write', 'API 쓰기 권한', true),
('api.admin', 'API 관리 권한', true),

-- 카메라 권한
('camera.read', '카메라 조회', true),
('camera.write', '카메라 제어', true),
('camera.admin', '카메라 관리', true),

-- 파트너 권한
('partner.read', '파트너 정보 조회', true),
('partner.write', '파트너 정보 수정', true),
('partner.admin', '파트너 관리', true);

-- 역할-권한 매핑
-- 일반 사용자: 기본 읽기 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'user' 
AND p.name IN ('user.read', 'api.read', 'camera.read');

-- 관리자: 모든 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'admin';

-- 파트너: 파트너 관련 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'partner' 
AND p.name IN ('partner.read', 'partner.write', 'camera.read', 'camera.write');

-- 시스템: 모든 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'system';

-- =====================================================================
-- 시드 데이터 확인 쿼리 (주석 처리)
-- =====================================================================
-- 다음 쿼리들을 실행하여 시드 데이터가 올바르게 생성되었는지 확인할 수 있습니다:

-- 생성된 역할 확인
-- SELECT id, name, description, is_system_role FROM roles ORDER BY name;

-- 생성된 권한 확인
-- SELECT id, name, description, is_system_permission FROM permissions ORDER BY name;

-- 역할별 권한 확인
-- SELECT r.name as role_name, p.name as permission_name
-- FROM roles r
-- JOIN role_permissions rp ON r.id = rp.role_id
-- JOIN permissions p ON rp.permission_id = p.id
-- ORDER BY r.name, p.name;

--
-- PostgreSQL database dump complete
--

\unrestrict D2Wrs7YKRK2zGcdiSRlRTCGelu9EdKYomRd8BabGfdN29dbsSdCkXa2KNIAukHA

