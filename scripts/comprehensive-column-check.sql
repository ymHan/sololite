-- Comprehensive check for all non-snake_case columns

\echo '🔍 COMPREHENSIVE COLUMN NAME CHECK'
\echo '=================================='
\echo ''

-- Auth Service
\c auth_service
\echo '📊 AUTH SERVICE (auth_service)'
\echo '------------------------------'
SELECT
    table_schema,
    table_name,
    column_name,
    CASE
        WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
        ELSE column_name
    END as suggested_name
FROM information_schema.columns
WHERE table_schema IN ('auth', 'security')
  AND column_name != CASE
      WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
      ELSE column_name
  END
ORDER BY table_schema, table_name, column_name;

-- Admin Service
\c admin_service
\echo ''
\echo '📊 ADMIN SERVICE (admin_service)'
\echo '--------------------------------'
SELECT
    table_schema,
    table_name,
    column_name,
    CASE
        WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
        ELSE column_name
    END as suggested_name
FROM information_schema.columns
WHERE table_schema = 'admin'
  AND column_name != CASE
      WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
      ELSE column_name
  END
ORDER BY table_name, column_name;

-- Camera Service
\c camera_service
\echo ''
\echo '📊 CAMERA SERVICE (camera_service)'
\echo '----------------------------------'
SELECT
    table_schema,
    table_name,
    column_name,
    CASE
        WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
        ELSE column_name
    END as suggested_name
FROM information_schema.columns
WHERE table_schema = 'camera'
  AND column_name != CASE
      WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
      ELSE column_name
  END
ORDER BY table_name, column_name;

-- Partner Service
\c partner_service
\echo ''
\echo '📊 PARTNER SERVICE (partner_service)'
\echo '------------------------------------'
SELECT
    table_schema,
    table_name,
    column_name,
    CASE
        WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
        ELSE column_name
    END as suggested_name
FROM information_schema.columns
WHERE table_schema = 'partner'
  AND column_name != CASE
      WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
      ELSE column_name
  END
ORDER BY table_name, column_name;

-- BullMQ Service
\c bullmq_service
\echo ''
\echo '📊 BULLMQ SERVICE (bullmq_service)'
\echo '----------------------------------'
SELECT
    table_schema,
    table_name,
    column_name,
    CASE
        WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
        ELSE column_name
    END as suggested_name
FROM information_schema.columns
WHERE table_schema = 'bullmq'
  AND column_name != CASE
      WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
      ELSE column_name
  END
ORDER BY table_name, column_name;

-- WZA Service
\c wza_service
\echo ''
\echo '📊 WZA SERVICE (wza_service)'
\echo '----------------------------'
SELECT
    table_schema,
    table_name,
    column_name,
    CASE
        WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
        ELSE column_name
    END as suggested_name
FROM information_schema.columns
WHERE table_schema = 'wza'
  AND column_name != CASE
      WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
      ELSE column_name
  END
ORDER BY table_name, column_name;

-- File Upload Service
\c file_upload_service
\echo ''
\echo '📊 FILE UPLOAD SERVICE (file_upload_service)'
\echo '--------------------------------------------'
SELECT
    table_schema,
    table_name,
    column_name,
    CASE
        WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
        ELSE column_name
    END as suggested_name
FROM information_schema.columns
WHERE table_schema = 'file_upload'
  AND column_name != CASE
      WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
      ELSE column_name
  END
ORDER BY table_name, column_name;

-- Saga Service
\c saga_service
\echo ''
\echo '📊 SAGA SERVICE (saga_service)'
\echo '------------------------------'
SELECT
    table_schema,
    table_name,
    column_name,
    CASE
        WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
        ELSE column_name
    END as suggested_name
FROM information_schema.columns
WHERE table_schema = 'saga'
  AND column_name != CASE
      WHEN column_name ~ '[A-Z]' THEN lower(regexp_replace(column_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
      ELSE column_name
  END
ORDER BY table_name, column_name;

\echo ''
\echo '✨ Comprehensive check complete!'

