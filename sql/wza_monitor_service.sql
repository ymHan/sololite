-- WZA Monitor Service Database Schema
-- PostgreSQL Database Schema for Wowza Monitoring Service

-- Create schema
CREATE SCHEMA IF NOT EXISTS wza_monitor_service;

-- Set search path
SET search_path TO wza_monitor_service, public;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================================
-- Enums
-- =====================================================================

-- Server Status Enum
CREATE TYPE server_status_enum AS ENUM (
  'online',
  'offline', 
  'maintenance',
  'error'
);

-- Stream Status Enum
CREATE TYPE stream_status_enum AS ENUM (
  'active',
  'inactive',
  'error',
  'buffering'
);

-- Metric Type Enum
CREATE TYPE metric_type_enum AS ENUM (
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

-- Alert Level Enum
CREATE TYPE alert_level_enum AS ENUM (
  'info',
  'warning',
  'error',
  'critical'
);

-- =====================================================================
-- Tables
-- =====================================================================

-- Wowza Servers Table
CREATE TABLE wowza_servers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  host VARCHAR(255) NOT NULL,
  port INTEGER NOT NULL,
  username VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  status server_status_enum DEFAULT 'offline',
  version VARCHAR(100),
  description TEXT,
  location VARCHAR(255),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

-- Streams Table
CREATE TABLE streams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  server_id UUID NOT NULL REFERENCES wowza_servers(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  application_name VARCHAR(255) NOT NULL,
  stream_name VARCHAR(255) NOT NULL,
  status stream_status_enum DEFAULT 'inactive',
  source_url VARCHAR(500),
  destination_url VARCHAR(500),
  bitrate INTEGER,
  framerate INTEGER,
  resolution VARCHAR(50),
  codec VARCHAR(50),
  connections INTEGER DEFAULT 0,
  bandwidth DECIMAL(10,2) DEFAULT 0,
  is_recording BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

-- Metrics Table
CREATE TABLE metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  server_id UUID REFERENCES wowza_servers(id) ON DELETE CASCADE,
  stream_id UUID REFERENCES streams(id) ON DELETE CASCADE,
  type metric_type_enum NOT NULL,
  value DECIMAL(10,4) NOT NULL,
  unit VARCHAR(50),
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Alerts Table
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  server_id UUID REFERENCES wowza_servers(id) ON DELETE CASCADE,
  stream_id UUID REFERENCES streams(id) ON DELETE CASCADE,
  level alert_level_enum NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  metric_type VARCHAR(100),
  threshold_value DECIMAL(10,4),
  actual_value DECIMAL(10,4),
  is_resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Server Health Table
CREATE TABLE server_health (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  server_id UUID NOT NULL REFERENCES wowza_servers(id) ON DELETE CASCADE,
  status server_status_enum NOT NULL,
  cpu_usage DECIMAL(5,2) DEFAULT 0,
  memory_usage DECIMAL(5,2) DEFAULT 0,
  disk_usage DECIMAL(5,2) DEFAULT 0,
  network_in INTEGER DEFAULT 0,
  network_out INTEGER DEFAULT 0,
  active_connections INTEGER DEFAULT 0,
  response_time DECIMAL(8,3) DEFAULT 0,
  last_check TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Stream Health Table
CREATE TABLE stream_health (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stream_id UUID NOT NULL REFERENCES streams(id) ON DELETE CASCADE,
  status stream_status_enum NOT NULL,
  bitrate DECIMAL(10,2) DEFAULT 0,
  framerate DECIMAL(8,2) DEFAULT 0,
  dropped_frames INTEGER DEFAULT 0,
  latency DECIMAL(8,3) DEFAULT 0,
  connections INTEGER DEFAULT 0,
  bandwidth DECIMAL(10,2) DEFAULT 0,
  last_check TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Monitoring Config Table
CREATE TABLE monitoring_configs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  server_id UUID NOT NULL REFERENCES wowza_servers(id) ON DELETE CASCADE,
  check_interval INTEGER DEFAULT 60,
  cpu_threshold DECIMAL(5,2) DEFAULT 80,
  memory_threshold DECIMAL(5,2) DEFAULT 80,
  disk_threshold DECIMAL(5,2) DEFAULT 90,
  bandwidth_threshold DECIMAL(10,2) DEFAULT 1000,
  latency_threshold DECIMAL(8,3) DEFAULT 1000,
  enable_alerts BOOLEAN DEFAULT true,
  alert_email VARCHAR(255),
  alert_webhook VARCHAR(500),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================================
-- Indexes
-- =====================================================================

-- Wowza Servers Indexes
CREATE INDEX idx_wowza_servers_status ON wowza_servers(status);
CREATE INDEX idx_wowza_servers_is_active ON wowza_servers(is_active);
CREATE INDEX idx_wowza_servers_created_at ON wowza_servers(created_at);

-- Streams Indexes
CREATE INDEX idx_streams_server_id ON streams(server_id);
CREATE INDEX idx_streams_status ON streams(status);
CREATE INDEX idx_streams_created_at ON streams(created_at);

-- Metrics Indexes
CREATE INDEX idx_metrics_server_id ON metrics(server_id);
CREATE INDEX idx_metrics_stream_id ON metrics(stream_id);
CREATE INDEX idx_metrics_type ON metrics(type);
CREATE INDEX idx_metrics_timestamp ON metrics(timestamp);
CREATE INDEX idx_metrics_created_at ON metrics(created_at);

-- Alerts Indexes
CREATE INDEX idx_alerts_server_id ON alerts(server_id);
CREATE INDEX idx_alerts_stream_id ON alerts(stream_id);
CREATE INDEX idx_alerts_level ON alerts(level);
CREATE INDEX idx_alerts_is_resolved ON alerts(is_resolved);
CREATE INDEX idx_alerts_created_at ON alerts(created_at);

-- Server Health Indexes
CREATE INDEX idx_server_health_server_id ON server_health(server_id);
CREATE INDEX idx_server_health_status ON server_health(status);
CREATE INDEX idx_server_health_last_check ON server_health(last_check);
CREATE INDEX idx_server_health_created_at ON server_health(created_at);

-- Stream Health Indexes
CREATE INDEX idx_stream_health_stream_id ON stream_health(stream_id);
CREATE INDEX idx_stream_health_status ON stream_health(status);
CREATE INDEX idx_stream_health_last_check ON stream_health(last_check);
CREATE INDEX idx_stream_health_created_at ON stream_health(created_at);

-- Monitoring Config Indexes
CREATE INDEX idx_monitoring_configs_server_id ON monitoring_configs(server_id);
CREATE INDEX idx_monitoring_configs_created_at ON monitoring_configs(created_at);

-- =====================================================================
-- Comments
-- =====================================================================

COMMENT ON SCHEMA wza_monitor_service IS 'WZA Monitor Service Database Schema';
COMMENT ON TABLE wowza_servers IS 'Wowza streaming servers configuration and status';
COMMENT ON TABLE streams IS 'Stream configurations and status';
COMMENT ON TABLE metrics IS 'Performance metrics collected from servers and streams';
COMMENT ON TABLE alerts IS 'Monitoring alerts and notifications';
COMMENT ON TABLE server_health IS 'Server health monitoring data';
COMMENT ON TABLE stream_health IS 'Stream health monitoring data';
COMMENT ON TABLE monitoring_configs IS 'Monitoring configuration settings';

-- =====================================================================
-- Sample Data (Optional)
-- =====================================================================

-- Insert sample monitoring config
INSERT INTO monitoring_configs (
  server_id,
  check_interval,
  cpu_threshold,
  memory_threshold,
  disk_threshold,
  bandwidth_threshold,
  latency_threshold,
  enable_alerts,
  alert_email
) VALUES (
  uuid_generate_v4(), -- This will be updated when a real server is added
  60,
  80.00,
  80.00,
  90.00,
  1000.00,
  1000.000,
  true,
  'admin@example.com'
);

-- =====================================================================
-- Cleanup (for development)
-- =====================================================================

-- Uncomment the following lines to drop the schema (use with caution!)
-- DROP SCHEMA IF EXISTS wza_monitor_service CASCADE;
