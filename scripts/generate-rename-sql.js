const fs = require('fs');
const path = require('path');

// 일반적인 단어들의 패턴
const commonWords = [
  'admin',
  'user',
  'session',
  'token',
  'refresh',
  'hash',
  'password',
  'last',
  'login',
  'created',
  'updated',
  'deleted',
  'at',
  'by',
  'id',
  'role',
  'permission',
  'granted',
  'expired',
  'expires',
  'mfa',
  'secret',
  'enabled',
  'failed',
  'attempts',
  'locked',
  'until',
  'super',
  'approved',
  'display',
  'name',
  'algo',
  'country',
  'code',
  'city',
  'system',
  'assigned',
  'seen',
  'device',
  'fingerprint',
  'agent',
  'mobile',
  'is',
  'ip',
  'address',
  'resource',
  'type',
  'old',
  'new',
  'values',
  'success',
  'error',
  'message',
  'api',
  'key',
  'prefix',
  'used',
  'usage',
  'count',
  'scopes',
  'active',
  'attempt',
  'result',
  'attempted',
  'description',
  'category',
  'priority',
];

/**
 * 붙여쓴 컬럼명을 snake_case로 변환
 */
function splitIntoWords(str) {
  let result = '';
  let lastIndex = 0;

  for (const word of commonWords.sort((a, b) => b.length - a.length)) {
    const regex = new RegExp(word, 'gi');
    let match;
    const matches = [];

    while ((match = regex.exec(str)) !== null) {
      matches.push({ word: match[0], index: match.index });
    }

    matches.sort((a, b) => a.index - b.index);
  }

  // 더 간단한 휴리스틱: 알려진 단어 패턴을 찾기
  const lowerStr = str.toLowerCase();

  // 특정 패턴 매칭
  const patterns = [
    // at으로 끝나는 것들
    [/createdat$/, 'created_at'],
    [/updatedat$/, 'updated_at'],
    [/deletedat$/, 'deleted_at'],
    [/expiresat$/, 'expires_at'],
    [/approvedat$/, 'approved_at'],
    [/lastseenat$/, 'last_seen_at'],
    [/lastusedat$/, 'last_used_at'],
    [/grantedat$/, 'granted_at'],
    [/lastaccessedat$/, 'last_accessed_at'],
    [/revokedat$/, 'revoked_at'],
    [/lastloginat$/, 'last_login_at'],
    [/passwordupdatedat$/, 'password_updated_at'],
    [/passwordchangedat$/, 'password_changed_at'],
    [/passwordexpiresat$/, 'password_expires_at'],
    [/wowzasyncedat$/, 'wowza_synced_at'],

    // id 패턴
    [/^adminid$/, 'admin_id'],
    [/^userid$/, 'user_id'],
    [/^roleid$/, 'role_id'],
    [/^permissionid$/, 'permission_id'],
    [/^ownerid$/, 'owner_id'],
    [/^keyid$/, 'key_id'],
    [/^cameraid$/, 'camera_id'],
    [/^subjectid$/, 'subject_id'],
    [/^partnerid$/, 'partner_id'],
    [/^resourceid$/, 'resource_id'],
    [/^targetid$/, 'target_id'],
    [/^actorid$/, 'actor_id'],

    // by 패턴
    [/assignedby$/, 'assigned_by'],
    [/createdby$/, 'created_by'],
    [/updatedby$/, 'updated_by'],
    [/grantedby$/, 'granted_by'],
    [/approvedby$/, 'approved_by'],
    [/revokedby$/, 'revoked_by'],

    // hash 패턴
    [/sessiontokenhash$/, 'session_token_hash'],
    [/refreshtokenhash$/, 'refresh_token_hash'],
    [/passwordhash$/, 'password_hash'],
    [/apikeyhash$/, 'api_key_hash'],
    [/keysecret hash$/, 'key_secret_hash'],
    [/useragenthash$/, 'user_agent_hash'],

    // 복합어
    [/^displayname$/, 'display_name'],
    [/^useragent$/, 'user_agent'],
    [/^ipaddress$/, 'ip_address'],
    [/^countrycode$/, 'country_code'],
    [/^devicefingerprint$/, 'device_fingerprint'],
    [/^ismobile$/, 'is_mobile'],
    [/^isactive$/, 'is_active'],
    [/^issuccess$/, 'is_success'],
    [/^issuperadmin$/, 'is_super_admin'],
    [/^issystemrole$/, 'is_system_role'],
    [/^issystempermission$/, 'is_system_permission'],
    [/^passwordalgo$/, 'password_algo'],
    [/^mfasecret$/, 'mfa_secret'],
    [/^mfaenabled$/, 'mfa_enabled'],
    [/^mfaattempted$/, 'mfa_attempted'],
    [/^mfasuccess$/, 'mfa_success'],
    [/^failedloginattempts$/, 'failed_login_attempts'],
    [/^lockeduntil$/, 'locked_until'],
    [/^lastloginip$/, 'last_login_ip'],
    [/^lastusedip$/, 'last_used_ip'],
    [/^lastusedat$/, 'last_used_at'],
    [/^lastseenat$/, 'last_seen_at'],
    [/^resourcetype$/, 'resource_type'],
    [/^oldvalues$/, 'old_values'],
    [/^newvalues$/, 'new_values'],
    [/^errormessage$/, 'error_message'],
    [/^failurereason$/, 'failure_reason'],
    [/^usagecount$/, 'usage_count'],
    [/^apikeyprefix$/, 'api_key_prefix'],
    [/^errorcode$/, 'error_code'],
    [/^riskscore$/, 'risk_score'],
    [/^ownertype$/, 'owner_type'],
    [/^subjecttype$/, 'subject_type'],
    [/^actortype$/, 'actor_type'],
    [/^targettype$/, 'target_type'],
    [/^iprange$/, 'ip_range'],
  ];

  for (const [pattern, replacement] of patterns) {
    if (pattern.test(lowerStr)) {
      return replacement;
    }
  }

  return null;
}

/**
 * 파일을 읽고 SQL 생성
 */
function generateRenameSql() {
  const allColumnsFile = path.join(__dirname, 'all-columns.txt');
  const content = fs.readFileSync(allColumnsFile, 'utf-8');
  const lines = content.split('\n');

  const renameStatements = {};
  let currentDb = null;

  for (const line of lines) {
    const trimmed = line.trim();

    // 데이터베이스 헤더 찾기
    if (trimmed.startsWith('📊')) {
      currentDb = trimmed.split(' ')[1];
      if (!renameStatements[currentDb]) {
        renameStatements[currentDb] = [];
      }
      continue;
    }

    // 컬럼 라인 파싱
    if (
      trimmed &&
      !trimmed.startsWith('=') &&
      !trimmed.includes('Listing') &&
      !trimmed.includes('Complete')
    ) {
      const parts = trimmed.split('.');
      if (parts.length === 3) {
        const [schema, table, column] = parts;
        const newName = splitIntoWords(column);

        if (newName && newName !== column) {
          renameStatements[currentDb].push({
            schema,
            table,
            oldName: column,
            newName,
          });
        }
      }
    }
  }

  return renameStatements;
}

/**
 * SQL 파일 생성
 */
function createSqlFile(renameStatements) {
  let sql = `-- ============================================================================
-- COMPREHENSIVE COLUMN RENAME: ALL DATABASES
-- ============================================================================
-- Generated automatically from all-columns.txt
-- This script renames all non-snake_case columns to proper snake_case
-- ============================================================================

\\echo '🚀 Starting comprehensive column rename...'
\\echo ''

`;

  const dbOrder = [
    'auth_service',
    'admin_service',
    'camera_service',
    'partner_service',
    'bullmq_service',
    'wza_service',
    'file_upload_service',
    'saga_service',
  ];

  for (const db of dbOrder) {
    const statements = renameStatements[db];
    if (!statements || statements.length === 0) continue;

    sql += `-- ============================================================================\n`;
    sql += `-- ${db.toUpperCase().replace('_', ' ')}\n`;
    sql += `-- ============================================================================\n`;
    sql += `\\c ${db}\n\n`;
    sql += `\\echo '📊 ${db}...'\n\n`;

    // 테이블별로 그룹화
    const byTable = {};
    for (const stmt of statements) {
      const key = `${stmt.schema}.${stmt.table}`;
      if (!byTable[key]) {
        byTable[key] = [];
      }
      byTable[key].push(stmt);
    }

    for (const [tableKey, stmts] of Object.entries(byTable)) {
      sql += `\\echo '  └─ ${tableKey}...'\n`;
      for (const stmt of stmts) {
        sql += `ALTER TABLE ${stmt.schema}.${stmt.table} RENAME COLUMN ${stmt.oldName} TO ${stmt.newName};\n`;
      }
      sql += `\\echo '     ✅ ${stmts.length} column(s) renamed'\n\n`;
    }
  }

  sql += `\\echo ''\n`;
  sql += `\\echo '✨ All column renames complete!'\n`;
  sql += `\\echo ''\n`;

  return sql;
}

// 실행
console.log('🔍 Analyzing all-columns.txt...');
const renameStatements = generateRenameSql();

let totalCount = 0;
for (const [db, stmts] of Object.entries(renameStatements)) {
  console.log(`  ${db}: ${stmts.length} columns`);
  totalCount += stmts.length;
}

console.log(`\n📊 Total columns to rename: ${totalCount}`);

const sql = createSqlFile(renameStatements);
const outputPath = path.join(__dirname, 'comprehensive-rename-all-columns.sql');
fs.writeFileSync(outputPath, sql, 'utf-8');

console.log(`\n💾 SQL generated: ${outputPath}`);
console.log('\n✨ Done!');
