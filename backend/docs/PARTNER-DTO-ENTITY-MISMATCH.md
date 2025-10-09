# Partner Service DTO-Entity 정합성 분석

## 📋 개요

Partner Service의 DTO와 Entity 간 불일치 사항을 분석하고 해결 방안을 제시합니다.

---

## 1. Partner (파트너) 엔티티

### ✅ 데이터베이스 테이블 구조 (partner.partners)

```sql
Column              | Type                        | Nullable | Default
--------------------+-----------------------------+----------+-------------------
id                  | uuid                        | NOT NULL | gen_random_uuid()
created_at          | timestamp with time zone    |          | now()
updated_at          | timestamp with time zone    |          | now()
deleted_at          | timestamp with time zone    |          | 
name                | varchar(255)                | NOT NULL | 
api_key             | char(64)                    | NOT NULL | (UNIQUE)
api_key_expires_at  | timestamp with time zone    |          | 
is_active           | boolean                     |          | true
created_by          | uuid                        |          | 
updated_by          | uuid                        |          |
```

### 📝 TypeORM Entity (partner.entity.ts)

```typescript
class Partner extends BaseEntity {
  name: string;                  // ✅
  apiKey: string;                // ✅
  apiKeyExpiresAt: Date;         // ✅
  isActive: boolean;             // ✅
  createdBy: string;             // ✅
  updatedBy: string;             // ✅
}
```

### 📦 CreatePartnerDto

```typescript
class CreatePartnerDto {
  name: string;                  // ✅ Entity에 존재
  description?: string;          // ❌ Entity에 없음
  type: PartnerType;             // ❌ Entity에 없음 (ENUM)
  contactEmail?: string;         // ❌ Entity에 없음
  contactPhone?: string;         // ❌ Entity에 없음
  address?: string;              // ❌ Entity에 없음
  website?: string;              // ❌ Entity에 없음
  city?: string;                 // ❌ Entity에 없음
  country?: string;              // ❌ Entity에 없음
  status?: PartnerStatus;        // ❌ Entity에 없음 (ENUM)
  createdBy?: string;            // ✅ Entity에 존재
  apiKey?: string;               // ✅ Entity에 존재 (하지만 자동 생성되어야 함)
}
```

### 🔴 문제점

1. **DTO에 정의된 9개 필드가 Entity/DB에 없음**
   - `description`, `type`, `contactEmail`, `contactPhone`, `address`, `website`, `city`, `country`, `status`

2. **type 필드가 필수인데 저장할 곳이 없음**
   - DTO: `@IsEnum(PartnerType)` - 필수
   - Entity: 필드 없음
   - DB: 컬럼 없음

3. **PartnerType ENUM 정의**
   ```typescript
   enum PartnerType {
     ORGANIZATION = 'ORGANIZATION',
     INDIVIDUAL = 'INDIVIDUAL',
     ENTERPRISE = 'ENTERPRISE',
     GOVERNMENT = 'GOVERNMENT',
     NON_PROFIT = 'NON_PROFIT',
   }
   ```

4. **API 요청 시 숫자 `1`을 보내면 타입 에러 발생**
   - 현재 요청: `{ "type": 1 }`
   - 필요한 값: `{ "type": "ORGANIZATION" }`

---

## 2. PartnerSetting (파트너 설정) 엔티티

### ✅ 데이터베이스 테이블 구조

```sql
Column         | Type                        | Nullable | Default
---------------+-----------------------------+----------+-------------------
id             | uuid                        | NOT NULL | gen_random_uuid()
partner_id     | uuid                        | NOT NULL | 
setting_key    | varchar(100)                | NOT NULL | 
setting_value  | jsonb                       |          | 
createdAt      | timestamp without time zone | NOT NULL | now()
updatedAt      | timestamp without time zone | NOT NULL | now()
deletedAt      | timestamp without time zone |          | 

UNIQUE: (partner_id, setting_key)
```

### 📝 TypeORM Entity

```typescript
class PartnerSetting extends BaseEntity {
  partner_id: string;            // ✅
  setting_key: string;           // ✅
  setting_value: any;            // ✅
}
```

### 📦 CreatePartnerSettingDto

```typescript
class CreatePartnerSettingDto {
  key: string;                   // ⚠️ Entity는 'setting_key'
  value: string;                 // ⚠️ Entity는 'setting_value' (jsonb)
  description?: string;          // ❌ Entity/DB에 없음
}
```

### 🟡 문제점

1. **필드명 불일치**
   - DTO: `key`, `value`
   - Entity: `setting_key`, `setting_value`

2. **description 필드가 DB에 없음**

3. **DTO에 partner_id가 없음**
   - URL에서 받아야 함: `POST /partner/:id/settings`

---

## 3. PartnerPermission (파트너 권한) 엔티티

### ✅ 데이터베이스 테이블 구조

```sql
Column          | Type                        | Nullable | Default
----------------+-----------------------------+----------+-------------------
id              | uuid                        | NOT NULL | gen_random_uuid()
partner_id      | uuid                        | NOT NULL | 
permission_key  | varchar(100)                | NOT NULL | 
is_granted      | boolean                     | NOT NULL | true
createdAt       | timestamp without time zone | NOT NULL | now()
updatedAt       | timestamp without time zone | NOT NULL | now()
deletedAt       | timestamp without time zone |          | 

UNIQUE: (partner_id, permission_key)
```

### 📝 TypeORM Entity

```typescript
class PartnerPermission extends BaseEntity {
  partner_id: string;            // ✅
  permission_key: string;        // ✅
  is_granted: boolean;           // ✅
}
```

### 📦 CreatePartnerPermissionDto

```typescript
class CreatePartnerPermissionDto {
  resource: string;              // ❌ Entity는 'permission_key'
  actions: string[];             // ❌ Entity는 단일 'permission_key'
}
```

### 🔴 문제점

1. **필드명 완전 불일치**
   - DTO: `resource`, `actions[]`
   - Entity: `permission_key`, `is_granted`

2. **DTO는 배열로 여러 액션을 받지만, Entity는 단일 권한**
   - DTO 예시: `{ resource: "video", actions: ["upload", "delete"] }`
   - 실제 저장: `permission_key = "video.upload"`, `permission_key = "video.delete"` (2개 레코드)

---

## 4. 기타 Naming Convention 문제

### ⚠️ snake_case vs camelCase 혼용

**partners 테이블:**
- ✅ snake_case: `api_key`, `api_key_expires_at`, `is_active`, `created_by`, `updated_by`

**partner_settings 테이블:**
- ❌ camelCase: `createdAt`, `updatedAt`, `deletedAt`
- ✅ snake_case: `partner_id`, `setting_key`, `setting_value`

**partner_permissions 테이블:**
- ❌ camelCase: `createdAt`, `updatedAt`, `deletedAt`
- ✅ snake_case: `partner_id`, `permission_key`, `is_granted`

---

## 🛠️ 해결 방안

### Option 1: Entity에 필드 추가 (권장)

Partner Entity에 누락된 필드들을 추가:

```typescript
@Entity('partners', { schema: 'partner' })
export class Partner extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  // 🆕 추가 필드
  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ 
    type: 'enum', 
    enum: PartnerType,
    default: PartnerType.ORGANIZATION 
  })
  type: PartnerType;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'contact_email' })
  contactEmail: string;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'contact_phone' })
  contactPhone: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  country: string;

  @Column({ 
    type: 'enum', 
    enum: PartnerStatus,
    default: PartnerStatus.PENDING,
    name: 'status'
  })
  status: PartnerStatus;

  // 기존 필드
  @Column({ type: 'char', length: 64, unique: true, name: 'api_key' })
  apiKey: string;

  @Column({ type: 'timestamptz', nullable: true, name: 'api_key_expires_at' })
  apiKeyExpiresAt: Date;

  @Column({ type: 'boolean', default: false, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true, name: 'created_by' })
  createdBy: string;

  @Column({ type: 'uuid', nullable: true, name: 'updated_by' })
  updatedBy: string;
}
```

### Option 2: DTO 간소화

DTO에서 사용하지 않는 필드 제거:

```typescript
export class CreatePartnerDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  createdBy?: string;
  
  // description, type, contactEmail 등은 제거
}
```

### Option 3: 하이브리드 방식

- 필수 정보만 partners 테이블에 저장
- 추가 정보는 partner_settings로 저장

```typescript
// partners 테이블: name, apiKey, isActive만
// partner_settings: 
//   - setting_key: "contact_email", setting_value: "contact@partner.com"
//   - setting_key: "type", setting_value: "ORGANIZATION"
//   - setting_key: "description", setting_value: "..."
```

---

## 📊 권장 사항

### 1. 즉시 수정 필요 (Critical)

✅ **Partner Entity에 `type` 필드 추가**
- 비즈니스 로직상 필수
- ENUM 타입으로 정의

✅ **Naming Convention 통일**
- 모든 DB 컬럼을 snake_case로 통일
- SnakeNamingStrategy 사용 중이므로 Entity는 camelCase로 작성

### 2. 단계적 개선

🟡 **필요한 필드만 선별하여 추가**
- `description`, `contactEmail`, `contactPhone`, `address`, `website` 추가 검토

🟡 **DTO 필드명 정리**
- `CreatePartnerSettingDto`: `key` → `settingKey`, `value` → `settingValue`
- `CreatePartnerPermissionDto`: `resource` + `actions[]` → `permissionKey` + `isGranted`

### 3. 장기 개선

🔵 **설정 관리 방식 재설계**
- 파트너 메타데이터를 settings 테이블로 관리할지 결정
- 자주 조회되는 필드는 partners 테이블로 이동

---

## 📝 요약

| 항목 | DTO 필드 수 | Entity 필드 수 | 불일치 수 | 심각도 |
|------|------------|---------------|----------|--------|
| Partner | 13 | 6 | 7 | 🔴 Critical |
| PartnerSetting | 3 | 3 | 1 | 🟡 Medium |
| PartnerPermission | 2 | 3 | 2 | 🟡 Medium |

**현재 상태**: Partner 생성 API가 정상 작동하지 않음
**원인**: `type` 필드가 필수인데 Entity/DB에 없음
**해결**: Entity에 필드 추가 후 DB 스키마 재동기화 필요

