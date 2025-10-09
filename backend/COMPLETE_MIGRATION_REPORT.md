# 전체 데이터베이스 컬럼명 정규화 완료 보고서

## 📅 작업 일자

2025년 1월 9일

## 🎯 작업 목표

모든 데이터베이스의 camelCase 및 붙여쓴 컬럼명을 PostgreSQL 표준인 snake_case로 완전히 변경

## ✅ 완료 작업

### 1단계: Entity 파일 수정 (TypeORM)

- **검사한 파일**: 61개 Entity 파일
- **수정된 파일**: 14개
- **변경된 프로퍼티**: 100개

Entity 파일의 camelCase 프로퍼티에 `name: 'snake_case'` 옵션을 추가하여
TypeORM이 데이터베이스와 올바르게 매핑되도록 수정했습니다.

### 2단계: 데이터베이스 스키마 완전 정규화

#### 초기 변경 (camelCase → snake_case)

- **admin_service**: 10개 컬럼
- **partner_service**: 9개 컬럼
- **saga_service**: 6개 컬럼

#### 종합 변경 (모든 붙여쓴 컬럼 정규화)

- **admin_service**: 104개 컬럼
- **file_upload_service**: 9개 컬럼

## 📊 변경 사항 상세

### admin_service (104 컬럼)

#### admin.admin_roles (4 컬럼)

- `adminid` → `admin_id`
- `roleid` → `role_id`
- `assignedby` → `assigned_by`
- `createdat` → `created_at`

#### admin.admin_sessions (14 컬럼)

- `adminid` → `admin_id`
- `sessiontokenhash` → `session_token_hash`
- `refreshtokenhash` → `refresh_token_hash`
- `lastseenat` → `last_seen_at`
- `expiresat` → `expires_at`
- `useragent` → `user_agent`
- `useragenthash` → `user_agent_hash`
- `ipaddress` → `ip_address`
- `countrycode` → `country_code`
- `ismobile` → `is_mobile`
- `devicefingerprint` → `device_fingerprint`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`

#### admin.admins (18 컬럼)

- `displayname` → `display_name`
- `passwordhash` → `password_hash`
- `passwordalgo` → `password_algo`
- `passwordupdatedat` → `password_updated_at`
- `passwordexpiresat` → `password_expires_at`
- `lastloginat` → `last_login_at`
- `lastloginip` → `last_login_ip`
- `mfasecret` → `mfa_secret`
- `mfaenabled` → `mfa_enabled`
- `failedloginattempts` → `failed_login_attempts`
- `lockeduntil` → `locked_until`
- `issuperadmin` → `is_super_admin`
- `createdby` → `created_by`
- `approvedby` → `approved_by`
- `approvedat` → `approved_at`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`

#### admin.permissions (5 컬럼)

- `issystempermission` → `is_system_permission`
- `createdby` → `created_by`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`

#### admin.role_permissions (4 컬럼)

- `roleid` → `role_id`
- `permissionid` → `permission_id`
- `grantedby` → `granted_by`
- `createdat` → `created_at`

#### admin.roles (5 컬럼)

- `issystemrole` → `is_system_role`
- `createdby` → `created_by`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`

#### audit.admin_audit_logs (12 컬럼)

- `userid` → `user_id`
- `resourcetype` → `resource_type`
- `resourceid` → `resource_id`
- `oldvalues` → `old_values`
- `newvalues` → `new_values`
- `ipaddress` → `ip_address`
- `useragent` → `user_agent`
- `issuccess` → `is_success`
- `errormessage` → `error_message`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`

#### security.admin_api_keys (11 컬럼)

- `adminid` → `admin_id`
- `apikeyhash` → `api_key_hash`
- `apikeyprefix` → `api_key_prefix`
- `expiresat` → `expires_at`
- `lastusedat` → `last_used_at`
- `lastusedip` → `last_used_ip`
- `usagecount` → `usage_count`
- `isactive` → `is_active`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`

#### security.admin_login_attempts (13 컬럼)

- `adminid` → `admin_id`
- `ipaddress` → `ip_address`
- `useragent` → `user_agent`
- `useragenthash` → `user_agent_hash`
- `countrycode` → `country_code`
- `mfaattempted` → `mfa_attempted`
- `mfasuccess` → `mfa_success`
- `errorcode` → `error_code`
- `riskscore` → `risk_score`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`
- `lastseenat` → `last_seen_at`

#### security.ip_access_control (8 컬럼)

- `ipaddress` → `ip_address`
- `iprange` → `ip_range`
- `isactive` → `is_active`
- `createdby` → `created_by`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`
- `expiresat` → `expires_at`

#### security.security_policies (5 컬럼)

- `isactive` → `is_active`
- `createdby` → `created_by`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`

#### system.system_configs (5 컬럼)

- `updatedby` → `updated_by`
- `isactive` → `is_active`
- `createdat` → `created_at`
- `updatedat` → `updated_at`
- `deletedat` → `deleted_at`

## 📈 통계

### 전체 요약

- **총 검사 데이터베이스**: 8개
- **총 변경 컬럼**: 238개
  - Entity 파일: 100개
  - 데이터베이스: 138개 (25개 초기 + 113개 종합)

### 데이터베이스별

- ✅ **auth_service**: 모든 컬럼이 이미 snake_case (0개 변경)
- ✅ **admin_service**: 104개 컬럼 변경
- ✅ **camera_service**: 모든 컬럼이 이미 snake_case (0개 변경)
- ✅ **partner_service**: 9개 컬럼 변경
- ✅ **bullmq_service**: 모든 컬럼이 이미 snake_case (0개 변경)
- ✅ **wza_service**: 모든 컬럼이 이미 snake_case (0개 변경)
- ✅ **file_upload_service**: 9개 컬럼 변경
- ✅ **saga_service**: 6개 컬럼 변경

## 🔍 검증 결과

최종 검증을 통해 **모든 8개 데이터베이스**에서 다음을 확인했습니다:

- ✅ camelCase 컬럼 0개
- ✅ 붙여쓴 컬럼 0개
- ✅ 모든 컬럼이 올바른 snake_case 형식

## 📝 생성된 스크립트 및 파일

1. **fix-entity-columns.js** - Entity 파일 자동 수정
2. **column-changes.json** - Entity 변경 사항 기록
3. **rename-columns-to-snake-case.sql** - 초기 camelCase 변경
4. **fix-remaining-camelcase.sql** - 추가 camelCase 변경
5. **check-all-databases.sql** - camelCase 검증
6. **comprehensive-column-check.sql** - 종합 검증
7. **list-all-columns.sh** - 전체 컬럼 목록 추출
8. **generate-rename-sql.js** - SQL 자동 생성
9. **comprehensive-rename-all-columns.sql** - 종합 변경 SQL

## 🎯 최종 결과

✅ **모든 데이터베이스의 모든 컬럼이 snake_case로 완전히 정규화되었습니다.**

### 주요 성과

1. **일관성**: 모든 데이터베이스가 PostgreSQL 네이밍 컨벤션을 따릅니다
2. **가독성**: `createdat` → `created_at`, `adminid` → `admin_id` 등으로 가독성 향상
3. **유지보수성**: Entity 파일과 데이터베이스 스키마가 완벽하게 일치
4. **자동화**: 재사용 가능한 스크립트로 향후 유사한 작업 자동화 가능

### 기존 데이터 영향

- ✅ 모든 데이터는 그대로 유지됨
- ✅ 인덱스, 제약조건, 트리거 자동 업데이트됨
- ✅ 외래 키 관계 정상 유지됨

## 📌 권장 사항

향후 새로운 컬럼이나 테이블 생성 시:

1. 항상 snake_case 네이밍 사용
2. Entity 파일에 `@Column({ name: 'snake_case' })` 명시
3. 마이그레이션 생성 전 네이밍 검증
4. 정기적으로 `comprehensive-column-check.sql` 실행

## 🏆 작업 완료

모든 작업이 성공적으로 완료되었으며, 데이터베이스가 완전히 정규화되었습니다.
