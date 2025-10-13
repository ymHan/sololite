# 📚 Arena Platform 문서

**by Han Young Min (한영민) - Hogak Co., Ltd. (주식회사 호각) - Solo Development**

이 디렉토리에는 Arena 플랫폼의 모든 문서가 포함되어 있습니다.
**현재 한영민(Han Young Min) 혼자 개발 중인 프로젝트입니다.**

## 📋 문서 목록

### 🚨 필수 문서

1. **[CONTRIBUTING.md](./CONTRIBUTING.md)** ⭐️
   - 프로젝트 기여 가이드
   - **코드 작성 전 필수 읽기**
   - PR 체크리스트
   - 개발 워크플로우

2. **[ENUM_BEST_PRACTICES.md](./ENUM_BEST_PRACTICES.md)** 🔥
   - **Enum 관리 규칙 (가장 중요!)**
   - DTO에서 enum 정의 금지
   - Entity에서 enum import 방법
   - 마이그레이션 가이드

### 📖 참고 문서

3. **[API-DOCS-ACCESS-GUIDE.md](./API-DOCS-ACCESS-GUIDE.md)**
   - API 문서 접근 방법
   - Swagger/Scalar 설정 가이드
   - API 엔드포인트 문서화

4. **[API-CAMERA-DEVICES-MAPPING.md](./API-CAMERA-DEVICES-MAPPING.md)**
   - 카메라 디바이스 매핑 가이드
   - 카메라 모델 및 설정 정보

### 📝 개발 계획 문서

5. **[ENUM_REFACTORING_PLAN.md](./ENUM_REFACTORING_PLAN.md)**
   - Enum 리팩토링 계획
   - 마이그레이션 진행 상황

## 🎯 빠른 시작

프로젝트에 기여하기 전:

1. 📖 [CONTRIBUTING.md](./CONTRIBUTING.md) 읽기
2. 🚨 [ENUM_BEST_PRACTICES.md](./ENUM_BEST_PRACTICES.md) 숙지
3. 💻 코드 작성 시작

## 📁 문서 구조

```
docs/
├── README.md                         # 이 파일 (문서 인덱스)
│
├── 🚨 필수 문서
│   ├── CONTRIBUTING.md               # 기여 가이드 ⭐️
│   └── ENUM_BEST_PRACTICES.md        # Enum 관리 규칙 🔥
│
├── 📖 참고 문서
│   ├── API-DOCS-ACCESS-GUIDE.md      # API 문서 가이드
│   ├── API-CAMERA-DEVICES-MAPPING.md # 카메라 디바이스 매핑
│
└── 📝 개발 계획
    └── ENUM_REFACTORING_PLAN.md      # Enum 리팩토링 계획
```

## 🔗 관련 파일

프로젝트 루트에 있는 관련 파일들:

- **[../.cursorrules](../.cursorrules)**: Cursor AI 자동 규칙
- **[../README.md](../README.md)**: 프로젝트 개요

## 📝 문서 규칙

새로운 문서를 추가할 때:

1. 이 `docs/` 디렉토리에 배치
2. Markdown 형식 사용 (`.md`)
3. 명확한 제목과 목차 포함
4. 이 README.md에 링크 추가
5. 관련 문서에 상호 참조 추가

## 🤝 문서 기여

문서 개선 제안이 있다면:

1. 이슈 생성 또는 PR 제출
2. [CONTRIBUTING.md](./CONTRIBUTING.md) 규칙 준수
3. 명확하고 간결한 문서 작성
4. 예제 코드 포함 (가능한 경우)

---

**프로젝트로 돌아가기**: [../README.md](../README.md)
