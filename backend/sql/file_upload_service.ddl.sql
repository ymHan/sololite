--
-- PostgreSQL database dump
--

\restrict BtDOsOxEOwTQhik6mcTKi2fyfhBrNxmysuFuvSU4TXqtQnoSQ3PsXPvPhWkSgjf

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
-- Name: files; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA files;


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
-- Name: file_access_logs; Type: TABLE; Schema: audit; Owner: -
--

CREATE TABLE audit.file_access_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    file_id uuid NOT NULL,
    user_id uuid,
    user_name character varying(100),
    action character varying(20) NOT NULL,
    ip_address character varying(45) NOT NULL,
    user_agent text,
    request_headers jsonb,
    status_code integer,
    response_time integer,
    error_message text,
    metadata jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_file_access_logs_action CHECK (((action)::text = ANY ((ARRAY['view'::character varying, 'download'::character varying, 'delete'::character varying, 'update'::character varying, 'upload'::character varying])::text[])))
);


--
-- Name: TABLE file_access_logs; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON TABLE audit.file_access_logs IS '파일에 대한 접근 기록을 저장하는 테이블';


--
-- Name: COLUMN file_access_logs.file_id; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.file_id IS '파일 ID (외래키)';


--
-- Name: COLUMN file_access_logs.user_id; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.user_id IS '접근한 사용자 ID';


--
-- Name: COLUMN file_access_logs.user_name; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.user_name IS '접근한 사용자명';


--
-- Name: COLUMN file_access_logs.action; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.action IS '접근 액션 (view, download, delete, update, upload)';


--
-- Name: COLUMN file_access_logs.ip_address; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.ip_address IS 'IP 주소';


--
-- Name: COLUMN file_access_logs.user_agent; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.user_agent IS 'User Agent';


--
-- Name: COLUMN file_access_logs.request_headers; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.request_headers IS '요청 헤더 (JSON)';


--
-- Name: COLUMN file_access_logs.status_code; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.status_code IS '응답 상태 코드';


--
-- Name: COLUMN file_access_logs.response_time; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.response_time IS '응답 시간 (밀리초)';


--
-- Name: COLUMN file_access_logs.error_message; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.error_message IS '에러 메시지 (실패 시)';


--
-- Name: COLUMN file_access_logs.metadata; Type: COMMENT; Schema: audit; Owner: -
--

COMMENT ON COLUMN audit.file_access_logs.metadata IS '추가 메타데이터';


--
-- Name: file_metadata; Type: TABLE; Schema: files; Owner: -
--

CREATE TABLE files.file_metadata (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    original_name character varying(255) NOT NULL,
    stored_name character varying(255) NOT NULL,
    extension character varying(10) NOT NULL,
    mime_type character varying(100) NOT NULL,
    size bigint NOT NULL,
    file_type character varying(50) NOT NULL,
    file_path character varying(500) NOT NULL,
    file_url character varying(500) NOT NULL,
    hash character varying(32),
    uploaded_by uuid,
    status character varying(20) DEFAULT 'uploading'::character varying NOT NULL,
    description text,
    tags text[] DEFAULT '{}'::text[] NOT NULL,
    metadata jsonb,
    expires_at timestamp without time zone,
    download_count integer DEFAULT 0 NOT NULL,
    last_accessed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_file_metadata_status CHECK (((status)::text = ANY ((ARRAY['uploading'::character varying, 'completed'::character varying, 'failed'::character varying, 'deleted'::character varying])::text[])))
);


--
-- Name: TABLE file_metadata; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON TABLE files.file_metadata IS '업로드된 파일의 메타데이터 정보를 저장하는 테이블';


--
-- Name: COLUMN file_metadata.original_name; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.original_name IS '원본 파일명';


--
-- Name: COLUMN file_metadata.stored_name; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.stored_name IS '저장된 파일명 (UUID 기반)';


--
-- Name: COLUMN file_metadata.extension; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.extension IS '파일 확장자';


--
-- Name: COLUMN file_metadata.mime_type; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.mime_type IS 'MIME 타입';


--
-- Name: COLUMN file_metadata.size; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.size IS '파일 크기 (바이트)';


--
-- Name: COLUMN file_metadata.file_type; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.file_type IS '파일 타입 (image, video, document, archive, etc.)';


--
-- Name: COLUMN file_metadata.file_path; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.file_path IS '파일 저장 경로';


--
-- Name: COLUMN file_metadata.file_url; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.file_url IS '파일 URL (접근 가능한 URL)';


--
-- Name: COLUMN file_metadata.hash; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.hash IS '파일 해시 (MD5)';


--
-- Name: COLUMN file_metadata.uploaded_by; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.uploaded_by IS '업로드한 사용자 ID';


--
-- Name: COLUMN file_metadata.status; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.status IS '파일 상태 (uploading, completed, failed, deleted)';


--
-- Name: COLUMN file_metadata.description; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.description IS '파일 설명';


--
-- Name: COLUMN file_metadata.tags; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.tags IS '태그 (검색용)';


--
-- Name: COLUMN file_metadata.metadata; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.metadata IS '메타데이터 (JSON 형태의 추가 정보)';


--
-- Name: COLUMN file_metadata.expires_at; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.expires_at IS '만료일 (선택적)';


--
-- Name: COLUMN file_metadata.download_count; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.download_count IS '다운로드 횟수';


--
-- Name: COLUMN file_metadata.last_accessed_at; Type: COMMENT; Schema: files; Owner: -
--

COMMENT ON COLUMN files.file_metadata.last_accessed_at IS '마지막 접근 시간';


--
-- Name: file_access_logs file_access_logs_pkey; Type: CONSTRAINT; Schema: audit; Owner: -
--

ALTER TABLE ONLY audit.file_access_logs
    ADD CONSTRAINT file_access_logs_pkey PRIMARY KEY (id);


--
-- Name: file_metadata file_metadata_pkey; Type: CONSTRAINT; Schema: files; Owner: -
--

ALTER TABLE ONLY files.file_metadata
    ADD CONSTRAINT file_metadata_pkey PRIMARY KEY (id);


--
-- Name: file_metadata file_metadata_stored_name_key; Type: CONSTRAINT; Schema: files; Owner: -
--

ALTER TABLE ONLY files.file_metadata
    ADD CONSTRAINT file_metadata_stored_name_key UNIQUE (stored_name);


--
-- Name: idx_file_access_logs_action; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_file_access_logs_action ON audit.file_access_logs USING btree (action);


--
-- Name: idx_file_access_logs_created_at; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_file_access_logs_created_at ON audit.file_access_logs USING btree (created_at);


--
-- Name: idx_file_access_logs_file_id_action_created_at; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_file_access_logs_file_id_action_created_at ON audit.file_access_logs USING btree (file_id, action, created_at);


--
-- Name: idx_file_access_logs_ip_address_created_at; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_file_access_logs_ip_address_created_at ON audit.file_access_logs USING btree (ip_address, created_at);


--
-- Name: idx_file_access_logs_user_id_created_at; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX idx_file_access_logs_user_id_created_at ON audit.file_access_logs USING btree (user_id, created_at);


--
-- Name: idx_file_metadata_expires_at; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX idx_file_metadata_expires_at ON files.file_metadata USING btree (expires_at);


--
-- Name: idx_file_metadata_file_type_created_at; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX idx_file_metadata_file_type_created_at ON files.file_metadata USING btree (file_type, created_at);


--
-- Name: idx_file_metadata_hash; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX idx_file_metadata_hash ON files.file_metadata USING btree (hash);


--
-- Name: idx_file_metadata_original_name_uploaded_by; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX idx_file_metadata_original_name_uploaded_by ON files.file_metadata USING btree (original_name, uploaded_by);


--
-- Name: idx_file_metadata_status_created_at; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX idx_file_metadata_status_created_at ON files.file_metadata USING btree (status, created_at);


--
-- Name: idx_file_metadata_stored_name; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX idx_file_metadata_stored_name ON files.file_metadata USING btree (stored_name);


--
-- Name: idx_file_metadata_uploaded_by; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX idx_file_metadata_uploaded_by ON files.file_metadata USING btree (uploaded_by);


--
-- Name: file_metadata update_file_metadata_updated_at; Type: TRIGGER; Schema: files; Owner: -
--

CREATE TRIGGER update_file_metadata_updated_at BEFORE UPDATE ON files.file_metadata FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: file_access_logs fk_file_access_logs_file_id; Type: FK CONSTRAINT; Schema: audit; Owner: -
--

ALTER TABLE ONLY audit.file_access_logs
    ADD CONSTRAINT fk_file_access_logs_file_id FOREIGN KEY (file_id) REFERENCES files.file_metadata(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict BtDOsOxEOwTQhik6mcTKi2fyfhBrNxmysuFuvSU4TXqtQnoSQ3PsXPvPhWkSgjf

