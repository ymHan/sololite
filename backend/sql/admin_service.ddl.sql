--
-- PostgreSQL database dump
--

\restrict cFlKjhkLyIIxhMmoU4cc3eTXMgogximqNf6pC6gLbP1QCb1U53Tq0BzxBUwkVUz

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
-- Name: admin; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA admin;


--
-- Name: audit; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA audit;


--
-- Name: security; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA security;


--
-- Name: system; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA system;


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
    NEW.updatedAt = CURRENT_TIMESTAMP;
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
-- Name: admin_roles; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.admin_roles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    adminid uuid NOT NULL,
    roleid uuid NOT NULL,
    assignedby uuid,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: admin_sessions; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.admin_sessions (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    adminid uuid NOT NULL,
    sessiontokenhash text NOT NULL,
    refreshtokenhash text,
    lastseenat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    expiresat timestamp with time zone NOT NULL,
    useragent text,
    useragenthash text,
    ipaddress inet,
    countrycode character varying(2),
    city character varying(100),
    ismobile boolean DEFAULT false,
    devicefingerprint text,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deletedat timestamp with time zone
);


--
-- Name: admin_users; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.admin_users (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    username character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    firstname character varying(100) NOT NULL,
    lastname character varying(100) NOT NULL,
    role character varying(20) DEFAULT 'VIEWER'::character varying,
    isactive boolean DEFAULT true,
    lastloginat timestamp with time zone,
    lastloginip character varying(45),
    permissions jsonb,
    createdby uuid,
    updatedby uuid,
    createdat timestamp with time zone DEFAULT now(),
    updatedat timestamp with time zone DEFAULT now(),
    deletedat timestamp with time zone,
    CONSTRAINT admin_users_role_check CHECK (((role)::text = ANY ((ARRAY['SUPER_ADMIN'::character varying, 'ADMIN'::character varying, 'MODERATOR'::character varying, 'VIEWER'::character varying])::text[])))
);


--
-- Name: admins; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.admins (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    email public.citext NOT NULL,
    displayname character varying(100) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    passwordhash text NOT NULL,
    passwordalgo character varying(32) DEFAULT 'bcrypt'::character varying,
    passwordupdatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    passwordexpiresat timestamp with time zone,
    lastloginat timestamp with time zone,
    lastloginip inet,
    mfasecret text,
    mfaenabled boolean DEFAULT false,
    failedloginattempts integer DEFAULT 0,
    lockeduntil timestamp with time zone,
    issuperadmin boolean DEFAULT false,
    createdby uuid,
    approvedby uuid,
    approvedat timestamp with time zone,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deletedat timestamp with time zone,
    CONSTRAINT admins_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'active'::character varying, 'inactive'::character varying, 'locked'::character varying, 'suspended'::character varying])::text[])))
);


--
-- Name: permissions; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.permissions (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    code character varying(128) NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    category character varying(64),
    issystempermission boolean DEFAULT false,
    createdby uuid,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deletedat timestamp with time zone
);


--
-- Name: role_permissions; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.role_permissions (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    roleid uuid NOT NULL,
    permissionid uuid NOT NULL,
    grantedby uuid,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: roles; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.roles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    code character varying(64) NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    issystemrole boolean DEFAULT false,
    priority integer DEFAULT 0,
    createdby uuid,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deletedat timestamp with time zone
);


--
-- Name: admin_audit_logs; Type: TABLE; Schema: audit; Owner: -
--

CREATE TABLE audit.admin_audit_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    userid uuid NOT NULL,
    username character varying(100) NOT NULL,
    action character varying(100) NOT NULL,
    resourcetype character varying(100) NOT NULL,
    resourceid uuid,
    oldvalues text,
    newvalues text,
    ipaddress character varying(45) NOT NULL,
    useragent text,
    description character varying(500),
    issuccess boolean DEFAULT false,
    errormessage text,
    createdat timestamp with time zone DEFAULT now(),
    updatedat timestamp with time zone DEFAULT now(),
    deletedat timestamp with time zone
);


--
-- Name: admin_api_keys; Type: TABLE; Schema: security; Owner: -
--

CREATE TABLE security.admin_api_keys (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    adminid uuid NOT NULL,
    name character varying(100) NOT NULL,
    apikeyhash text NOT NULL,
    apikeyprefix character varying(10) NOT NULL,
    scopes text[] DEFAULT '{}'::text[],
    expiresat timestamp with time zone,
    lastusedat timestamp with time zone,
    lastusedip inet,
    usagecount bigint DEFAULT 0,
    isactive boolean DEFAULT true,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deletedat timestamp with time zone
);


--
-- Name: admin_login_attempts; Type: TABLE; Schema: security; Owner: -
--

CREATE TABLE security.admin_login_attempts (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    adminid uuid,
    email public.citext,
    success boolean NOT NULL,
    result character varying(50) NOT NULL,
    ipaddress inet,
    useragent text,
    useragenthash text,
    countrycode character varying(2),
    city character varying(100),
    mfaattempted boolean DEFAULT false,
    mfasuccess boolean DEFAULT false,
    errorcode character varying(64),
    errormessage text,
    sessionid uuid,
    riskscore integer DEFAULT 0,
    isblocked boolean DEFAULT false,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deletedat timestamp with time zone,
    CONSTRAINT admin_login_attempts_result_check CHECK (((result)::text = ANY ((ARRAY['success'::character varying, 'invalid_credentials'::character varying, 'account_locked'::character varying, 'account_suspended'::character varying, 'mfa_required'::character varying, 'mfa_invalid'::character varying, 'rate_limited'::character varying, 'ip_blocked'::character varying, 'session_expired'::character varying])::text[])))
);


--
-- Name: ip_access_control; Type: TABLE; Schema: security; Owner: -
--

CREATE TABLE security.ip_access_control (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    ipaddress inet NOT NULL,
    iprange cidr,
    accesstype character varying(20) NOT NULL,
    reason text,
    expiresat timestamp with time zone,
    isactive boolean DEFAULT true,
    createdby uuid,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deletedat timestamp with time zone,
    CONSTRAINT ip_access_control_accesstype_check CHECK (((accesstype)::text = ANY ((ARRAY['whitelist'::character varying, 'blacklist'::character varying])::text[])))
);


--
-- Name: security_policies; Type: TABLE; Schema: security; Owner: -
--

CREATE TABLE security.security_policies (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    policytype character varying(64) NOT NULL,
    config jsonb DEFAULT '{}'::jsonb,
    isactive boolean DEFAULT true,
    createdby uuid,
    createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deletedat timestamp with time zone
);


--
-- Name: system_configs; Type: TABLE; Schema: system; Owner: -
--

CREATE TABLE system.system_configs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    configkey character varying(100) NOT NULL,
    category character varying(50) NOT NULL,
    configvalue text NOT NULL,
    description text,
    valuetype character varying(50) DEFAULT 'string'::character varying,
    isencrypted boolean DEFAULT false,
    isactive boolean DEFAULT true,
    version integer DEFAULT 1,
    updatedby uuid,
    createdat timestamp with time zone DEFAULT now(),
    updatedat timestamp with time zone DEFAULT now(),
    deletedat timestamp with time zone
);


--
-- Name: admin_roles admin_roles_adminid_roleid_key; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_roles
    ADD CONSTRAINT admin_roles_adminid_roleid_key UNIQUE (adminid, roleid);


--
-- Name: admin_roles admin_roles_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_roles
    ADD CONSTRAINT admin_roles_pkey PRIMARY KEY (id);


--
-- Name: admin_sessions admin_sessions_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_sessions
    ADD CONSTRAINT admin_sessions_pkey PRIMARY KEY (id);


--
-- Name: admin_users admin_users_email_key; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_users
    ADD CONSTRAINT admin_users_email_key UNIQUE (email);


--
-- Name: admin_users admin_users_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_users
    ADD CONSTRAINT admin_users_pkey PRIMARY KEY (id);


--
-- Name: admin_users admin_users_username_key; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_users
    ADD CONSTRAINT admin_users_username_key UNIQUE (username);


--
-- Name: admins admins_email_key; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admins
    ADD CONSTRAINT admins_email_key UNIQUE (email);


--
-- Name: admins admins_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admins
    ADD CONSTRAINT admins_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_code_key; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.permissions
    ADD CONSTRAINT permissions_code_key UNIQUE (code);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: role_permissions role_permissions_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY (id);


--
-- Name: role_permissions role_permissions_roleid_permissionid_key; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.role_permissions
    ADD CONSTRAINT role_permissions_roleid_permissionid_key UNIQUE (roleid, permissionid);


--
-- Name: roles roles_code_key; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.roles
    ADD CONSTRAINT roles_code_key UNIQUE (code);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: admin_audit_logs admin_audit_logs_pkey; Type: CONSTRAINT; Schema: audit; Owner: -
--

ALTER TABLE ONLY audit.admin_audit_logs
    ADD CONSTRAINT admin_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: admin_api_keys admin_api_keys_pkey; Type: CONSTRAINT; Schema: security; Owner: -
--

ALTER TABLE ONLY security.admin_api_keys
    ADD CONSTRAINT admin_api_keys_pkey PRIMARY KEY (id);


--
-- Name: admin_login_attempts admin_login_attempts_pkey; Type: CONSTRAINT; Schema: security; Owner: -
--

ALTER TABLE ONLY security.admin_login_attempts
    ADD CONSTRAINT admin_login_attempts_pkey PRIMARY KEY (id);


--
-- Name: ip_access_control ip_access_control_pkey; Type: CONSTRAINT; Schema: security; Owner: -
--

ALTER TABLE ONLY security.ip_access_control
    ADD CONSTRAINT ip_access_control_pkey PRIMARY KEY (id);


--
-- Name: security_policies security_policies_name_key; Type: CONSTRAINT; Schema: security; Owner: -
--

ALTER TABLE ONLY security.security_policies
    ADD CONSTRAINT security_policies_name_key UNIQUE (name);


--
-- Name: security_policies security_policies_pkey; Type: CONSTRAINT; Schema: security; Owner: -
--

ALTER TABLE ONLY security.security_policies
    ADD CONSTRAINT security_policies_pkey PRIMARY KEY (id);


--
-- Name: system_configs system_configs_configkey_key; Type: CONSTRAINT; Schema: system; Owner: -
--

ALTER TABLE ONLY system.system_configs
    ADD CONSTRAINT system_configs_configkey_key UNIQUE (configkey);


--
-- Name: system_configs system_configs_pkey; Type: CONSTRAINT; Schema: system; Owner: -
--

ALTER TABLE ONLY system.system_configs
    ADD CONSTRAINT system_configs_pkey PRIMARY KEY (id);


--
-- Name: idx_admin_sessions_admin; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admin_sessions_admin ON admin.admin_sessions USING btree (adminid);


--
-- Name: idx_admin_sessions_expiry; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admin_sessions_expiry ON admin.admin_sessions USING btree (expiresat);


--
-- Name: idx_admin_sessions_ip; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admin_sessions_ip ON admin.admin_sessions USING btree (ipaddress);


--
-- Name: idx_admin_users_email; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admin_users_email ON admin.admin_users USING btree (email);


--
-- Name: idx_admin_users_role; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admin_users_role ON admin.admin_users USING btree (role);


--
-- Name: idx_admin_users_username; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admin_users_username ON admin.admin_users USING btree (username);


--
-- Name: idx_admins_email; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admins_email ON admin.admins USING btree (email);


--
-- Name: idx_admins_last_login; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admins_last_login ON admin.admins USING btree (lastloginat);


--
-- Name: idx_admins_status; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_admins_status ON admin.admins USING btree (status);


--
-- Name: idx_permissions_category; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_permissions_category ON admin.permissions USING btree (category);


--
-- Name: idx_permissions_code; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_permissions_code ON admin.permissions USING btree (code);


--
-- Name: idx_roles_code; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_roles_code ON admin.roles USING btree (code);


--
-- Name: idx_roles_priority; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX idx_roles_priority ON admin.roles USING btree (priority);


--
-- Name: idx_admin_audit_logs_action; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_admin_audit_logs_action ON audit.admin_audit_logs USING btree (action);


--
-- Name: idx_admin_audit_logs_ip; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_admin_audit_logs_ip ON audit.admin_audit_logs USING btree (ipaddress);


--
-- Name: idx_admin_audit_logs_resource; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_admin_audit_logs_resource ON audit.admin_audit_logs USING btree (resourcetype, resourceid);


--
-- Name: idx_admin_audit_logs_user; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_admin_audit_logs_user ON audit.admin_audit_logs USING btree (userid);


--
-- Name: idx_admin_api_keys_active; Type: INDEX; Schema: security; Owner: -
--

CREATE INDEX idx_admin_api_keys_active ON security.admin_api_keys USING btree (isactive);


--
-- Name: idx_admin_api_keys_admin; Type: INDEX; Schema: security; Owner: -
--

CREATE INDEX idx_admin_api_keys_admin ON security.admin_api_keys USING btree (adminid);


--
-- Name: idx_admin_login_attempts_admin; Type: INDEX; Schema: security; Owner: -
--

CREATE INDEX idx_admin_login_attempts_admin ON security.admin_login_attempts USING btree (adminid);


--
-- Name: idx_admin_login_attempts_email; Type: INDEX; Schema: security; Owner: -
--

CREATE INDEX idx_admin_login_attempts_email ON security.admin_login_attempts USING btree (email);


--
-- Name: idx_admin_login_attempts_ip; Type: INDEX; Schema: security; Owner: -
--

CREATE INDEX idx_admin_login_attempts_ip ON security.admin_login_attempts USING btree (ipaddress);


--
-- Name: idx_admin_login_attempts_result; Type: INDEX; Schema: security; Owner: -
--

CREATE INDEX idx_admin_login_attempts_result ON security.admin_login_attempts USING btree (result);


--
-- Name: idx_ip_access_control_ip; Type: INDEX; Schema: security; Owner: -
--

CREATE INDEX idx_ip_access_control_ip ON security.ip_access_control USING btree (ipaddress);


--
-- Name: idx_ip_access_control_type; Type: INDEX; Schema: security; Owner: -
--

CREATE INDEX idx_ip_access_control_type ON security.ip_access_control USING btree (accesstype);


--
-- Name: idx_system_configs_category; Type: INDEX; Schema: system; Owner: -
--

CREATE INDEX idx_system_configs_category ON system.system_configs USING btree (category);


--
-- Name: idx_system_configs_key; Type: INDEX; Schema: system; Owner: -
--

CREATE INDEX idx_system_configs_key ON system.system_configs USING btree (configkey);


--
-- Name: admin_sessions trg_admin_sessions_updated; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER trg_admin_sessions_updated BEFORE UPDATE ON admin.admin_sessions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_users trg_admin_users_updated; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER trg_admin_users_updated BEFORE UPDATE ON admin.admin_users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admins trg_admins_updated; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER trg_admins_updated BEFORE UPDATE ON admin.admins FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: permissions trg_permissions_updated; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER trg_permissions_updated BEFORE UPDATE ON admin.permissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: roles trg_roles_updated; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER trg_roles_updated BEFORE UPDATE ON admin.roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_audit_logs trg_admin_audit_logs_updated; Type: TRIGGER; Schema: audit; Owner: -
--

CREATE TRIGGER trg_admin_audit_logs_updated BEFORE UPDATE ON audit.admin_audit_logs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_api_keys trg_admin_api_keys_updated; Type: TRIGGER; Schema: security; Owner: -
--

CREATE TRIGGER trg_admin_api_keys_updated BEFORE UPDATE ON security.admin_api_keys FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_login_attempts trg_admin_login_attempts_updated; Type: TRIGGER; Schema: security; Owner: -
--

CREATE TRIGGER trg_admin_login_attempts_updated BEFORE UPDATE ON security.admin_login_attempts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: ip_access_control trg_ip_access_control_updated; Type: TRIGGER; Schema: security; Owner: -
--

CREATE TRIGGER trg_ip_access_control_updated BEFORE UPDATE ON security.ip_access_control FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: security_policies trg_security_policies_updated; Type: TRIGGER; Schema: security; Owner: -
--

CREATE TRIGGER trg_security_policies_updated BEFORE UPDATE ON security.security_policies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: system_configs trg_system_configs_updated; Type: TRIGGER; Schema: system; Owner: -
--

CREATE TRIGGER trg_system_configs_updated BEFORE UPDATE ON system.system_configs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: admin_roles fk_admin_roles_admin; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_roles
    ADD CONSTRAINT fk_admin_roles_admin FOREIGN KEY (adminid) REFERENCES admin.admins(id) ON DELETE CASCADE;


--
-- Name: admin_roles fk_admin_roles_role; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_roles
    ADD CONSTRAINT fk_admin_roles_role FOREIGN KEY (roleid) REFERENCES admin.roles(id) ON DELETE CASCADE;


--
-- Name: admin_sessions fk_admin_sessions_admin; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admin_sessions
    ADD CONSTRAINT fk_admin_sessions_admin FOREIGN KEY (adminid) REFERENCES admin.admins(id) ON DELETE CASCADE;


--
-- Name: admins fk_admins_approved_by; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admins
    ADD CONSTRAINT fk_admins_approved_by FOREIGN KEY (approvedby) REFERENCES admin.admins(id);


--
-- Name: admins fk_admins_created_by; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.admins
    ADD CONSTRAINT fk_admins_created_by FOREIGN KEY (createdby) REFERENCES admin.admins(id);


--
-- Name: role_permissions fk_role_permissions_permission; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.role_permissions
    ADD CONSTRAINT fk_role_permissions_permission FOREIGN KEY (permissionid) REFERENCES admin.permissions(id) ON DELETE CASCADE;


--
-- Name: role_permissions fk_role_permissions_role; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.role_permissions
    ADD CONSTRAINT fk_role_permissions_role FOREIGN KEY (roleid) REFERENCES admin.roles(id) ON DELETE CASCADE;


--
-- Name: admin_api_keys fk_admin_api_keys_admin; Type: FK CONSTRAINT; Schema: security; Owner: -
--

ALTER TABLE ONLY security.admin_api_keys
    ADD CONSTRAINT fk_admin_api_keys_admin FOREIGN KEY (adminid) REFERENCES admin.admins(id) ON DELETE CASCADE;


--
-- Name: admin_login_attempts fk_admin_login_attempts_admin; Type: FK CONSTRAINT; Schema: security; Owner: -
--

ALTER TABLE ONLY security.admin_login_attempts
    ADD CONSTRAINT fk_admin_login_attempts_admin FOREIGN KEY (adminid) REFERENCES admin.admins(id);


--
-- PostgreSQL database dump complete
--

\unrestrict cFlKjhkLyIIxhMmoU4cc3eTXMgogximqNf6pC6gLbP1QCb1U53Tq0BzxBUwkVUz

