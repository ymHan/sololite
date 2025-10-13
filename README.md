# Arena Platform

**by Han Young Min (한영민) - Hogak Co., Ltd. (주식회사 호각) - Solo Development**

NestJS 기반의 마이크로서비스 모노레포 프로젝트 (한영민 개인 개발 프로젝트)

## 🚀 빠른 시작

```bash
# 의존성 설치
pnpm install

# 개발 서버 실행
pnpm run dev

# 빌드
pnpm run build:all
```

## 📋 필수 읽기

프로젝트에 기여하기 전에 반드시 다음 문서를 읽어주세요:

### 1. [기여 가이드 (docs/CONTRIBUTING.md)](./docs/CONTRIBUTING.md) ⭐️

- **필수:** 코드 작성 규칙
- **필수:** PR 체크리스트
- 개발 워크플로우

### 2. [Enum 관리 규칙 (docs/ENUM_BEST_PRACTICES.md)](./docs/ENUM_BEST_PRACTICES.md) 🚨

- **중요:** DTO에서 enum 정의 금지!
- Entity에서 enum import 방법
- 마이그레이션 가이드

### 3. [API 문서 가이드 (docs/API-DOCS-ACCESS-GUIDE.md)](./docs/API-DOCS-ACCESS-GUIDE.md)

- API 문서 접근 방법
- Swagger/Scalar 설정

### 4. [Cursor AI 규칙 (.cursorrules)](./.cursorrules)

- Cursor AI가 자동으로 따르는 규칙
- 코드 작성 시 자동 적용

## 🏗️ 프로젝트 구조

```
arena/                     # NestJS 모노레포 (Nx 워크스페이스)
├── apps/                  # 마이크로서비스
│   ├── api-admin/        # 관리자 API
│   ├── api-auth/         # 인증 서비스
│   ├── api-camera/       # 카메라 서비스
│   ├── api-gateway/      # API Gateway
│   └── ...
├── libs/                  # 공유 라이브러리
│   ├── entities/         # 👈 Entity 레이어 (enum 정의 위치)
│   ├── proto/            # gRPC proto 파일
│   ├── shared/           # 공통 코드
│   └── ...
├── sql/                   # 데이터베이스 스크립트
├── docs/                  # 📁 프로젝트 문서
│   ├── CONTRIBUTING.md   # 기여 가이드
│   ├── ENUM_BEST_PRACTICES.md  # Enum 관리 규칙
│   └── API-DOCS-ACCESS-GUIDE.md  # API 문서 가이드
├── .cursorrules           # Cursor AI 규칙
├── package.json           # 워크스페이스 루트 패키지
├── nx.json                # Nx 설정
└── README.md              # 이 문서
```

## 🚨 중요 규칙

### ❌ 절대 금지

```typescript
// DTO에서 enum 정의 금지!
export enum UserStatus {
  ACTIVE = 'active',
}
```

### ✅ 올바른 방법

```typescript
// Entity에서 import
import { UserStatus } from '@libs/entities/auth-service';
export { UserStatus };
```

상세 내용: [ENUM_BEST_PRACTICES.md](./docs/ENUM_BEST_PRACTICES.md)

## 🛠️ 기술 스택

- **Framework**: NestJS
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Communication**: gRPC (port 50051)
- **Monorepo**: Nx
- **Package Manager**: pnpm

## 📚 문서

모든 프로젝트 문서는 [`docs/`](./docs/) 디렉토리에 있습니다:

- [기여 가이드](./docs/CONTRIBUTING.md) - **시작 전 필독!**
- [Enum 관리 규칙](./docs/ENUM_BEST_PRACTICES.md) - **중요!**
- [API 문서 가이드](./docs/API-DOCS-ACCESS-GUIDE.md)

## 🤝 기여하기

1. 이 저장소를 Fork
2. Feature 브랜치 생성 (`git checkout -b feature/amazing-feature`)
3. **[CONTRIBUTING.md](./docs/CONTRIBUTING.md) 규칙 준수**
4. 변경 사항 커밋 (`git commit -m 'feat: Add amazing feature'`)
5. 브랜치에 Push (`git push origin feature/amazing-feature`)
6. Pull Request 생성

### PR 체크리스트

- [ ] DTO에 enum 정의 없음 (Entity에서 import만 사용)
- [ ] 빌드 성공
- [ ] 타입 체크 통과
- [ ] 린터 오류 없음

## 📝 라이선스

[라이선스 정보]

## 💬 문의

[문의 정보]
