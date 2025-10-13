-- Fix remaining camelCase columns in partner_service and saga_service

\echo '🔧 Fixing remaining camelCase columns...'
\echo ''

-- ============================================================================
-- PARTNER SERVICE
-- ============================================================================
\c partner_service

\echo '📊 partner_service:'
\echo '  └─ partner_permissions table...'
ALTER TABLE partner.partner_permissions RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE partner.partner_permissions RENAME COLUMN "updatedAt" TO updated_at;
ALTER TABLE partner.partner_permissions RENAME COLUMN "deletedAt" TO deleted_at;
\echo '     ✅ 3 columns renamed'

\echo '  └─ partner_settings table...'
ALTER TABLE partner.partner_settings RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE partner.partner_settings RENAME COLUMN "updatedAt" TO updated_at;
ALTER TABLE partner.partner_settings RENAME COLUMN "deletedAt" TO deleted_at;
\echo '     ✅ 3 columns renamed'

\echo '  └─ partner_usage table...'
ALTER TABLE partner.partner_usage RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE partner.partner_usage RENAME COLUMN "updatedAt" TO updated_at;
ALTER TABLE partner.partner_usage RENAME COLUMN "deletedAt" TO deleted_at;
\echo '     ✅ 3 columns renamed'

-- ============================================================================
-- SAGA SERVICE
-- ============================================================================
\c saga_service

\echo ''
\echo '📊 saga_service:'
\echo '  └─ saga_states table...'
ALTER TABLE saga.saga_states RENAME COLUMN "sagaId" TO saga_id;
ALTER TABLE saga.saga_states RENAME COLUMN "currentStep" TO current_step;
ALTER TABLE saga.saga_states RENAME COLUMN "executedSteps" TO executed_steps;
ALTER TABLE saga.saga_states RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE saga.saga_states RENAME COLUMN "updatedAt" TO updated_at;
ALTER TABLE saga.saga_states RENAME COLUMN "deletedAt" TO deleted_at;
\echo '     ✅ 6 columns renamed'

\echo ''
\echo '✨ All camelCase columns fixed!'
\echo ''
\echo '📊 Summary:'
\echo '   - partner_service: 9 columns renamed (3 tables)'
\echo '   - saga_service: 6 columns renamed (1 table)'
\echo '   - Total: 15 columns'
\echo ''

