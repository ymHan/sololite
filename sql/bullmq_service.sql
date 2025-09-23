-- =====================================================================
-- SoloLite BullMQ Service Database Schema
-- =====================================================================
-- 서비스: 백그라운드 작업 큐 관리
-- 역할: 작업 스케줄링, 큐 모니터링, 실패 처리, 작업 로그
-- 생성일: 2024-09-23
-- 버전: 1.0.0
-- =====================================================================

--
-- PostgreSQL database dump
--

\restrict hqkBgzhgz9JOCcqoUZxcuTljubAtXqH8m4noGz2i20kpL9JtyuvOZYAsNW7PBL2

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
-- Name: bullmq_service; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA bullmq_service;


--
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION btree_gist IS 'support for indexing common datatypes in GiST';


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
-- Name: job_metadata_job_type_enum; Type: TYPE; Schema: bullmq_service; Owner: -
--

CREATE TYPE bullmq_service.job_metadata_job_type_enum AS ENUM (
    'recording',
    'processing',
    'cleanup',
    'upload',
    'notification'
);


--
-- Name: recording_reservations_status_enum; Type: TYPE; Schema: bullmq_service; Owner: -
--

CREATE TYPE bullmq_service.recording_reservations_status_enum AS ENUM (
    'waiting',
    'queued',
    'recording',
    'processing',
    'completed',
    'failed',
    'cancelled'
);


--
-- Name: reservation_logs_status_enum; Type: TYPE; Schema: bullmq_service; Owner: -
--

CREATE TYPE bullmq_service.reservation_logs_status_enum AS ENUM (
    'waiting',
    'queued',
    'recording',
    'processing',
    'completed',
    'failed',
    'cancelled'
);


--
-- Name: reservation_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.reservation_status AS ENUM (
    'waiting',
    'queued',
    'processing',
    'completed',
    'failed',
    'cancelled'
);


--
-- Name: log_reservation_status_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.log_reservation_status_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  -- 상태가 변경되었을 때만 로그 삽입
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO reservation_logs (reservation_id, status, message, metadata)
    VALUES (
      NEW.id,
      NEW.status,
      CONCAT('Status changed from ', OLD.status, ' to ', NEW.status),
      jsonb_build_object('updated_by', NEW.updated_by, 'updated_at', CURRENT_TIMESTAMP)
    );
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
-- Name: update_daily_queue_statistics(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_daily_queue_statistics() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
  stat_date DATE := CURRENT_DATE;
BEGIN
  -- 해당 큐의 오늘 통계 업데이트
  INSERT INTO queue_statistics (
    queue_name, date, total_jobs, completed_jobs, failed_jobs, cancelled_jobs
  )
  VALUES (
    'recording', stat_date, 1, 
    CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
    CASE WHEN NEW.status = 'failed' THEN 1 ELSE 0 END,
    CASE WHEN NEW.status = 'cancelled' THEN 1 ELSE 0 END
  )
  ON CONFLICT (queue_name, date) 
  DO UPDATE SET
    total_jobs = queue_statistics.total_jobs + 1,
    completed_jobs = queue_statistics.completed_jobs + 
      CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
    failed_jobs = queue_statistics.failed_jobs + 
      CASE WHEN NEW.status = 'failed' THEN 1 ELSE 0 END,
    cancelled_jobs = queue_statistics.cancelled_jobs + 
      CASE WHEN NEW.status = 'cancelled' THEN 1 ELSE 0 END,
    updated_at = CURRENT_TIMESTAMP;
    
  RETURN NEW;
END;
$$;


--
-- Name: update_job_progress(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_job_progress() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  -- 작업 메타데이터의 진행률 업데이트
  IF NEW.job_id IS NOT NULL THEN
    UPDATE job_metadata 
    SET progress = CASE 
      WHEN NEW.status = 'waiting' THEN 0
      WHEN NEW.status = 'queued' THEN 10
      WHEN NEW.status = 'processing' THEN 50
      WHEN NEW.status = 'completed' THEN 100
      WHEN NEW.status = 'failed' THEN 0
      WHEN NEW.status = 'cancelled' THEN 0
      ELSE progress
    END,
    started_at = CASE 
      WHEN NEW.status = 'processing' AND OLD.status != 'processing' THEN CURRENT_TIMESTAMP
      ELSE started_at
    END,
    completed_at = CASE 
      WHEN NEW.status IN ('completed', 'failed', 'cancelled') AND OLD.status NOT IN ('completed', 'failed', 'cancelled') THEN CURRENT_TIMESTAMP
      ELSE completed_at
    END
    WHERE job_id = NEW.job_id;
  END IF;
  
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: channels; Type: TABLE; Schema: bullmq_service; Owner: -
--

CREATE TABLE bullmq_service.channels (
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
-- Name: job_metadata; Type: TABLE; Schema: bullmq_service; Owner: -
--

CREATE TABLE bullmq_service.job_metadata (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    job_id character varying(100) NOT NULL,
    reservation_id uuid NOT NULL,
    queue_name character varying(100) NOT NULL,
    job_type bullmq_service.job_metadata_job_type_enum DEFAULT 'recording'::bullmq_service.job_metadata_job_type_enum NOT NULL,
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
-- Name: queue_settings; Type: TABLE; Schema: bullmq_service; Owner: -
--

CREATE TABLE bullmq_service.queue_settings (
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
-- Name: queue_statistics; Type: TABLE; Schema: bullmq_service; Owner: -
--

CREATE TABLE bullmq_service.queue_statistics (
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
-- Name: recording_reservations; Type: TABLE; Schema: bullmq_service; Owner: -
--

CREATE TABLE bullmq_service.recording_reservations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    partner_id uuid NOT NULL,
    channel_key character varying(100) NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    job_id character varying(100),
    status bullmq_service.recording_reservations_status_enum DEFAULT 'waiting'::bullmq_service.recording_reservations_status_enum NOT NULL,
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
-- Name: reservation_logs; Type: TABLE; Schema: bullmq_service; Owner: -
--

CREATE TABLE bullmq_service.reservation_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    reservation_id uuid NOT NULL,
    status bullmq_service.reservation_logs_status_enum NOT NULL,
    message text,
    error_code character varying(50),
    metadata jsonb,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


--
-- Name: channels; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.channels (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    channel_key character varying(100) NOT NULL,
    name character varying(255) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE channels; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.channels IS '녹화 예약이 발생하는 채널(파트너 소속)';


--
-- Name: job_metadata; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_metadata (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_id character varying(100) NOT NULL,
    reservation_id uuid NOT NULL,
    queue_name character varying(100) NOT NULL,
    job_type character varying(50) DEFAULT 'recording'::character varying NOT NULL,
    priority integer DEFAULT 0 NOT NULL,
    delay_ms integer DEFAULT 0 NOT NULL,
    job_data jsonb DEFAULT '{}'::jsonb NOT NULL,
    progress integer DEFAULT 0 NOT NULL,
    result_data jsonb,
    error_data jsonb,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE job_metadata; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.job_metadata IS 'BullMQ 작업 메타데이터 및 확장 정보';


--
-- Name: queue_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.queue_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    queue_name character varying(100) NOT NULL,
    max_concurrency integer DEFAULT 1 NOT NULL,
    retry_attempts integer DEFAULT 3 NOT NULL,
    retry_delay_ms integer DEFAULT 2000 NOT NULL,
    remove_on_complete integer DEFAULT 100 NOT NULL,
    remove_on_fail integer DEFAULT 50 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE queue_settings; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.queue_settings IS 'BullMQ 큐별 설정 관리';


--
-- Name: queue_statistics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.queue_statistics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    queue_name character varying(100) NOT NULL,
    date date DEFAULT CURRENT_DATE NOT NULL,
    total_jobs integer DEFAULT 0 NOT NULL,
    completed_jobs integer DEFAULT 0 NOT NULL,
    failed_jobs integer DEFAULT 0 NOT NULL,
    cancelled_jobs integer DEFAULT 0 NOT NULL,
    avg_processing_time_ms integer DEFAULT 0 NOT NULL,
    max_processing_time_ms integer DEFAULT 0 NOT NULL,
    min_processing_time_ms integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: TABLE queue_statistics; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.queue_statistics IS '큐별 일일 통계 (성능 모니터링)';


--
-- Name: recording_reservations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recording_reservations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    channel_key character varying(100) NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    job_id character varying(100),
    status public.reservation_status DEFAULT 'waiting'::public.reservation_status NOT NULL,
    overlay_required boolean DEFAULT false NOT NULL,
    cancel_reason text,
    created_by uuid,
    created_by_type character varying(20),
    updated_by uuid,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_time_order CHECK ((start_time < end_time))
);


--
-- Name: TABLE recording_reservations; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.recording_reservations IS '녹화 예약(시작/종료/상태/오버레이)';


--
-- Name: reservation_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reservation_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    reservation_id uuid NOT NULL,
    status public.reservation_status NOT NULL,
    message text,
    error_code character varying(50),
    metadata jsonb,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: TABLE reservation_logs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.reservation_logs IS '예약 상태 변경 로그(이력 추적)';


--
-- Name: recording_reservations PK_324160b596857950958e6f483af; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.recording_reservations
    ADD CONSTRAINT "PK_324160b596857950958e6f483af" PRIMARY KEY (id);


--
-- Name: queue_settings PK_5a76adf1c7617fc5514f65826f4; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.queue_settings
    ADD CONSTRAINT "PK_5a76adf1c7617fc5514f65826f4" PRIMARY KEY (id);


--
-- Name: reservation_logs PK_74871dcf9ed2c7df8d0519d6645; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.reservation_logs
    ADD CONSTRAINT "PK_74871dcf9ed2c7df8d0519d6645" PRIMARY KEY (id);


--
-- Name: channels PK_bc603823f3f741359c2339389f9; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.channels
    ADD CONSTRAINT "PK_bc603823f3f741359c2339389f9" PRIMARY KEY (id);


--
-- Name: queue_statistics PK_c4e33069cddec1ee737a8c41b27; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.queue_statistics
    ADD CONSTRAINT "PK_c4e33069cddec1ee737a8c41b27" PRIMARY KEY (id);


--
-- Name: job_metadata PK_e4909c5a361015cc634b9dd3db4; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.job_metadata
    ADD CONSTRAINT "PK_e4909c5a361015cc634b9dd3db4" PRIMARY KEY (id);


--
-- Name: queue_settings UQ_f6cee40a6f70802e6a05d83c8cc; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.queue_settings
    ADD CONSTRAINT "UQ_f6cee40a6f70802e6a05d83c8cc" UNIQUE (queue_name);


--
-- Name: job_metadata UQ_f8d87287134645aa1035b7ab021; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.job_metadata
    ADD CONSTRAINT "UQ_f8d87287134645aa1035b7ab021" UNIQUE (job_id);


--
-- Name: channels UQ_fc17c26457c3c35b56ef41b89d4; Type: CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.channels
    ADD CONSTRAINT "UQ_fc17c26457c3c35b56ef41b89d4" UNIQUE (channel_key);


--
-- Name: channels channels_channel_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.channels
    ADD CONSTRAINT channels_channel_key_key UNIQUE (channel_key);


--
-- Name: channels channels_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.channels
    ADD CONSTRAINT channels_pkey PRIMARY KEY (id);


--
-- Name: job_metadata job_metadata_job_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_metadata
    ADD CONSTRAINT job_metadata_job_id_key UNIQUE (job_id);


--
-- Name: job_metadata job_metadata_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_metadata
    ADD CONSTRAINT job_metadata_pkey PRIMARY KEY (id);


--
-- Name: recording_reservations no_time_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_reservations
    ADD CONSTRAINT no_time_overlap EXCLUDE USING gist (channel_key WITH =, tstzrange(start_time, end_time) WITH &&);


--
-- Name: queue_settings queue_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.queue_settings
    ADD CONSTRAINT queue_settings_pkey PRIMARY KEY (id);


--
-- Name: queue_settings queue_settings_queue_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.queue_settings
    ADD CONSTRAINT queue_settings_queue_name_key UNIQUE (queue_name);


--
-- Name: queue_statistics queue_statistics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.queue_statistics
    ADD CONSTRAINT queue_statistics_pkey PRIMARY KEY (id);


--
-- Name: queue_statistics queue_statistics_queue_name_date_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.queue_statistics
    ADD CONSTRAINT queue_statistics_queue_name_date_key UNIQUE (queue_name, date);


--
-- Name: recording_reservations recording_reservations_channel_key_start_time_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_reservations
    ADD CONSTRAINT recording_reservations_channel_key_start_time_key UNIQUE (channel_key, start_time);


--
-- Name: recording_reservations recording_reservations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_reservations
    ADD CONSTRAINT recording_reservations_pkey PRIMARY KEY (id);


--
-- Name: reservation_logs reservation_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_logs
    ADD CONSTRAINT reservation_logs_pkey PRIMARY KEY (id);


--
-- Name: IDX_37e0b0893f778a55cff2ffc0bc; Type: INDEX; Schema: bullmq_service; Owner: -
--

CREATE INDEX "IDX_37e0b0893f778a55cff2ffc0bc" ON bullmq_service.channels USING btree (channel_key) WHERE (deleted_at IS NULL);


--
-- Name: IDX_b3ccddbda68157705c8c7f9921; Type: INDEX; Schema: bullmq_service; Owner: -
--

CREATE INDEX "IDX_b3ccddbda68157705c8c7f9921" ON bullmq_service.channels USING btree (partner_id) WHERE (deleted_at IS NULL);


--
-- Name: IDX_b982ee6c776207c7dd18347ffe; Type: INDEX; Schema: bullmq_service; Owner: -
--

CREATE UNIQUE INDEX "IDX_b982ee6c776207c7dd18347ffe" ON bullmq_service.queue_statistics USING btree (queue_name, date);


--
-- Name: idx_job_metadata_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_metadata_deleted ON public.job_metadata USING btree (deleted_at);


--
-- Name: idx_job_metadata_job_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_metadata_job_id ON public.job_metadata USING btree (job_id);


--
-- Name: idx_job_metadata_job_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_metadata_job_type ON public.job_metadata USING btree (job_type);


--
-- Name: idx_job_metadata_priority; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_metadata_priority ON public.job_metadata USING btree (priority DESC);


--
-- Name: idx_job_metadata_queue_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_metadata_queue_name ON public.job_metadata USING btree (queue_name);


--
-- Name: idx_job_metadata_reservation_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_metadata_reservation_id ON public.job_metadata USING btree (reservation_id);


--
-- Name: idx_queue_channels_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_channels_deleted ON public.channels USING btree (deleted_at);


--
-- Name: idx_queue_channels_partner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_channels_partner_id ON public.channels USING btree (partner_id);


--
-- Name: idx_queue_logs_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_logs_deleted ON public.reservation_logs USING btree (deleted_at);


--
-- Name: idx_queue_logs_reservation_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_logs_reservation_id ON public.reservation_logs USING btree (reservation_id);


--
-- Name: idx_queue_logs_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_logs_status ON public.reservation_logs USING btree (status);


--
-- Name: idx_queue_reservations_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_reservations_deleted ON public.recording_reservations USING btree (deleted_at);


--
-- Name: idx_queue_reservations_job_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_queue_reservations_job_id_unique ON public.recording_reservations USING btree (job_id) WHERE (job_id IS NOT NULL);


--
-- Name: idx_queue_reservations_partner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_reservations_partner_id ON public.recording_reservations USING btree (partner_id);


--
-- Name: idx_queue_reservations_partner_status_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_reservations_partner_status_time ON public.recording_reservations USING btree (partner_id, status, start_time DESC);


--
-- Name: idx_queue_reservations_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_reservations_status ON public.recording_reservations USING btree (status);


--
-- Name: idx_queue_reservations_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_reservations_time ON public.recording_reservations USING btree (start_time DESC, end_time DESC);


--
-- Name: idx_queue_settings_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_settings_deleted ON public.queue_settings USING btree (deleted_at);


--
-- Name: idx_queue_settings_queue_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_settings_queue_name ON public.queue_settings USING btree (queue_name);


--
-- Name: idx_queue_statistics_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_statistics_date ON public.queue_statistics USING btree (date DESC);


--
-- Name: idx_queue_statistics_queue_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_queue_statistics_queue_date ON public.queue_statistics USING btree (queue_name, date DESC);


--
-- Name: job_metadata trg_job_metadata_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_job_metadata_update BEFORE UPDATE ON public.job_metadata FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: channels trg_queue_channels_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_queue_channels_update BEFORE UPDATE ON public.channels FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: recording_reservations trg_queue_log_status_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_queue_log_status_change AFTER UPDATE ON public.recording_reservations FOR EACH ROW EXECUTE FUNCTION public.log_reservation_status_change();


--
-- Name: reservation_logs trg_queue_res_logs_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_queue_res_logs_update BEFORE UPDATE ON public.reservation_logs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: recording_reservations trg_queue_reservations_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_queue_reservations_update BEFORE UPDATE ON public.recording_reservations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: queue_settings trg_queue_settings_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_queue_settings_update BEFORE UPDATE ON public.queue_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: queue_statistics trg_queue_statistics_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_queue_statistics_update BEFORE UPDATE ON public.queue_statistics FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: recording_reservations trg_update_daily_stats; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_update_daily_stats AFTER UPDATE ON public.recording_reservations FOR EACH ROW EXECUTE FUNCTION public.update_daily_queue_statistics();


--
-- Name: recording_reservations trg_update_job_progress; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_update_job_progress AFTER UPDATE ON public.recording_reservations FOR EACH ROW EXECUTE FUNCTION public.update_job_progress();


--
-- Name: job_metadata FK_17fb806315ded42e634f3f849f8; Type: FK CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.job_metadata
    ADD CONSTRAINT "FK_17fb806315ded42e634f3f849f8" FOREIGN KEY (reservation_id) REFERENCES bullmq_service.recording_reservations(id);


--
-- Name: reservation_logs FK_4194cbece7719eaae50784de32e; Type: FK CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.reservation_logs
    ADD CONSTRAINT "FK_4194cbece7719eaae50784de32e" FOREIGN KEY (reservation_id) REFERENCES bullmq_service.recording_reservations(id);


--
-- Name: recording_reservations FK_e7abde43184ce081cc510851245; Type: FK CONSTRAINT; Schema: bullmq_service; Owner: -
--

ALTER TABLE ONLY bullmq_service.recording_reservations
    ADD CONSTRAINT "FK_e7abde43184ce081cc510851245" FOREIGN KEY (channel_key) REFERENCES bullmq_service.channels(channel_key);


--
-- Name: job_metadata fk_job_metadata_reservation_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_metadata
    ADD CONSTRAINT fk_job_metadata_reservation_id FOREIGN KEY (reservation_id) REFERENCES public.recording_reservations(id) ON DELETE CASCADE;


--
-- Name: recording_reservations fk_queue_reservations_channel_key; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_reservations
    ADD CONSTRAINT fk_queue_reservations_channel_key FOREIGN KEY (channel_key) REFERENCES public.channels(channel_key) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict hqkBgzhgz9JOCcqoUZxcuTljubAtXqH8m4noGz2i20kpL9JtyuvOZYAsNW7PBL2

