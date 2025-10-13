# 기여 가이드 (Contributing Guide)

**Arena Platform by Hogak Co., Ltd.**

Arena 프로젝트에 기여해 주셔서 감사합니다! 🎉

## 📋 목차

- [코드 작성 규칙](#코드-작성-규칙)
- [Enum 타입 관리](#enum-타입-관리)
- [개발 워크플로우](#개발-워크플로우)
- [PR 체크리스트](#pr-체크리스트)

## 🚨 필수 규칙

### Enum 타입 관리 (가장 중요!)

**❌ 절대 금지:**

- DTO, Service, Controller에서 enum 정의하지 마세요!
- 같은 enum을 여러 곳에 중복 정의하지 마세요!

**✅ 올바른 방법:**

- **Entity에만** enum 정의
- DTO에서는 Entity의 enum을 import

```typescript
// ❌ 잘못된 예 - DTO에서 enum 정의
// apps/api-admin/src/dto/admin.dto.ts
export enum AdminStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

// ✅ 올바른 예 - Entity에서 import
// apps/api-admin/src/dto/admin.dto.ts
import { AdminStatus } from '@libs/entities/admin-service';
export { AdminStatus };
```

**상세 가이드:** [`docs/ENUM_BEST_PRACTICES.md`](./ENUM_BEST_PRACTICES.md)

## 📁 프로젝트 구조

```
arena/                     # NestJS 모노레포 (Nx 워크스페이스)
├── apps/                  # 마이크로서비스
│   ├── api-admin/
│   ├── api-auth/
│   ├── api-camera/
│   └── ...
├── libs/                  # 공유 라이브러리
│   ├── entities/         # 👈 Entity 레이어 (enum 정의 위치)
│   ├── proto/            # gRPC proto 파일
│   └── shared/           # 공통 코드
├── sql/                   # 데이터베이스 스크립트
├── docs/                  # 📁 프로젝트 문서
│   ├── CONTRIBUTING.md   # 이 문서
│   ├── ENUM_BEST_PRACTICES.md  # Enum 관리 가이드
│   └── API-DOCS-ACCESS-GUIDE.md  # API 문서 가이드
├── .cursorrules           # Cursor AI 규칙
├── package.json           # 워크스페이스 루트
└── README.md              # 프로젝트 개요
```

## 🔄 개발 워크플로우

### 1. 새로운 Enum 추가하기

```bash
# 1단계: Entity에 enum 정의
vim libs/entities/{service-name}/*.entity.ts

# 2단계: Proto 파일 업데이트 (gRPC 사용시)
vim libs/proto/{service-name}/*.proto

# 3단계: Proto 컴파일
pnpm run proto:compile

# 4단계: DTO에서 import
# Entity에서 import만! 중복 정의 금지!

# 5단계: 빌드 테스트
pnpm run build:all

# 6단계: 타입 체크
npx tsc --noEmit
```

### 2. 중복 Enum 찾기

```bash
# DTO에서 enum 정의 찾기 (제거 대상)
grep -r "export enum" apps/*/src/dto/

# Entity에서 enum 찾기 (정의 위치 확인)
grep -r "export enum" libs/entities/
```

### 3. 기존 Enum 마이그레이션

1. Entity에 enum이 있는지 확인
2. 없으면 Entity에 추가
3. DTO에서 중복 정의 제거
4. DTO에서 Entity의 enum import
5. 빌드 및 테스트

## ✅ Pull Request 체크리스트

PR을 제출하기 전에 다음을 확인하세요:

### 필수 사항

- [ ] **DTO에 enum 정의 없음** (Entity에서 import만 사용)
- [ ] Entity enum과 Proto enum이 동기화됨 (gRPC 사용시)
- [ ] 빌드 성공 (`pnpm run build:all`)
- [ ] 타입 체크 통과 (`npx tsc --noEmit`)
- [ ] 린터 오류 없음
- [ ] 테스트 통과 (있는 경우)

### 권장 사항

- [ ] 의미 있는 커밋 메시지 작성
- [ ] 관련 이슈 번호 참조
- [ ] 변경 사항 문서화
- [ ] 코드 주석 추가 (복잡한 로직)

## 🎯 코드 품질 기준

### Naming Convention

- **파일명**: `kebab-case` (예: `admin.dto.ts`)
- **클래스명**: `PascalCase` (예: `AdminController`)
- **변수/함수**: `camelCase` (예: `getUserStatus`)
- **Enum값**:
  - Entity: `lowercase` 또는 `snake_case` (예: `'active'`, `'pending_approval'`)
  - Proto: `SCREAMING_SNAKE_CASE` (예: `USER_STATUS_ACTIVE`)

### Import 순서

```typescript
// 1. 외부 라이브러리
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

// 2. @libs/ 경로
import { AdminStatus } from '@libs/entities/admin-service';
import { LoggerService } from '@libs/shared';

// 3. 상대 경로
import { AdminDto } from './dto/admin.dto';
```

## 🐛 이슈 리포팅

버그를 발견하거나 기능 제안이 있다면:

1. 이슈 템플릿 사용
2. 재현 가능한 예제 제공
3. 환경 정보 포함 (OS, Node 버전 등)

## 🔐 보안

보안 취약점을 발견했다면:

- 공개 이슈로 리포팅하지 마세요
- 담당자에게 직접 연락

## 📚 추가 문서

- **Enum 관리**: [`ENUM_BEST_PRACTICES.md`](./ENUM_BEST_PRACTICES.md)
- **API 문서**: [`API-DOCS-ACCESS-GUIDE.md`](./API-DOCS-ACCESS-GUIDE.md)
- **프로젝트 개요**: [`../README.md`](../README.md)

## 💬 질문이 있나요?

- 팀 채널에 문의
- 이슈 생성
- Wiki 참조

---

**다시 한번 기여해 주셔서 감사합니다! 🙏**
