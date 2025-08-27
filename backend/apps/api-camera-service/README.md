# API Camera Service

카메라 디바이스와 모델을 관리하는 마이크로서비스입니다.

## 기능

### 디바이스 관리
- 카메라 디바이스 CRUD 작업
- 디바이스 상태 관리 (프로비저닝, 활성, 비활성, 폐기)
- 위치 정보 및 메타데이터 관리
- 태그 시스템

### 모델 관리
- 카메라 모델 CRUD 작업
- 제조사별 모델 카탈로그
- 기술 사양 관리 (해상도, FPS, 코덱 등)
- 마운트 타입 및 보호 등급

### 스트림 프로필
- 비디오 스트림 설정 관리
- 해상도, FPS, 품질 설정
- 코덱 및 프로토콜 지원

### 네트워크 인터페이스
- IP 주소 및 네트워크 설정
- 포트 및 프로토콜 관리
- 보안 설정

### 펌웨어 관리
- 디바이스 펌웨어 버전 관리
- 업데이트 이력 추적
- 롤백 지원

### 헬스 체크
- 서비스 상태 모니터링
- 데이터베이스 연결 상태 확인
- 시스템 리소스 모니터링

## 기술 스택

- **Framework**: NestJS
- **Database**: PostgreSQL with TypeORM
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest
- **Build Tool**: Nx

## 설치 및 실행

### 1. 의존성 설치
```bash
npm install
```

### 2. 환경 변수 설정
```bash
cp env.example .env.local
# .env.local 파일을 편집하여 실제 값으로 설정
```

### 3. 데이터베이스 마이그레이션
```bash
npm run migration:run
```

### 4. 개발 서버 실행
```bash
npm run serve:camera
```

### 5. 프로덕션 빌드
```bash
npm run build:camera
```

## API 엔드포인트

### 디바이스 관리
- `GET /api/v1/camera/devices` - 디바이스 목록 조회
- `GET /api/v1/camera/devices/:id` - 디바이스 상세 조회
- `POST /api/v1/camera/devices` - 디바이스 생성
- `PUT /api/v1/camera/devices/:id` - 디바이스 수정
- `DELETE /api/v1/camera/devices/:id` - 디바이스 삭제

### 모델 관리
- `GET /api/v1/camera/models` - 모델 목록 조회
- `GET /api/v1/camera/models/:id` - 모델 상세 조회
- `POST /api/v1/camera/models` - 모델 생성
- `PUT /api/v1/camera/models/:id` - 모델 수정
- `DELETE /api/v1/camera/models/:id` - 모델 삭제

### 헬스 체크
- `GET /health` - 서비스 상태 확인

## 데이터베이스 스키마

### 주요 테이블
- `devices` - 카메라 디바이스 정보
- `models` - 카메라 모델 정보
- `stream_profiles` - 스트림 설정
- `network_interfaces` - 네트워크 설정
- `firmwares` - 펌웨어 정보
- `health_checks` - 헬스 체크 기록

## 개발 가이드

### 새로운 기능 추가
1. 엔티티 정의 (`src/entities/`)
2. 서비스 로직 구현 (`src/camera/camera.service.ts`)
3. 컨트롤러 엔드포인트 추가 (`src/camera/camera.controller.ts`)
4. 테스트 작성

### 테스트 실행
```bash
# 단위 테스트
npm run test:camera

# 커버리지 포함 테스트
npm run test:camera -- --coverage
```

## 라이센스

이 프로젝트는 MIT 라이센스 하에 배포됩니다.
