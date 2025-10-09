-- ============================================================================
-- COMPREHENSIVE COLUMN RENAME: ALL DATABASES
-- ============================================================================
-- Generated automatically from all-columns.txt
-- This script renames all non-snake_case columns to proper snake_case
-- ============================================================================

\echo '🚀 Starting comprehensive column rename...'
\echo ''

-- ============================================================================
-- ADMIN SERVICE
-- ============================================================================
\c admin_service

\echo '📊 admin_service...'

\echo '  └─ admin.admin_roles...'
ALTER TABLE admin.admin_roles RENAME COLUMN adminid TO admin_id;
ALTER TABLE admin.admin_roles RENAME COLUMN roleid TO role_id;
ALTER TABLE admin.admin_roles RENAME COLUMN assignedby TO assigned_by;
ALTER TABLE admin.admin_roles RENAME COLUMN createdat TO created_at;
\echo '     ✅ 4 column(s) renamed'

\echo '  └─ admin.admin_sessions...'
ALTER TABLE admin.admin_sessions RENAME COLUMN adminid TO admin_id;
ALTER TABLE admin.admin_sessions RENAME COLUMN sessiontokenhash TO session_token_hash;
ALTER TABLE admin.admin_sessions RENAME COLUMN refreshtokenhash TO refresh_token_hash;
ALTER TABLE admin.admin_sessions RENAME COLUMN lastseenat TO last_seen_at;
ALTER TABLE admin.admin_sessions RENAME COLUMN expiresat TO expires_at;
ALTER TABLE admin.admin_sessions RENAME COLUMN useragent TO user_agent;
ALTER TABLE admin.admin_sessions RENAME COLUMN useragenthash TO user_agent_hash;
ALTER TABLE admin.admin_sessions RENAME COLUMN ipaddress TO ip_address;
ALTER TABLE admin.admin_sessions RENAME COLUMN countrycode TO country_code;
ALTER TABLE admin.admin_sessions RENAME COLUMN ismobile TO is_mobile;
ALTER TABLE admin.admin_sessions RENAME COLUMN devicefingerprint TO device_fingerprint;
ALTER TABLE admin.admin_sessions RENAME COLUMN createdat TO created_at;
ALTER TABLE admin.admin_sessions RENAME COLUMN updatedat TO updated_at;
ALTER TABLE admin.admin_sessions RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 14 column(s) renamed'

\echo '  └─ admin.admins...'
ALTER TABLE admin.admins RENAME COLUMN displayname TO display_name;
ALTER TABLE admin.admins RENAME COLUMN passwordhash TO password_hash;
ALTER TABLE admin.admins RENAME COLUMN passwordalgo TO password_algo;
ALTER TABLE admin.admins RENAME COLUMN passwordupdatedat TO updated_at;
ALTER TABLE admin.admins RENAME COLUMN passwordexpiresat TO expires_at;
ALTER TABLE admin.admins RENAME COLUMN lastloginat TO last_login_at;
ALTER TABLE admin.admins RENAME COLUMN lastloginip TO last_login_ip;
ALTER TABLE admin.admins RENAME COLUMN mfasecret TO mfa_secret;
ALTER TABLE admin.admins RENAME COLUMN mfaenabled TO mfa_enabled;
ALTER TABLE admin.admins RENAME COLUMN failedloginattempts TO failed_login_attempts;
ALTER TABLE admin.admins RENAME COLUMN lockeduntil TO locked_until;
ALTER TABLE admin.admins RENAME COLUMN issuperadmin TO is_super_admin;
ALTER TABLE admin.admins RENAME COLUMN createdby TO created_by;
ALTER TABLE admin.admins RENAME COLUMN approvedby TO approved_by;
ALTER TABLE admin.admins RENAME COLUMN approvedat TO approved_at;
ALTER TABLE admin.admins RENAME COLUMN createdat TO created_at;
ALTER TABLE admin.admins RENAME COLUMN updatedat TO updated_at;
ALTER TABLE admin.admins RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 18 column(s) renamed'

\echo '  └─ admin.permissions...'
ALTER TABLE admin.permissions RENAME COLUMN issystempermission TO is_system_permission;
ALTER TABLE admin.permissions RENAME COLUMN createdby TO created_by;
ALTER TABLE admin.permissions RENAME COLUMN createdat TO created_at;
ALTER TABLE admin.permissions RENAME COLUMN updatedat TO updated_at;
ALTER TABLE admin.permissions RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 5 column(s) renamed'

\echo '  └─ admin.role_permissions...'
ALTER TABLE admin.role_permissions RENAME COLUMN roleid TO role_id;
ALTER TABLE admin.role_permissions RENAME COLUMN permissionid TO permission_id;
ALTER TABLE admin.role_permissions RENAME COLUMN grantedby TO granted_by;
ALTER TABLE admin.role_permissions RENAME COLUMN createdat TO created_at;
\echo '     ✅ 4 column(s) renamed'

\echo '  └─ admin.roles...'
ALTER TABLE admin.roles RENAME COLUMN issystemrole TO is_system_role;
ALTER TABLE admin.roles RENAME COLUMN createdby TO created_by;
ALTER TABLE admin.roles RENAME COLUMN createdat TO created_at;
ALTER TABLE admin.roles RENAME COLUMN updatedat TO updated_at;
ALTER TABLE admin.roles RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 5 column(s) renamed'

\echo '  └─ audit.admin_audit_logs...'
ALTER TABLE audit.admin_audit_logs RENAME COLUMN userid TO user_id;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN resourcetype TO resource_type;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN resourceid TO resource_id;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN oldvalues TO old_values;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN newvalues TO new_values;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN ipaddress TO ip_address;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN useragent TO user_agent;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN issuccess TO is_success;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN errormessage TO error_message;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN createdat TO created_at;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN updatedat TO updated_at;
ALTER TABLE audit.admin_audit_logs RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 12 column(s) renamed'

\echo '  └─ security.admin_api_keys...'
ALTER TABLE security.admin_api_keys RENAME COLUMN adminid TO admin_id;
ALTER TABLE security.admin_api_keys RENAME COLUMN apikeyhash TO api_key_hash;
ALTER TABLE security.admin_api_keys RENAME COLUMN apikeyprefix TO api_key_prefix;
ALTER TABLE security.admin_api_keys RENAME COLUMN expiresat TO expires_at;
ALTER TABLE security.admin_api_keys RENAME COLUMN lastusedat TO last_used_at;
ALTER TABLE security.admin_api_keys RENAME COLUMN lastusedip TO last_used_ip;
ALTER TABLE security.admin_api_keys RENAME COLUMN usagecount TO usage_count;
ALTER TABLE security.admin_api_keys RENAME COLUMN isactive TO is_active;
ALTER TABLE security.admin_api_keys RENAME COLUMN createdat TO created_at;
ALTER TABLE security.admin_api_keys RENAME COLUMN updatedat TO updated_at;
ALTER TABLE security.admin_api_keys RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 11 column(s) renamed'

\echo '  └─ security.admin_login_attempts...'
ALTER TABLE security.admin_login_attempts RENAME COLUMN adminid TO admin_id;
ALTER TABLE security.admin_login_attempts RENAME COLUMN ipaddress TO ip_address;
ALTER TABLE security.admin_login_attempts RENAME COLUMN useragent TO user_agent;
ALTER TABLE security.admin_login_attempts RENAME COLUMN useragenthash TO user_agent_hash;
ALTER TABLE security.admin_login_attempts RENAME COLUMN countrycode TO country_code;
ALTER TABLE security.admin_login_attempts RENAME COLUMN mfaattempted TO mfa_attempted;
ALTER TABLE security.admin_login_attempts RENAME COLUMN mfasuccess TO mfa_success;
ALTER TABLE security.admin_login_attempts RENAME COLUMN errorcode TO error_code;
ALTER TABLE security.admin_login_attempts RENAME COLUMN errormessage TO error_message;
ALTER TABLE security.admin_login_attempts RENAME COLUMN riskscore TO risk_score;
ALTER TABLE security.admin_login_attempts RENAME COLUMN createdat TO created_at;
ALTER TABLE security.admin_login_attempts RENAME COLUMN updatedat TO updated_at;
ALTER TABLE security.admin_login_attempts RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 13 column(s) renamed'

\echo '  └─ security.ip_access_control...'
ALTER TABLE security.ip_access_control RENAME COLUMN ipaddress TO ip_address;
ALTER TABLE security.ip_access_control RENAME COLUMN iprange TO ip_range;
ALTER TABLE security.ip_access_control RENAME COLUMN expiresat TO expires_at;
ALTER TABLE security.ip_access_control RENAME COLUMN isactive TO is_active;
ALTER TABLE security.ip_access_control RENAME COLUMN createdby TO created_by;
ALTER TABLE security.ip_access_control RENAME COLUMN createdat TO created_at;
ALTER TABLE security.ip_access_control RENAME COLUMN updatedat TO updated_at;
ALTER TABLE security.ip_access_control RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 8 column(s) renamed'

\echo '  └─ security.security_policies...'
ALTER TABLE security.security_policies RENAME COLUMN isactive TO is_active;
ALTER TABLE security.security_policies RENAME COLUMN createdby TO created_by;
ALTER TABLE security.security_policies RENAME COLUMN createdat TO created_at;
ALTER TABLE security.security_policies RENAME COLUMN updatedat TO updated_at;
ALTER TABLE security.security_policies RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 5 column(s) renamed'

\echo '  └─ system.system_configs...'
ALTER TABLE system.system_configs RENAME COLUMN isactive TO is_active;
ALTER TABLE system.system_configs RENAME COLUMN updatedby TO updated_by;
ALTER TABLE system.system_configs RENAME COLUMN createdat TO created_at;
ALTER TABLE system.system_configs RENAME COLUMN updatedat TO updated_at;
ALTER TABLE system.system_configs RENAME COLUMN deletedat TO deleted_at;
\echo '     ✅ 5 column(s) renamed'

-- ============================================================================
-- FILE UPLOAD_SERVICE
-- ============================================================================
\c file_upload_service

\echo '📊 file_upload_service...'

\echo '  └─ audit.file_access_logs...'
ALTER TABLE audit.file_access_logs RENAME COLUMN userId TO user_id;
ALTER TABLE audit.file_access_logs RENAME COLUMN ipAddress TO ip_address;
ALTER TABLE audit.file_access_logs RENAME COLUMN userAgent TO user_agent;
ALTER TABLE audit.file_access_logs RENAME COLUMN errorMessage TO error_message;
ALTER TABLE audit.file_access_logs RENAME COLUMN createdAt TO created_at;
\echo '     ✅ 5 column(s) renamed'

\echo '  └─ files.file_metadata...'
ALTER TABLE files.file_metadata RENAME COLUMN expiresAt TO expires_at;
ALTER TABLE files.file_metadata RENAME COLUMN lastAccessedAt TO last_accessed_at;
ALTER TABLE files.file_metadata RENAME COLUMN createdAt TO created_at;
ALTER TABLE files.file_metadata RENAME COLUMN updatedAt TO updated_at;
\echo '     ✅ 4 column(s) renamed'

\echo ''
\echo '✨ All column renames complete!'
\echo ''
