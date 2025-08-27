# API Auth Service

인증 서비스 API입니다.

## 🚀 기능

- 사용자 인증 (로그인/로그아웃)
- 사용자 회원가입
- JWT 토큰 관리
- 토큰 갱신
- 헬스 체크

## 📋 요구사항

- Node.js 18+
- PostgreSQL 12+
- NestJS 10+

## 🛠️ 설치 및 실행

### 1. 의존성 설치
```bash
npm install
```

### 2. 환경 변수 설정
`.env` 파일을 생성하고 다음 내용을 추가하세요:

```bash
# Service Configuration
SERVICE_NAME=api-auth-service
PORT=3005

# Database Configuration
DB_WRITE_HOST=localhost
DB_WRITE_PORT=5432
DB_NAME=pochak_auth_service
DB_USER=auth_app
DB_PASS=12345

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# Security Configuration
BCRYPT_ROUNDS=12
SESSION_SECRET=your-super-secret-session-key-here
```

### 3. 빌드
```bash
npm run build
```

### 4. 실행
```bash
npm run serve
```

## 📚 API 문서

서비스 실행 후 다음 URL에서 Swagger API 문서를 확인할 수 있습니다:

- **Swagger UI**: http://localhost:3005/api-docs

## 🔧 개발

### 개발 모드 실행
```bash
npm run serve:dev
```

### 테스트 실행
```bash
npm run test
```

### 린트 실행
```bash
npm run lint
```

## 📁 프로젝트 구조

```
src/
├── auth/           # 인증 관련 모듈
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   └── auth.module.ts
├── health/         # 헬스 체크 모듈
│   ├── health.controller.ts
│   └── health.module.ts
├── entities/       # 데이터베이스 엔티티
├── config/         # 설정 파일
├── app.module.ts   # 메인 모듈
└── main.ts         # 애플리케이션 진입점
```

## 🔐 인증 API

### POST /auth/login
사용자 로그인

### POST /auth/register
사용자 회원가입

### POST /auth/refresh
토큰 갱신

### POST /auth/logout
사용자 로그아웃

## 🏥 헬스 체크 API

### GET /health
서비스 상태 확인

### GET /health/config
설정 정보 조회 (개발 모드 전용)
