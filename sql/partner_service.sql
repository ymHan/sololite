-- =====================================================================
-- SoloLite Partner Service Database Schema
-- =====================================================================
-- 서비스: 파트너 관리 및 권한
-- 역할: 파트너 정보, 권한 관리, 사용량 추적, 감사 로그
-- 생성일: 2024-09-23
-- 버전: 1.0.0
-- =====================================================================

--
-- PostgreSQL database dump
--

\restrict qWjPEmd7JzLbBP7hc8dLmJdTBNfTCszWproPb4NXbsSkW4YhwpRj7Kzt9STVf4M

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
-- Name: partner_audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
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
    id uuid DEFAULT gen_random_uuid() NOT NULL,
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
    id uuid DEFAULT gen_random_uuid() NOT NULL,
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
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    month date NOT NULL,
    video_count integer DEFAULT 0 NOT NULL,
    storage_gb numeric(10,2) DEFAULT 0 NOT NULL,
    api_calls_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: partners; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partners (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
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
-- Name: saga_states PK_bb8657ba4180583da539f09196b; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saga_states
    ADD CONSTRAINT "PK_bb8657ba4180583da539f09196b" PRIMARY KEY (id);


--
-- Name: partner_usage UQ_0ff995465f214c9c4564a3ebd6e; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_usage
    ADD CONSTRAINT "UQ_0ff995465f214c9c4564a3ebd6e" UNIQUE (partner_id, month);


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
-- Name: saga_states UQ_e084e65f2ebc8f7f0cf3544dc9a; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saga_states
    ADD CONSTRAINT "UQ_e084e65f2ebc8f7f0cf3544dc9a" UNIQUE ("sagaId");


--
-- Name: partner_audit_logs partner_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_audit_logs
    ADD CONSTRAINT partner_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: partner_permissions partner_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_permissions
    ADD CONSTRAINT partner_permissions_pkey PRIMARY KEY (id);


--
-- Name: partner_settings partner_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_settings
    ADD CONSTRAINT partner_settings_pkey PRIMARY KEY (id);


--
-- Name: partner_usage partner_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_usage
    ADD CONSTRAINT partner_usage_pkey PRIMARY KEY (id);


--
-- Name: partners partners_api_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partners
    ADD CONSTRAINT partners_api_key_key UNIQUE (api_key);


--
-- Name: partners partners_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partners
    ADD CONSTRAINT partners_pkey PRIMARY KEY (id);


--
-- Name: IDX_0686b547c6026f3827ec6d3965; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0686b547c6026f3827ec6d3965" ON public.partner_usage USING btree (partner_id);


--
-- Name: IDX_0ff995465f214c9c4564a3ebd6; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0ff995465f214c9c4564a3ebd6" ON public.partner_usage USING btree (partner_id, month);


--
-- Name: IDX_1c1f773901119f0163eab016fb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_1c1f773901119f0163eab016fb" ON public.saga_states USING btree ("createdAt");


--
-- Name: IDX_29439f7b31c04e304b8c0bd604; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_29439f7b31c04e304b8c0bd604" ON public.partner_permissions USING btree (deleted_at);


--
-- Name: IDX_2a978e936b5f229d258051af0c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_2a978e936b5f229d258051af0c" ON public.partner_settings USING btree (setting_key);


--
-- Name: IDX_3e50997c039c3f590e4daa2a2f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_3e50997c039c3f590e4daa2a2f" ON public.partner_permissions USING btree (permission_key);


--
-- Name: IDX_3eafe348c5434a06b3d7be6bc4; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_3eafe348c5434a06b3d7be6bc4" ON public.partners USING btree (api_key);


--
-- Name: IDX_43e166de56d428d545402567fd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_43e166de56d428d545402567fd" ON public.partner_settings USING btree (partner_id);


--
-- Name: IDX_477b366b19609b695cee1dc1f8; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_477b366b19609b695cee1dc1f8" ON public.partners USING btree (is_active);


--
-- Name: IDX_8462149656680b5d6fe9e2b85f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8462149656680b5d6fe9e2b85f" ON public.partner_audit_logs USING btree (actor_id);


--
-- Name: IDX_90d1ccd6669cfa699e7c57cb1c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_90d1ccd6669cfa699e7c57cb1c" ON public.partner_audit_logs USING btree (action);


--
-- Name: IDX_aef9f2234ddd53b69b736ff553; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_aef9f2234ddd53b69b736ff553" ON public.partner_audit_logs USING btree (partner_id);


--
-- Name: IDX_bfa1bc0d67abe58ef38c2b3e88; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_bfa1bc0d67abe58ef38c2b3e88" ON public.partner_settings USING btree (deleted_at);


--
-- Name: IDX_c707d2bbf2290a58023d4f9b16; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c707d2bbf2290a58023d4f9b16" ON public.saga_states USING btree (status);


--
-- Name: IDX_cfff33b48bf9512b35dbe2d371; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_cfff33b48bf9512b35dbe2d371" ON public.partner_usage USING btree (month);


--
-- Name: IDX_da803e51053e8c7d58ff91dbcc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_da803e51053e8c7d58ff91dbcc" ON public.partner_permissions USING btree (partner_id);


--
-- Name: IDX_db615263e974dd022b60004d6b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_db615263e974dd022b60004d6b" ON public.partner_permissions USING btree (is_granted);


--
-- Name: IDX_e084e65f2ebc8f7f0cf3544dc9; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_e084e65f2ebc8f7f0cf3544dc9" ON public.saga_states USING btree ("sagaId");


--
-- Name: IDX_ec69676dff88319d7bba17fbd3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ec69676dff88319d7bba17fbd3" ON public.partner_audit_logs USING btree (created_at);


--
-- Name: partner_permissions trg_partner_permissions_update_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_partner_permissions_update_timestamp BEFORE UPDATE ON public.partner_permissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: partner_settings trg_partner_settings_update_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_partner_settings_update_timestamp BEFORE UPDATE ON public.partner_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: partner_usage trg_partner_usage_update_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_partner_usage_update_timestamp BEFORE UPDATE ON public.partner_usage FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: partners trg_partners_update_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_partners_update_timestamp BEFORE UPDATE ON public.partners FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: partner_usage FK_0686b547c6026f3827ec6d39655; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_usage
    ADD CONSTRAINT "FK_0686b547c6026f3827ec6d39655" FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


--
-- Name: partner_settings FK_43e166de56d428d545402567fd7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_settings
    ADD CONSTRAINT "FK_43e166de56d428d545402567fd7" FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


--
-- Name: partner_audit_logs FK_aef9f2234ddd53b69b736ff5535; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_audit_logs
    ADD CONSTRAINT "FK_aef9f2234ddd53b69b736ff5535" FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


--
-- Name: partner_permissions FK_da803e51053e8c7d58ff91dbcc6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_permissions
    ADD CONSTRAINT "FK_da803e51053e8c7d58ff91dbcc6" FOREIGN KEY (partner_id) REFERENCES public.partners(id) ON DELETE CASCADE;


-- =====================================================================
-- 시드 데이터 (Seed Data)
-- =====================================================================
-- 기본 파트너 계정, 권한, 설정
-- =====================================================================

-- 시스템 파트너 계정 생성
INSERT INTO partners (
    name,
    email,
    contact_person,
    phone,
    company_name,
    business_type,
    status,
    commission_rate,
    api_access_enabled,
    max_cameras,
    max_streams
) VALUES 
(
    'System Partner',
    'system@aisportstv.co.kr',
    '시스템 관리자',
    '+82-2-1234-5678',
    'AI Sports TV',
    'system',
    'active',
    0.0,
    true,
    999,
    999
),
(
    'Default Partner',
    'partner@aisportstv.co.kr',
    '파트너 관리자',
    '+82-2-1234-5679',
    'Default Partner Company',
    'media',
    'active',
    0.15,
    true,
    10,
    20
);

-- 기본 파트너 권한 생성
INSERT INTO partner_permissions (name, description) VALUES 
('camera.read', '카메라 조회'),
('camera.write', '카메라 제어'),
('camera.admin', '카메라 관리'),
('stream.read', '스트림 조회'),
('stream.write', '스트림 제어'),
('stream.admin', '스트림 관리'),
('partner.read', '파트너 정보 조회'),
('partner.write', '파트너 정보 수정'),
('analytics.read', '분석 데이터 조회'),
('reports.read', '리포트 조회');

-- 기본 파트너 설정
INSERT INTO partner_settings (partner_id, setting_key, setting_value, description) VALUES 
-- 시스템 파트너 설정
((SELECT id FROM partners WHERE email = 'system@aisportstv.co.kr'), 'max_cameras', '999', '최대 카메라 수'),
((SELECT id FROM partners WHERE email = 'system@aisportstv.co.kr'), 'max_streams', '999', '최대 스트림 수'),
((SELECT id FROM partners WHERE email = 'system@aisportstv.co.kr'), 'api_rate_limit', '10000', 'API 요청 제한'),
((SELECT id FROM partners WHERE email = 'system@aisportstv.co.kr'), 'recording_enabled', 'true', '녹화 기능 활성화'),

-- 기본 파트너 설정
((SELECT id FROM partners WHERE email = 'partner@aisportstv.co.kr'), 'max_cameras', '10', '최대 카메라 수'),
((SELECT id FROM partners WHERE email = 'partner@aisportstv.co.kr'), 'max_streams', '20', '최대 스트림 수'),
((SELECT id FROM partners WHERE email = 'partner@aisportstv.co.kr'), 'api_rate_limit', '1000', 'API 요청 제한'),
((SELECT id FROM partners WHERE email = 'partner@aisportstv.co.kr'), 'recording_enabled', 'true', '녹화 기능 활성화');

-- =====================================================================
-- 시드 데이터 확인 쿼리 (주석 처리)
-- =====================================================================
-- 다음 쿼리들을 실행하여 시드 데이터가 올바르게 생성되었는지 확인할 수 있습니다:

-- 생성된 파트너 확인
-- SELECT id, name, email, status, commission_rate FROM partners ORDER BY created_at;

-- 파트너별 설정 확인
-- SELECT p.name, ps.setting_key, ps.setting_value
-- FROM partners p
-- JOIN partner_settings ps ON p.id = ps.partner_id
-- ORDER BY p.name, ps.setting_key;

--
-- PostgreSQL database dump complete
--

\unrestrict qWjPEmd7JzLbBP7hc8dLmJdTBNfTCszWproPb4NXbsSkW4YhwpRj7Kzt9STVf4M

