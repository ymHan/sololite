-- Saga Service Database Schema
-- This file contains the database schema for the saga service

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create saga_states table
CREATE TABLE IF NOT EXISTS saga_states (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    saga_id VARCHAR(255) UNIQUE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
    current_step INTEGER NOT NULL DEFAULT 0,
    data JSONB,
    executed_steps TEXT[] DEFAULT '{}',
    error TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_saga_states_saga_id ON saga_states(saga_id);
CREATE INDEX IF NOT EXISTS idx_saga_states_status ON saga_states(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_saga_states_created_at ON saga_states(created_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_saga_states_updated_at ON saga_states(updated_at) WHERE deleted_at IS NULL;

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_saga_states_updated_at 
    BEFORE UPDATE ON saga_states 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data (optional)
-- INSERT INTO saga_states (saga_id, status, current_step, data, executed_steps) VALUES
-- ('sample-saga-1', 'completed', 3, '{"userId": "123", "email": "test@example.com"}', ARRAY['validate', 'create', 'send-email']);

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON DATABASE saga_service TO postgres;
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;
