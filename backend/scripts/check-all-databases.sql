-- Check all databases for camelCase columns

\echo '🔍 Checking all databases for camelCase columns...'
\echo ''

-- Auth Service
\c auth_service
\echo '📊 auth_service:'
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema IN ('auth', 'security')
  AND column_name ~ '[A-Z]'
  AND column_name !~ '^[A-Z]'
ORDER BY table_name, column_name;

-- Admin Service
\c admin_service
\echo ''
\echo '📊 admin_service:'
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema = 'admin'
  AND column_name ~ '[A-Z]'
  AND column_name !~ '^[A-Z]'
ORDER BY table_name, column_name;

-- Camera Service
\c camera_service
\echo ''
\echo '📊 camera_service:'
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema = 'camera'
  AND column_name ~ '[A-Z]'
  AND column_name !~ '^[A-Z]'
ORDER BY table_name, column_name;

-- Partner Service
\c partner_service
\echo ''
\echo '📊 partner_service:'
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema = 'partner'
  AND column_name ~ '[A-Z]'
  AND column_name !~ '^[A-Z]'
ORDER BY table_name, column_name;

-- BullMQ Service
\c bullmq_service
\echo ''
\echo '📊 bullmq_service:'
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema = 'bullmq'
  AND column_name ~ '[A-Z]'
  AND column_name !~ '^[A-Z]'
ORDER BY table_name, column_name;

-- WZA Monitor Service
\c wza_service
\echo ''
\echo '📊 wza_service:'
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema = 'wza'
  AND column_name ~ '[A-Z]'
  AND column_name !~ '^[A-Z]'
ORDER BY table_name, column_name;

-- File Upload Service
\c file_upload_service
\echo ''
\echo '📊 file_upload_service:'
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema = 'file_upload'
  AND column_name ~ '[A-Z]'
  AND column_name !~ '^[A-Z]'
ORDER BY table_name, column_name;

-- Saga Service
\c saga_service
\echo ''
\echo '📊 saga_service:'
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema = 'saga'
  AND column_name ~ '[A-Z]'
  AND column_name !~ '^[A-Z]'
ORDER BY table_name, column_name;

\echo ''
\echo '✨ Check complete!'

