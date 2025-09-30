--
-- PostgreSQL database dump
--

\restrict zYLawAqzVx1ceC2vXlHk0ibCfqbeq5HAfLCOnUHLwRfEjXu8Kh72bp0S75JbKaS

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
-- Name: audit; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA audit;


--
-- Name: partner; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA partner;


--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS '';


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
-- Name: increment_partner_usage(uuid, integer, numeric, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.increment_partner_usage(partner_id_param uuid, video_count_inc integer DEFAULT 0, storage_gb_inc numeric DEFAULT 0, api_calls_inc integer DEFAULT 0) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
  INSERT INTO partner_usage (partner_id, month, video_count, storage_gb, api_calls_count)
  VALUES (
    partner_id_param,
    DATE_TRUNC('month', CURRENT_DATE),
    video_count_inc,
    storage_gb_inc,
    api_calls_inc
  )
  ON CONFLICT (partner_id, month)
  DO UPDATE SET
    video_count = partner_usage.video_count + EXCLUDED.video_count,
    storage_gb = partner_usage.storage_gb + EXCLUDED.storage_gb,
    api_calls_count = partner_usage.api_calls_count + EXCLUDED.api_calls_count,
    updated_at = CURRENT_TIMESTAMP;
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
  -- UPDATE 발생 시 updated_at 필드 자동 갱신
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;


--
-- Name: validate_partner_api_key(character); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_partner_api_key(api_key_param character) RETURNS TABLE(partner_id uuid, partner_name character varying, is_active boolean, api_key_expires_at timestamp with time zone)
    LANGUAGE plpgsql
    AS $$
BEGIN
  RETURN QUERY
  SELECT p.id, p.name, p.is_active, p.api_key_expires_at
  FROM partners p
  WHERE p.api_key = api_key_param
    AND p.deleted_at IS NULL
    AND p.is_active = TRUE
    AND (p.api_key_expires_at IS NULL OR p.api_key_expires_at > CURRENT_TIMESTAMP);
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: partner_audit_logs; Type: TABLE; Schema: audit; Owner: -
--

CREATE TABLE audit.partner_audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    action character varying(100) NOT NULL,
    actor_id uuid,
    old_values jsonb,
    new_values jsonb,
    ip_address inet,
    user_agent text,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: partner_permissions; Type: TABLE; Schema: partner; Owner: -
--

CREATE TABLE partner.partner_permissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    permission_key character varying(100) NOT NULL,
    is_granted boolean DEFAULT true NOT NULL,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: partner_settings; Type: TABLE; Schema: partner; Owner: -
--

CREATE TABLE partner.partner_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    setting_key character varying(100) NOT NULL,
    setting_value jsonb,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: partner_usage; Type: TABLE; Schema: partner; Owner: -
--

CREATE TABLE partner.partner_usage (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    month date NOT NULL,
    video_count integer DEFAULT 0 NOT NULL,
    storage_gb numeric(10,2) DEFAULT 0 NOT NULL,
    api_calls_count integer DEFAULT 0 NOT NULL,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: partners; Type: TABLE; Schema: partner; Owner: -
--

CREATE TABLE partner.partners (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    api_key character(64) NOT NULL,
    api_key_expires_at timestamp with time zone,
    is_active boolean DEFAULT true NOT NULL,
    created_by uuid,
    updated_by uuid,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
    "deletedAt" timestamp without time zone
);


--
-- Name: partner_audit_logs partner_audit_logs_pkey; Type: CONSTRAINT; Schema: audit; Owner: -
--

ALTER TABLE ONLY audit.partner_audit_logs
    ADD CONSTRAINT partner_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: partner_usage UQ_0ff995465f214c9c4564a3ebd6e; Type: CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_usage
    ADD CONSTRAINT "UQ_0ff995465f214c9c4564a3ebd6e" UNIQUE (partner_id, month);


--
-- Name: partner_permissions UQ_9e2921918e4657121d588ef0738; Type: CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_permissions
    ADD CONSTRAINT "UQ_9e2921918e4657121d588ef0738" UNIQUE (partner_id, permission_key);


--
-- Name: partner_settings UQ_bb3ab9faf806cfc9efed31c021f; Type: CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_settings
    ADD CONSTRAINT "UQ_bb3ab9faf806cfc9efed31c021f" UNIQUE (partner_id, setting_key);


--
-- Name: partner_permissions partner_permissions_pkey; Type: CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_permissions
    ADD CONSTRAINT partner_permissions_pkey PRIMARY KEY (id);


--
-- Name: partner_settings partner_settings_pkey; Type: CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_settings
    ADD CONSTRAINT partner_settings_pkey PRIMARY KEY (id);


--
-- Name: partner_usage partner_usage_pkey; Type: CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_usage
    ADD CONSTRAINT partner_usage_pkey PRIMARY KEY (id);


--
-- Name: partners partners_api_key_key; Type: CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partners
    ADD CONSTRAINT partners_api_key_key UNIQUE (api_key);


--
-- Name: partners partners_pkey; Type: CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partners
    ADD CONSTRAINT partners_pkey PRIMARY KEY (id);


--
-- Name: IDX_8462149656680b5d6fe9e2b85f; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX "IDX_8462149656680b5d6fe9e2b85f" ON audit.partner_audit_logs USING btree (actor_id);


--
-- Name: IDX_90d1ccd6669cfa699e7c57cb1c; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX "IDX_90d1ccd6669cfa699e7c57cb1c" ON audit.partner_audit_logs USING btree (action);


--
-- Name: IDX_aef9f2234ddd53b69b736ff553; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX "IDX_aef9f2234ddd53b69b736ff553" ON audit.partner_audit_logs USING btree (partner_id);


--
-- Name: IDX_d58a7cc76363e70db0814c6d9f; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX "IDX_d58a7cc76363e70db0814c6d9f" ON audit.partner_audit_logs USING btree ("createdAt");


--
-- Name: IDX_0686b547c6026f3827ec6d3965; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_0686b547c6026f3827ec6d3965" ON partner.partner_usage USING btree (partner_id);


--
-- Name: IDX_0ff995465f214c9c4564a3ebd6; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_0ff995465f214c9c4564a3ebd6" ON partner.partner_usage USING btree (partner_id, month);


--
-- Name: IDX_27505e6d634c216d4b7f6371ab; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_27505e6d634c216d4b7f6371ab" ON partner.partner_permissions USING btree ("deletedAt");


--
-- Name: IDX_2a978e936b5f229d258051af0c; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_2a978e936b5f229d258051af0c" ON partner.partner_settings USING btree (setting_key);


--
-- Name: IDX_3e50997c039c3f590e4daa2a2f; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_3e50997c039c3f590e4daa2a2f" ON partner.partner_permissions USING btree (permission_key);


--
-- Name: IDX_3eafe348c5434a06b3d7be6bc4; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_3eafe348c5434a06b3d7be6bc4" ON partner.partners USING btree (api_key);


--
-- Name: IDX_43e166de56d428d545402567fd; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_43e166de56d428d545402567fd" ON partner.partner_settings USING btree (partner_id);


--
-- Name: IDX_477b366b19609b695cee1dc1f8; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_477b366b19609b695cee1dc1f8" ON partner.partners USING btree (is_active);


--
-- Name: IDX_9cbed12d9341e804fafc70b5ee; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_9cbed12d9341e804fafc70b5ee" ON partner.partner_settings USING btree ("deletedAt");


--
-- Name: IDX_cfff33b48bf9512b35dbe2d371; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_cfff33b48bf9512b35dbe2d371" ON partner.partner_usage USING btree (month);


--
-- Name: IDX_da803e51053e8c7d58ff91dbcc; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_da803e51053e8c7d58ff91dbcc" ON partner.partner_permissions USING btree (partner_id);


--
-- Name: IDX_db615263e974dd022b60004d6b; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX "IDX_db615263e974dd022b60004d6b" ON partner.partner_permissions USING btree (is_granted);


--
-- Name: idx_partner_usage_month; Type: INDEX; Schema: partner; Owner: -
--

CREATE INDEX idx_partner_usage_month ON partner.partner_usage USING btree (month);


--
-- Name: partner_permissions trg_partner_permissions_update_timestamp; Type: TRIGGER; Schema: partner; Owner: -
--

CREATE TRIGGER trg_partner_permissions_update_timestamp BEFORE UPDATE ON partner.partner_permissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: partner_settings trg_partner_settings_update_timestamp; Type: TRIGGER; Schema: partner; Owner: -
--

CREATE TRIGGER trg_partner_settings_update_timestamp BEFORE UPDATE ON partner.partner_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: partner_usage trg_partner_usage_update_timestamp; Type: TRIGGER; Schema: partner; Owner: -
--

CREATE TRIGGER trg_partner_usage_update_timestamp BEFORE UPDATE ON partner.partner_usage FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: partners trg_partners_update_timestamp; Type: TRIGGER; Schema: partner; Owner: -
--

CREATE TRIGGER trg_partners_update_timestamp BEFORE UPDATE ON partner.partners FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: partner_audit_logs FK_aef9f2234ddd53b69b736ff5535; Type: FK CONSTRAINT; Schema: audit; Owner: -
--

ALTER TABLE ONLY audit.partner_audit_logs
    ADD CONSTRAINT "FK_aef9f2234ddd53b69b736ff5535" FOREIGN KEY (partner_id) REFERENCES partner.partners(id) ON DELETE CASCADE;


--
-- Name: partner_usage FK_0686b547c6026f3827ec6d39655; Type: FK CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_usage
    ADD CONSTRAINT "FK_0686b547c6026f3827ec6d39655" FOREIGN KEY (partner_id) REFERENCES partner.partners(id) ON DELETE CASCADE;


--
-- Name: partner_settings FK_43e166de56d428d545402567fd7; Type: FK CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_settings
    ADD CONSTRAINT "FK_43e166de56d428d545402567fd7" FOREIGN KEY (partner_id) REFERENCES partner.partners(id) ON DELETE CASCADE;


--
-- Name: partner_permissions FK_da803e51053e8c7d58ff91dbcc6; Type: FK CONSTRAINT; Schema: partner; Owner: -
--

ALTER TABLE ONLY partner.partner_permissions
    ADD CONSTRAINT "FK_da803e51053e8c7d58ff91dbcc6" FOREIGN KEY (partner_id) REFERENCES partner.partners(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict zYLawAqzVx1ceC2vXlHk0ibCfqbeq5HAfLCOnUHLwRfEjXu8Kh72bp0S75JbKaS

