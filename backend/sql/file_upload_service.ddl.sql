--
-- PostgreSQL database dump
--

\restrict ObfVXtfeQMh6dGIAT1ouKJaecGpQMI0WQMEHE63dB1DwPQGLmNZHi2bX5S18Fdk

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
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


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
    action character varying(20) NOT NULL,
    metadata jsonb,
    "fileId" uuid NOT NULL,
    "userId" uuid,
    "userName" character varying(100),
    "ipAddress" character varying(45) NOT NULL,
    "userAgent" text,
    "requestHeaders" jsonb,
    "statusCode" integer,
    "responseTime" integer,
    "errorMessage" text,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: file_metadata; Type: TABLE; Schema: files; Owner: -
--

CREATE TABLE files.file_metadata (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    extension character varying(10) NOT NULL,
    size bigint NOT NULL,
    hash character varying(32),
    status character varying(20) DEFAULT 'uploading'::character varying NOT NULL,
    description text,
    tags text[] DEFAULT '{}'::text[] NOT NULL,
    metadata jsonb,
    "originalName" character varying(255) NOT NULL,
    "storedName" character varying(255) NOT NULL,
    "mimeType" character varying(100) NOT NULL,
    "fileType" character varying(50) NOT NULL,
    "filePath" character varying(500) NOT NULL,
    "fileUrl" character varying(500) NOT NULL,
    "uploadedBy" uuid,
    "expiresAt" timestamp without time zone,
    "downloadCount" integer DEFAULT 0 NOT NULL,
    "lastAccessedAt" timestamp without time zone,
    "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: file_access_logs file_access_logs_pkey; Type: CONSTRAINT; Schema: audit; Owner: -
--

ALTER TABLE ONLY audit.file_access_logs
    ADD CONSTRAINT file_access_logs_pkey PRIMARY KEY (id);


--
-- Name: file_metadata UQ_7f3f3bf1567d324ed85d740ecb2; Type: CONSTRAINT; Schema: files; Owner: -
--

ALTER TABLE ONLY files.file_metadata
    ADD CONSTRAINT "UQ_7f3f3bf1567d324ed85d740ecb2" UNIQUE ("storedName");


--
-- Name: file_metadata file_metadata_pkey; Type: CONSTRAINT; Schema: files; Owner: -
--

ALTER TABLE ONLY files.file_metadata
    ADD CONSTRAINT file_metadata_pkey PRIMARY KEY (id);


--
-- Name: IDX_15a8fd8f69715e6f56f6604153; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX "IDX_15a8fd8f69715e6f56f6604153" ON audit.file_access_logs USING btree ("ipAddress", "createdAt");


--
-- Name: IDX_451dfc7d6d634887a303f68977; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX "IDX_451dfc7d6d634887a303f68977" ON audit.file_access_logs USING btree ("fileId", action, "createdAt");


--
-- Name: IDX_6668d43dc12f8d38b5d0e3bf4a; Type: INDEX; Schema: audit; Owner: -
--

CREATE INDEX "IDX_6668d43dc12f8d38b5d0e3bf4a" ON audit.file_access_logs USING btree ("userId", "createdAt");


--
-- Name: IDX_185e428a67b7eb85478f15ebe3; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX "IDX_185e428a67b7eb85478f15ebe3" ON files.file_metadata USING btree (status, "createdAt");


--
-- Name: IDX_65ccda0bec652d5025140ed7f2; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX "IDX_65ccda0bec652d5025140ed7f2" ON files.file_metadata USING btree ("fileType", "createdAt");


--
-- Name: IDX_997c201e555dbaebb24de1a82c; Type: INDEX; Schema: files; Owner: -
--

CREATE INDEX "IDX_997c201e555dbaebb24de1a82c" ON files.file_metadata USING btree ("originalName", "uploadedBy");


--
-- Name: file_metadata update_file_metadata_updated_at; Type: TRIGGER; Schema: files; Owner: -
--

CREATE TRIGGER update_file_metadata_updated_at BEFORE UPDATE ON files.file_metadata FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: file_access_logs FK_ad13d3331b71944494b111951e3; Type: FK CONSTRAINT; Schema: audit; Owner: -
--

ALTER TABLE ONLY audit.file_access_logs
    ADD CONSTRAINT "FK_ad13d3331b71944494b111951e3" FOREIGN KEY ("fileId") REFERENCES files.file_metadata(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict ObfVXtfeQMh6dGIAT1ouKJaecGpQMI0WQMEHE63dB1DwPQGLmNZHi2bX5S18Fdk

