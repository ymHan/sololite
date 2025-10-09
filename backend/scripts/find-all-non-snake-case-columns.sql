-- Find all non-snake_case columns across all databases

CREATE OR REPLACE FUNCTION check_column_naming(target_db TEXT, target_schema TEXT)
RETURNS TABLE(
    database_name TEXT,
    schema_name TEXT,
    table_name TEXT,
    column_name TEXT,
    suggested_name TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        target_db::TEXT,
        c.table_schema::TEXT,
        c.table_name::TEXT,
        c.column_name::TEXT,
        lower(regexp_replace(c.column_name, '([a-z])([A-Z])', '\1_\2', 'g'))::TEXT as suggested_name
    FROM information_schema.columns c
    WHERE c.table_schema = target_schema
      -- Find columns that are NOT in snake_case format
      AND (
          c.column_name ~ '[A-Z]'  -- Contains uppercase
          OR c.column_name ~ '[a-z][a-z][A-Z]' -- camelCase pattern
          OR (c.column_name ~ '^[a-z]+[a-z]$' AND length(c.column_name) > 3 AND c.column_name NOT LIKE '%\_%') -- no underscores but likely compound word
      )
      AND c.column_name != lower(regexp_replace(c.column_name, '([a-z])([A-Z])', '\1_\2', 'g'))
    ORDER BY c.table_name, c.column_name;
END;
$$ LANGUAGE plpgsql;

\echo '🔍 Checking all databases for non-snake_case columns...'
\echo ''

-- Auth Service
\c auth_service
\echo '📊 auth_service:'
SELECT * FROM check_column_naming('auth_service', 'auth');
SELECT * FROM check_column_naming('auth_service', 'security');

-- Admin Service
\c admin_service
\echo ''
\echo '📊 admin_service:'
SELECT * FROM check_column_naming('admin_service', 'admin');

-- Camera Service
\c camera_service
\echo ''
\echo '📊 camera_service:'
SELECT * FROM check_column_naming('camera_service', 'camera');

-- Partner Service
\c partner_service
\echo ''
\echo '📊 partner_service:'
SELECT * FROM check_column_naming('partner_service', 'partner');

-- BullMQ Service
\c bullmq_service
\echo ''
\echo '📊 bullmq_service:'
SELECT * FROM check_column_naming('bullmq_service', 'bullmq');

-- WZA Service
\c wza_service
\echo ''
\echo '📊 wza_service:'
SELECT * FROM check_column_naming('wza_service', 'wza');

-- File Upload Service
\c file_upload_service
\echo ''
\echo '📊 file_upload_service:'
SELECT * FROM check_column_naming('file_upload_service', 'file_upload');

-- Saga Service
\c saga_service
\echo ''
\echo '📊 saga_service:'
SELECT * FROM check_column_naming('saga_service', 'saga');

\echo ''
\echo '✨ Check complete!'

