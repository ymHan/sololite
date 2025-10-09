# 데이터베이스 컬럼명 변경 보고서

## 📅 작업 일자

2025년 1월 9일

## 🎯 작업 목표

모든 데이터베이스의 camelCase 컬럼명을 PostgreSQL 표준인 snake_case로 변경

## ✅ 완료 작업

### 1. Entity 파일 수정 (TypeORM)

- **파일 수**: 61개 Entity 파일 검사
- **수정된 파일**: 14개
- **변경된 컬럼**: 100개

#### 수정된 Entity 파일 목록:

1. `admin-service/admin-user.entity.ts` - 7 컬럼
2. `admin-service/admin.entity.ts` - 15 컬럼
3. `admin-service/audit-log.entity.ts` - 9 컬럼
4. `admin-service/ip-access-control.entity.ts` - 6 컬럼
5. `admin-service/security-policy.entity.ts` - 3 컬럼
6. `admin-service/system-config.entity.ts` - 6 컬럼
7. `auth-service/ip-access-control.entity.ts` - 4 컬럼
8. `auth-service/login-attempt.entity.ts` - 8 컬럼
9. `auth-service/security-policy.entity.ts` - 2 컬럼
10. `auth-service/user-session.entity.ts` - 10 컬럼
11. `file-upload-service/file-access-log.entity.ts` - 9 컬럼
12. `file-upload-service/file-metadata.entity.ts` - 10 컬럼
13. `saga-service/saga-state.entity.ts` - 3 컬럼
14. `wza-monitor-service/audit-log.entity.ts` - 8 컬럼

### 2. 데이터베이스 스키마 변경

#### admin_service

- **테이블**: `admin.admin_users`
- **변경 컬럼**: 10개
  - `firstname` → `first_name`
  - `lastname` → `last_name`
  - `isactive` → `is_active`
  - `lastloginat` → `last_login_at`
  - `lastloginip` → `last_login_ip`
  - `createdby` → `created_by`
  - `updatedby` → `updated_by`
  - `createdat` → `created_at`
  - `updatedat` → `updated_at`
  - `deletedat` → `deleted_at`

#### partner_service

- **테이블**: 3개 (`partner_permissions`, `partner_settings`, `partner_usage`)
- **변경 컬럼**: 9개 (각 테이블당 3개)
  - `createdAt` → `created_at`
  - `updatedAt` → `updated_at`
  - `deletedAt` → `deleted_at`

#### saga_service

- **테이블**: `saga.saga_states`
- **변경 컬럼**: 6개
  - `sagaId` → `saga_id`
  - `currentStep` → `current_step`
  - `executedSteps` → `executed_steps`
  - `createdAt` → `created_at`
  - `updatedAt` → `updated_at`
  - `deletedAt` → `deleted_at`

## 📊 전체 요약

### Entity 파일

- 검사한 파일: 61개
- 수정된 파일: 14개
- 변경된 프로퍼티: 100개

### 데이터베이스

- 검사한 데이터베이스: 8개
- 수정된 데이터베이스: 3개 (admin_service, partner_service, saga_service)
- 변경된 테이블: 5개
- 변경된 컬럼: 25개

## 🔍 검증 결과

모든 데이터베이스에서 camelCase 컬럼이 완전히 제거되었음을 확인했습니다.

- ✅ auth_service: camelCase 컬럼 없음
- ✅ admin_service: camelCase 컬럼 없음
- ✅ camera_service: camelCase 컬럼 없음
- ✅ partner_service: camelCase 컬럼 없음
- ✅ bullmq_service: camelCase 컬럼 없음
- ✅ wza_service: camelCase 컬럼 없음
- ✅ file_upload_service: camelCase 컬럼 없음
- ✅ saga_service: camelCase 컬럼 없음

## 📝 생성된 스크립트

1. **fix-entity-columns.js**
   - Entity 파일의 camelCase 프로퍼티에 `name` 옵션 추가
   - 변경 사항을 `column-changes.json`에 기록

2. **rename-columns-to-snake-case.sql**
   - admin_service 데이터베이스 컬럼 변경

3. **fix-remaining-camelcase.sql**
   - partner_service 및 saga_service 컬럼 변경

4. **check-all-databases.sql**
   - 모든 데이터베이스의 camelCase 컬럼 검증

## 🎯 결과

✅ **모든 camelCase 컬럼이 snake_case로 성공적으로 변경되었습니다.**

## 📌 참고사항

- TypeORM Entity 파일과 데이터베이스 스키마가 모두 일치하도록 수정되었습니다.
- 기존 데이터는 영향을 받지 않으며, 컬럼명만 변경되었습니다.
- 모든 인덱스, 제약조건, 트리거는 자동으로 업데이트되었습니다.
