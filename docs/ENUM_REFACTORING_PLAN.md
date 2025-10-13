# Enum 리팩토링 계획 (Refactoring Plan)

## 🎯 목표

프로젝트 전체에서 Enum 중복 정의를 제거하고 단일 진실 소스(Single Source of Truth) 원칙을 적용합니다.

## ✅ 완료된 작업

### 1. api-bullmq 서비스 (2025-10-13)

- [x] DTO에서 중복 정의 제거
- [x] Entity에서 import하도록 변경
- [x] Proto 파일 enum 동기화
- [x] ReservationStatus: RECORDING → PROCESSING 수정
- [x] 빌드 테스트 통과

**Before:**

```typescript
// apps/api-bullmq/src/dto/bullmq.dto.ts
export enum ReservationStatus {
  WAITING = 'WAITING',
  ACTIVE = 'ACTIVE', // ❌ Entity와 다름
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED', // ❌ Entity에 없음
}

export enum JobType {
  PROCESS_VIDEO = 'PROCESS_VIDEO', // ❌ Entity와 다름
  // ...
}
```

**After:**

```typescript
// apps/api-bullmq/src/dto/bullmq.dto.ts
import { ReservationStatus, JobType } from '@libs/entities/bullmq-service';
export { ReservationStatus, JobType }; // ✅ Entity에서 import
```

### 2. Proto 파일 동기화

- [x] ReservationStatus enum 업데이트
- [x] JobType enum 추가
- [x] JobMetadata 메시지 필드 확장
- [x] Proto 컴파일 완료

## 📋 향후 리팩토링 대상

### Priority 1: 즉시 수정 필요 (엔티티와 중복)

#### 1. Camera Service

**파일**: `apps/api-camera/src/dto/camera.dto.ts`

```typescript
// ❌ 중복 정의
export enum CameraStatus {
  PROVISIONED = 'provisioned',
  ACTIVE = 'active',
  // ...
}

export enum CameraType {
  IP = 'IP',
  ANALOG = 'ANALOG',
  // ...
}
```

**엔티티**: `libs/entities/camera-service/device.entity.ts`

```typescript
export enum DeviceStatus {
  provisioned = 'provisioned',
  active = 'active',
  // ...
}
```

**조치**:

```typescript
// ✅ 수정
import { DeviceStatus } from '@libs/entities/camera-service';
export { DeviceStatus as CameraStatus };
```

#### 2. Partner Service

**파일**: `apps/api-gateway/src/dto/partner.dto.ts`

```typescript
// ❌ 중복 정의
export enum PartnerType {
  ORGANIZATION = 'ORGANIZATION',
  // ...
}

export enum PartnerStatus {
  ACTIVE = 'ACTIVE',
  // ...
}
```

**엔티티**: `libs/entities/partner-service/partner.entity.ts`에 정의 확인 필요

**조치**: 엔티티 확인 후 import로 변경

#### 3. Admin Service

**파일**: `apps/api-admin/src/dto/admin.dto.ts`

```typescript
// ❌ 중복 정의
export enum AdminStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  // ...
}
```

**엔티티**: `libs/entities/admin-service/admin.entity.ts`

**조치**: 엔티티에서 import

### Priority 2: 엔티티 생성 필요

#### 1. File Upload Service

**파일**: `apps/api-file-upload/src/dto/file-upload.dto.ts`

```typescript
export enum FileType {
  IMAGE = 'image',
  VIDEO = 'video',
  // ...
}

export enum FileStatus {
  UPLOADING = 'uploading',
  COMPLETED = 'completed',
  // ...
}
```

**조치**:

1. Entity 생성: `libs/entities/file-upload-service/file.entity.ts`
2. Enum 이동
3. DTO에서 import

#### 2. Media Router Service

**파일**: `apps/api-media-router/src/dto/stream.dto.ts`

```typescript
export enum StreamType {
  RTMP = 'rtmp',
  HLS = 'hls',
  // ...
}

export enum StreamStatus {
  CREATED = 'created',
  ACTIVE = 'active',
  // ...
}
```

**조치**:

1. WZA Monitor Service의 Stream entity와 통합 여부 확인
2. 필요시 entity 생성 또는 기존 entity import

### Priority 3: DTO Only (유지 가능)

다음 enum들은 데이터베이스에 저장되지 않고 DTO에서만 사용되므로 현재 위치 유지 가능:

```typescript
// apps/api-camera/src/dto/create-model.dto.ts
export enum MountType {
  DOME = 'dome',
  BULLET = 'bullet',
  PTZ = 'ptz',
  OTHER = 'other',
}
```

단, 향후 엔티티로 이동 고려

## 📊 리팩토링 체크리스트

### Phase 1: api-bullmq (✅ 완료)

- [x] DTO enum 제거
- [x] Entity import
- [x] Proto 동기화
- [x] 빌드 테스트
- [x] 문서화

### Phase 2: Camera Service (진행 예정)

- [ ] DeviceStatus 확인
- [ ] CameraType → DeviceType 매핑
- [ ] DTO import 변경
- [ ] 빌드 테스트

### Phase 3: Partner Service (진행 예정)

- [ ] 엔티티 enum 확인
- [ ] DTO import 변경
- [ ] API Gateway DTO 업데이트
- [ ] 빌드 테스트

### Phase 4: Admin Service (진행 예정)

- [ ] AdminStatus 확인
- [ ] DTO import 변경
- [ ] 보안 DTO 통합
- [ ] 빌드 테스트

### Phase 5: File Upload Service (진행 예정)

- [ ] Entity 생성
- [ ] Enum 이동
- [ ] DTO 업데이트
- [ ] Proto 파일 추가
- [ ] 빌드 테스트

### Phase 6: Media Router Service (진행 예정)

- [ ] WZA Monitor와 통합 검토
- [ ] Entity 정의 또는 import
- [ ] DTO 업데이트
- [ ] 빌드 테스트

## 🔧 자동화 스크립트 (TODO)

```bash
#!/bin/bash
# enum-checker.sh
# DTO에서 enum 중복 정의를 찾아서 리포트

echo "🔍 Checking for duplicate enum definitions..."

# DTO에서 enum 정의 찾기
dto_enums=$(grep -r "export enum" apps/*/src/dto/ --include="*.ts")

# Entity에서 같은 이름의 enum 찾기
for enum_name in $(echo "$dto_enums" | grep -o "export enum [A-Za-z]*" | cut -d' ' -f3); do
  entity_match=$(grep -r "export enum $enum_name" libs/entities/ --include="*.ts")

  if [ -n "$entity_match" ]; then
    echo "⚠️  Duplicate enum found: $enum_name"
    echo "   DTO: $(echo "$dto_enums" | grep "enum $enum_name")"
    echo "   Entity: $entity_match"
    echo ""
  fi
done
```

## 📈 진행 상황

```
Progress: [████████░░░░░░░░░░] 40%

✅ Completed:
- api-bullmq service
- Proto files sync
- Documentation

🔄 In Progress:
- Camera service analysis

⏳ Pending:
- Partner service
- Admin service
- File upload service
- Media router service
- Automation scripts
```

## 🎓 학습 포인트

### 1. 왜 DTO에서 enum을 정의하면 안 되나요?

**문제점**:

- Entity와 값이 달라질 수 있음 (데이터 불일치)
- 유지보수 어려움 (2곳 수정 필요)
- 타입 안전성 저하
- 데이터베이스와 API 스키마 불일치

**해결책**:
Entity를 단일 진실 소스로 사용

### 2. Proto enum vs Entity enum

**Proto (gRPC)**:

```protobuf
enum ReservationStatus {
  RESERVATION_STATUS_UNSPECIFIED = 0;
  RESERVATION_STATUS_WAITING = 1;
  RESERVATION_STATUS_PROCESSING = 2;
}
```

**Entity (TypeORM)**:

```typescript
export enum ReservationStatus {
  WAITING = 'waiting',
  QUEUED = 'queued',
  PROCESSING = 'processing',
}
```

**차이점**:

- Proto: 숫자 값, SCREAMING_SNAKE_CASE
- Entity: 문자열 값, lowercase/snake_case

**동기화 방법**:

- Proto 수정 → 컴파일 → Entity 확인 → 값 일치 확인

## 📚 참고 자료

- [ENUM_BEST_PRACTICES.md](./ENUM_BEST_PRACTICES.md)
- [TypeORM Enum Column](https://typeorm.io/entities#enum-column-type)
- [NestJS Best Practices](https://docs.nestjs.com/techniques/database#repository-pattern)

---

**최종 업데이트**: 2025-10-13  
**담당자**: Development Team  
**상태**: 진행 중 (40% 완료)
