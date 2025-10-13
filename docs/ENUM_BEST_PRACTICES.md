# Enum 타입 관리 모범 사례 (Best Practices)

**Arena Platform by Hogak Co., Ltd.**

## 🎯 개요

Arena 플랫폼에서 Enum 타입의 일관성을 유지하고 중복을 방지하기 위한 가이드입니다.

## 📋 단일 진실 소스 (Single Source of Truth)

### ✅ 올바른 방법: 엔티티에서 정의하고 Import

```typescript
// ❌ 잘못된 방법: DTO에서 중복 정의
// apps/api-bullmq/src/dto/bullmq.dto.ts
export enum ReservationStatus {
  WAITING = 'WAITING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
}

// ✅ 올바른 방법: 엔티티에서 Import
// apps/api-bullmq/src/dto/bullmq.dto.ts
import { ReservationStatus, JobType } from '@libs/entities/bullmq-service';

export { ReservationStatus, JobType }; // Re-export for convenience
```

## 🏗️ 아키텍처 계층

```text
┌─────────────────────────────────────────────────────────────┐
│ Proto Files (gRPC 정의)                                     │
│ libs/proto/{service}/                                        │
│ - gRPC enum 정의 (SCREAMING_SNAKE_CASE)                     │
│ - protobuf 컴파일 → TypeScript 생성                         │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│ Entity Layer (데이터베이스 스키마)      👈 단일 진실 소스  │
│ libs/entities/{service}/                                     │
│ - TypeORM 엔티티                                            │
│ - enum 정의 (snake_case 또는 lowercase)                     │
│ - 데이터베이스 값과 정확히 일치                             │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│ DTO/Service/Controller Layer                                │
│ apps/{service}/src/                                          │
│ - Entity의 enum을 import하여 사용                           │
│ - 중복 정의 금지!                                           │
└─────────────────────────────────────────────────────────────┘
```

## 📝 Naming Convention

### 1. Proto Files (gRPC)

```protobuf
// SCREAMING_SNAKE_CASE with prefix
enum ReservationStatus {
  RESERVATION_STATUS_UNSPECIFIED = 0;
  RESERVATION_STATUS_WAITING = 1;
  RESERVATION_STATUS_PROCESSING = 2;
}
```

### 2. Entity Layer (TypeORM)

```typescript
// lowercase or snake_case (데이터베이스 값과 일치)
export enum ReservationStatus {
  WAITING = 'waiting',
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}
```

### 3. Application Layer

```typescript
// Entity에서 import (재정의 금지!)
import { ReservationStatus } from '@libs/entities/bullmq-service';
```

## 🔄 Proto ↔ Entity 동기화

### Proto 파일 수정 후 프로세스

```bash
# 1. Proto 파일 수정
vim libs/proto/bullmq-service/bullmq.proto

# 2. Proto 컴파일
pnpm run proto:compile

# 3. Entity와 일치 여부 확인
# - enum 값이 일치하는지 체크
# - 누락된 값이 없는지 확인

# 4. 빌드 테스트
pnpm run build:all

# 5. 타입 체크
npx tsc --noEmit
```

## 🚫 금지 사항

### ❌ DTO에서 Enum 중복 정의

```typescript
// ❌ 절대 금지!
// apps/api-bullmq/src/dto/bullmq.dto.ts
export enum ReservationStatus {
  WAITING = 'WAITING',
  ACTIVE = 'ACTIVE', // Entity와 다른 값!
}
```

### ❌ 서비스 파일에서 Enum 정의

```typescript
// ❌ 금지!
// apps/api-bullmq/src/services/bullmq.service.ts
enum ReservationStatus {
  PENDING = 'pending',
  DONE = 'done',
}
```

### ❌ 컨트롤러에서 Enum 정의

```typescript
// ❌ 금지!
// apps/api-bullmq/src/controllers/bullmq.controller.ts
const STATUS = {
  WAITING: 'waiting',
  COMPLETED: 'completed',
};
```

## ✅ 권장 패턴

### Pattern 1: Re-export in DTO

```typescript
// apps/api-bullmq/src/dto/bullmq.dto.ts
import { ReservationStatus, JobType } from '@libs/entities/bullmq-service';

// Re-export for convenience
export { ReservationStatus, JobType };

export class UpdateReservationDto {
  @IsEnum(ReservationStatus)
  status: ReservationStatus;
}
```

### Pattern 2: Direct Import

```typescript
// apps/api-bullmq/src/services/bullmq.service.ts
import { ReservationStatus, JobType } from '@libs/entities/bullmq-service';

export class BullMQService {
  async updateStatus(id: string, status: ReservationStatus) {
    // ...
  }
}
```

### Pattern 3: Type-safe Query Params

```typescript
// apps/api-bullmq/src/controllers/bullmq.controller.ts
import { ReservationStatus } from '@libs/entities/bullmq-service';

@Get('reservations')
async listReservations(
  @Query('status') status?: ReservationStatus
) {
  // TypeScript가 자동으로 타입 체크
}
```

## 🔍 중복 Enum 찾기

```bash
# 프로젝트 전체에서 enum 정의 검색
grep -r "export enum" apps/ libs/entities/ | grep -i "status\|type"

# 특정 enum 검색
grep -r "enum ReservationStatus" backend/

# DTO에서 enum 정의 찾기 (제거 대상)
grep -r "export enum" apps/*/src/dto/
```

## 📚 현재 프로젝트 Enum 목록

### BullMQ Service

- **위치**: `libs/entities/bullmq-service/`
- **Enums**:
  - `ReservationStatus` (recording-reservation.entity.ts)
  - `JobType` (job-metadata.entity.ts)
- **Proto**: `libs/proto/bullmq-service/bullmq.proto`

### Camera Service

- **위치**: `libs/entities/camera-service/`
- **Enums**:
  - `DeviceStatus` (device.entity.ts)
  - `FirmwareUpdateStatus` (firmware-update.entity.ts)
  - `ModelStatus` (model.entity.ts)
  - `NetworkInterfaceType` (network-interface.entity.ts)

### Auth Service

- **위치**: `libs/entities/auth-service/`
- **Enums**:
  - `UserStatus` (user.entity.ts)
  - `ApiKeyStatus` (api-key.entity.ts)
  - `IPAccessControlType` (ip-access-control.entity.ts)

## 🛠️ Migration Guide

기존 중복 정의를 제거하는 방법:

### Step 1: Entity의 enum 확인

```typescript
// libs/entities/bullmq-service/recording-reservation.entity.ts
export enum ReservationStatus {
  WAITING = 'waiting',
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}
```

### Step 2: DTO 파일 수정

```typescript
// Before
export enum ReservationStatus {
  WAITING = 'WAITING',
  ACTIVE = 'ACTIVE',
}

// After
import { ReservationStatus } from '@libs/entities/bullmq-service';
export { ReservationStatus };
```

### Step 3: 빌드 및 테스트

```bash
npx nx build api-bullmq
npx nx test api-bullmq
```

## 📊 체크리스트

프로젝트에 새로운 enum을 추가할 때:

- [ ] Entity에 enum 정의
- [ ] Proto 파일에 대응하는 enum 추가 (gRPC 사용 시)
- [ ] Proto 컴파일 실행
- [ ] DTO/Service에서 Entity의 enum import
- [ ] 중복 정의 없는지 확인
- [ ] 빌드 테스트 통과
- [ ] 타입 체크 통과
- [ ] API 문서 업데이트

## 🎓 학습 자료

- [TypeORM Enum Column](https://typeorm.io/entities#enum-column-type)
- [TypeScript Enums](https://www.typescriptlang.org/docs/handbook/enums.html)
- [Protocol Buffers Enums](https://protobuf.dev/programming-guides/proto3/#enum)

## 🚀 자동화 도구

### ✅ 구현 완료

- [x] **Cursor AI 규칙**: 프로젝트 루트의 `.cursorrules` 파일에 enum 규칙 추가
- [x] **기여 가이드**: `CONTRIBUTING.md`에 enum 관리 규칙 문서화

### 📝 Cursor AI 연동

프로젝트에는 다음 파일들이 Cursor AI가 자동으로 읽고 따르도록 설정되어 있습니다:

1. **`.cursorrules`** (프로젝트 루트)
   - Cursor AI가 자동으로 읽는 규칙 파일
   - DTO에서 enum 정의 금지 규칙 포함
2. **`docs/CONTRIBUTING.md`**
   - 개발자 기여 가이드
   - PR 체크리스트 포함

3. **`docs/ENUM_BEST_PRACTICES.md`** (이 파일)
   - 상세한 enum 관리 가이드
   - 예제 코드 및 마이그레이션 가이드

### 🔜 향후 추가 예정

- [ ] ESLint 규칙: DTO에서 enum 정의 금지 (자동 검증)
- [ ] Pre-commit hook: enum 중복 체크
- [ ] CI/CD: Proto-Entity 동기화 검증
- [ ] 자동 문서 생성: enum 목록

## 📖 관련 문서

- **Cursor AI 규칙**: `/.cursorrules`
- **기여 가이드**: `/docs/CONTRIBUTING.md`
- **API 문서**: `/docs/API-DOCS-ACCESS-GUIDE.md`

---

**작성일**: 2025-10-13
**작성자**: AI Assistant
**버전**: 1.1.0
**최종 수정**: 2025-10-13 (Cursor AI 규칙 추가)
