# 🔍 Admin Service Permissions 관리 분석

**분석 일시:** 2025-10-11 17:00:00

---

## 📊 현재 상태

### 존재하는 DB 테이블 (admin schema)
- ✅ `admin.admins` - 관리자 계정
- ✅ `admin.roles` - 역할 정의
- ✅ `admin.permissions` - 권한 정의
- ✅ `admin.role_permissions` - 역할-권한 매핑
- ✅ `admin.admin_roles` - 관리자-역할 매핑
- ✅ `admin.admin_sessions` - 관리자 세션

### 존재하는 엔티티
- ✅ `AdminEntity` (admin.admins)
- ✅ `RoleEntity` (admin.roles)
- ✅ `PermissionEntity` (admin.permissions)
- ✅ `AdminUserEntity` (deprecated, legacy)
- ✅ `SystemConfigEntity`
- ✅ `AdminAuditLogEntity`

### 현재 구현된 API 엔드포인트

#### HTTP REST API
1. **Admin Users (Legacy - deprecated)**
   - `POST /admin/users` - 관리자 생성
   - `GET /admin/users/:id` - 관리자 조회
   - `GET /admin/users` - 관리자 목록
   - `PUT /admin/users/:id` - 관리자 수정
   - `DELETE /admin/users/:id` - 관리자 삭제

2. **System Configs**
   - `POST /admin/configs` - 설정 생성
   - `GET /admin/configs/:configKey` - 설정 조회
   - `GET /admin/configs` - 설정 목록
   - `PUT /admin/configs/:configKey` - 설정 수정

3. **Audit Logs**
   - `GET /admin/audit-logs` - 감사 로그 조회

#### gRPC API
- `ValidateAdmin` - 관리자 검증 (Auth Service에서 사용)

---

## ❌ 누락된 API 엔드포인트

### 1. Permissions Management (권한 관리) - 완전 누락!
- ❌ `POST /admin/permissions` - 권한 생성
- ❌ `GET /admin/permissions` - 권한 목록
- ❌ `GET /admin/permissions/:id` - 권한 상세
- ❌ `PUT /admin/permissions/:id` - 권한 수정
- ❌ `DELETE /admin/permissions/:id` - 권한 삭제

### 2. Roles Management (역할 관리) - 완전 누락!
- ❌ `POST /admin/roles` - 역할 생성
- ❌ `GET /admin/roles` - 역할 목록
- ❌ `GET /admin/roles/:id` - 역할 상세
- ❌ `PUT /admin/roles/:id` - 역할 수정
- ❌ `DELETE /admin/roles/:id` - 역할 삭제

### 3. Role-Permission Mapping (역할-권한 매핑) - 완전 누락!
- ❌ `POST /admin/roles/:roleId/permissions` - 권한 추가
- ❌ `GET /admin/roles/:roleId/permissions` - 역할 권한 목록
- ❌ `DELETE /admin/roles/:roleId/permissions/:permissionId` - 권한 제거

### 4. Admin-Role Mapping (관리자-역할 매핑) - 완전 누락!
- ❌ `POST /admin/admins/:adminId/roles` - 역할 할당
- ❌ `GET /admin/admins/:adminId/roles` - 관리자 역할 목록
- ❌ `DELETE /admin/admins/:adminId/roles/:roleId` - 역할 제거

### 5. Admin Management (RBAC 방식) - 완전 누락!
- ❌ `POST /admin/admins` - 관리자 생성 (RBAC)
- ❌ `GET /admin/admins` - 관리자 목록 (RBAC)
- ❌ `GET /admin/admins/:id` - 관리자 상세 (RBAC)
- ❌ `PUT /admin/admins/:id` - 관리자 수정 (RBAC)
- ❌ `DELETE /admin/admins/:id` - 관리자 삭제 (RBAC)

---

## 🤔 현재 Permissions 관리 방법

### 현재 상황
**결론: Permissions 관리 API가 전혀 없음!**

### 추측되는 관리 방법
1. **데이터베이스 직접 접근?**
   - SQL 쿼리로 직접 permissions 테이블 관리
   - 매우 위험하고 비효율적

2. **시드 데이터?**
   - 애플리케이션 시작 시 migrations/seeds로 초기 권한 생성
   - 동적 권한 관리 불가

3. **하드코딩?**
   - 코드에 권한 정보 하드코딩
   - 유연성 없음

---

## 📋 DATABASE-SCHEMA-ADMIN.md 참조

### Permissions 테이블 구조
```sql
admin.permissions
├── id (uuid, PK)
├── created_at (timestamptz)
├── updated_at (timestamptz)
├── deleted_at (timestamptz) - Soft Delete
├── code (text, UNIQUE, NOT NULL) - 예: user:read, partner:write
├── name (text, NOT NULL) - 권한 이름
├── description (text) - 권한 설명
├── resource (text) - 리소스 (예: user, partner)
├── action (text) - 액션 (예: read, write, delete)
├── is_system (boolean) - 시스템 기본 권한 여부
└── created_by (uuid, FK → admin.admins)
```

### Roles 테이블 구조
```sql
admin.roles
├── id (uuid, PK)
├── created_at (timestamptz)
├── updated_at (timestamptz)
├── deleted_at (timestamptz)
├── code (text, UNIQUE, NOT NULL) - 예: SUPER_ADMIN
├── name (text, NOT NULL) - 역할 이름
├── description (text) - 역할 설명
├── is_system (boolean) - 시스템 기본 역할 여부
├── level (integer, DEFAULT 0) - 역할 레벨 (높을수록 강력)
└── created_by (uuid, FK → admin.admins)
```

---

## 🎯 권장 조치

### 즉시 필요한 작업
1. **Permissions CRUD API 구현**
   - Service 메서드 추가
   - Controller 엔드포인트 추가
   - DTO 정의
   - Swagger 문서화

2. **Roles CRUD API 구현**
   - Service 메서드 추가
   - Controller 엔드포인트 추가
   - DTO 정의
   - Swagger 문서화

3. **Role-Permission Mapping API 구현**
   - 역할에 권한 추가/제거
   - 역할의 권한 목록 조회

4. **Admin-Role Mapping API 구현**
   - 관리자에 역할 할당/제거
   - 관리자의 역할 목록 조회

5. **Admin Management (RBAC) API 구현**
   - AdminUserEntity (deprecated) 대신 AdminEntity 사용
   - RBAC 기반 관리자 관리

---

## 📝 현재 문제점

### 1. 권한 관리 불가
- 새로운 권한 추가 불가
- 기존 권한 수정/삭제 불가
- 권한 목록 조회 불가

### 2. 역할 관리 불가
- 새로운 역할 생성 불가
- 역할에 권한 할당 불가
- 역할별 권한 조회 불가

### 3. RBAC 시스템 미완성
- DB 스키마는 RBAC 구조
- Entity는 존재
- **하지만 API가 전혀 없음!**

### 4. Legacy와 RBAC 혼재
- `AdminUserEntity` (legacy, deprecated)
- `AdminEntity` (RBAC, 새로운 방식)
- 둘 다 존재하지만 RBAC API는 미구현

---

## 🔐 권한 관리 주체

### 현재는?
**아무도 관리할 수 없음!** (API가 없음)

### 앞으로는?
1. **SUPER_ADMIN**
   - 모든 권한 및 역할 관리
   - 다른 관리자에게 역할 할당
   
2. **ADMIN**
   - 제한된 권한 관리
   - 특정 역할만 할당 가능

---

## 📊 요약

| 기능 | DB | Entity | Service | Controller | Gateway | 상태 |
|------|----|----|---------|------------|---------|------|
| Permissions CRUD | ✅ | ✅ | ❌ | ❌ | ❌ | **미구현** |
| Roles CRUD | ✅ | ✅ | ❌ | ❌ | ❌ | **미구현** |
| Role-Permission | ✅ | ✅ | ❌ | ❌ | ❌ | **미구현** |
| Admin-Role | ✅ | ✅ | ❌ | ❌ | ❌ | **미구현** |
| Admin (RBAC) | ✅ | ✅ | ❌ | ❌ | ❌ | **미구현** |
| Admin (Legacy) | ✅ | ✅ | ✅ | ✅ | ❌ | **부분 구현** |

---

**결론: RBAC 시스템의 핵심인 Permissions와 Roles 관리 API가 전혀 구현되어 있지 않습니다!**

---

**작성자:** Cursor AI Assistant  
**분석 대상:** api-admin service
