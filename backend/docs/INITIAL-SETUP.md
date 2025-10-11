# 🚀 SoloLite API 초기 설정 가이드

## 목차

- [개요](#개요)
- [시스템 요구사항](#시스템-요구사항)
- [초기 설정 단계](#초기-설정-단계)
- [시드 데이터](#시드-데이터)
- [첫 로그인](#첫-로그인)
- [보안 설정](#보안-설정)
- [FAQ](#faq)

---

## 개요

이 문서는 SoloLite API 시스템을 처음 설치하고 설정하는 방법을 설명합니다.

---

## 시스템 요구사항

### 필수 요구사항

- **Node.js**: v18.0.0 이상
- **pnpm**: v8.0.0 이상
- **PostgreSQL**: v14 이상
- **Redis**: v6 이상 (선택사항)

### 권장 사양

- **CPU**: 4 Core 이상
- **RAM**: 8GB 이상
- **Storage**: 50GB 이상 SSD

---

## 초기 설정 단계

### 1단계: 저장소 클론 및 의존성 설치

```bash
# 저장소 클론
git clone https://github.com/yourusername/sololite.git
cd sololite/backend

# 의존성 설치
pnpm install
```

### 2단계: 환경 변수 설정

```bash
# .env.local 파일 생성
cp .env.example .env.local

# 필수 환경 변수 설정
vim .env.local
```

**필수 환경 변수:**

```bash
# 데이터베이스
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_secure_password
DB_NAME=sololite

# JWT 설정
JWT_SECRET=your_very_long_and_secure_secret_key_here
JWT_EXPIRATION=7d

# Admin 데이터베이스
DB_ADMIN_NAME=sololite_admin

# Auth 데이터베이스
DB_AUTH_NAME=sololite_auth

# Partner 데이터베이스
DB_PARTNER_NAME=sololite_partner

# Camera 데이터베이스
DB_CAMERA_NAME=sololite_camera
```

### 3단계: 데이터베이스 생성

```bash
# PostgreSQL에 접속
psql -U postgres

# 데이터베이스 생성
CREATE DATABASE sololite_admin;
CREATE DATABASE sololite_auth;
CREATE DATABASE sololite_partner;
CREATE DATABASE sololite_camera;
CREATE DATABASE sololite_bullmq;
CREATE DATABASE sololite_wza_monitor;
CREATE DATABASE sololite_file_upload;
CREATE DATABASE sololite_saga;

# 종료
\q
```

또는 스크립트 사용:

```bash
./scripts/init-schema.sh
```

### 4단계: 마이그레이션 실행

```bash
# 모든 데이터베이스 마이그레이션
pnpm migration:run:all

# 또는 개별 실행
pnpm migration:admin:run
pnpm migration:auth:run
pnpm migration:partner:run
# ...
```

### 5단계: 시드 데이터 실행 ⭐

```bash
# Admin 서비스 시드 데이터 (필수!)
pnpm seed:admin

# 출력 예시:
# 🌱 Starting Admin Service seed data...
# ✅ Super Admin created:
#    Username: root
#    Email: admin@sololite.com
#    Password: Admin@1234!
#    🔒 IMPORTANT: Change this password immediately after first login!
```

### 6단계: 서비스 빌드 및 시작

```bash
# 프로덕션 빌드
pnpm build:all

# 개발 모드로 시작
pnpm start:dev

# 또는 프로덕션 모드
pnpm start:all
```

### 7단계: 서비스 확인

```bash
# 상태 확인
./scripts/service-manager.sh status

# 헬스체크
curl http://localhost:3000/api/v1/health
```

---

## 시드 데이터

### 생성되는 초기 데이터

#### 🔐 Super Admin 계정

| 항목         | 값                   |
| ------------ | -------------------- |
| **Username** | `root`               |
| **Email**    | `admin@sololite.com` |
| **Password** | `Admin@1234!`        |
| **Role**     | `SUPER_ADMIN`        |

#### ⚙️ 시스템 설정

- 보안 정책 (비밀번호, 세션, 로그인 제한)
- API 제한 (Rate Limiting, 페이지 크기)
- 파트너 정책 (승인, 할당량)
- 파일 업로드 제한
- 모니터링 설정

---

## 첫 로그인

### 1. Admin Portal 접속

```
URL: https://admin.yourdomain.com
Username: root
Password: Admin@1234!
```

### 2. API로 로그인

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "root",
    "password": "Admin@1234!"
  }'
```

**응답:**

```json
{
  "success": true,
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 3600,
  "user": {
    "id": "user-uuid",
    "username": "root",
    "email": "admin@sololite.com",
    "role": "SUPER_ADMIN"
  }
}
```

### 3. 비밀번호 변경 (필수!)

```bash
curl -X PUT http://localhost:3000/api/v1/admin/users/me/password \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "Admin@1234!",
    "newPassword": "YourNewSecurePassword123!@#",
    "confirmPassword": "YourNewSecurePassword123!@#"
  }'
```

---

## 보안 설정

### 필수 보안 체크리스트

#### 1. 비밀번호 변경 ⚠️

```bash
# Super Admin 비밀번호 즉시 변경
# 강력한 비밀번호 사용:
# - 최소 12자 이상
# - 대문자, 소문자, 숫자, 특수문자 포함
# - 사전 단어 사용 금지
```

#### 2. JWT Secret 변경

```bash
# .env.local 파일
JWT_SECRET=your_very_long_and_random_secret_minimum_32_characters
```

새로운 Secret 생성:

```bash
openssl rand -base64 32
```

#### 3. 데이터베이스 비밀번호 변경

```bash
# PostgreSQL 비밀번호 변경
psql -U postgres
ALTER USER postgres WITH PASSWORD 'new_secure_password';
```

#### 4. CORS 설정

```bash
# .env.local 파일
CORS_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

#### 5. Rate Limiting 활성화

```bash
# .env.local 파일 (프로덕션)
RATE_LIMIT_MAX_REQUESTS=100
AUTH_RATE_LIMIT_MAX_REQUESTS=5
RATE_LIMIT_WINDOW_MS=900000
```

#### 6. Swagger 인증 활성화

```bash
# .env.local 파일
SWAGGER_ENABLED=true
SWAGGER_AUTH_ENABLED=true
SWAGGER_USER=admin
SWAGGER_PASSWORD=your_swagger_password
```

#### 7. HTTPS 설정 (프로덕션)

```bash
# Nginx + Let's Encrypt 사용
sudo certbot --nginx -d api.yourdomain.com
```

### 보안 권장사항

- [ ] 기본 비밀번호 변경
- [ ] JWT Secret 변경
- [ ] 데이터베이스 비밀번호 변경
- [ ] CORS 설정
- [ ] Rate Limiting 활성화
- [ ] Swagger 보안 설정
- [ ] HTTPS 적용
- [ ] 방화벽 설정
- [ ] 로그 모니터링 설정
- [ ] 백업 설정

---

## 프로덕션 체크리스트

### 배포 전

- [ ] 모든 환경 변수 설정 완료
- [ ] 데이터베이스 마이그레이션 완료
- [ ] 시드 데이터 실행 완료
- [ ] 보안 설정 완료
- [ ] 백업 시스템 구축
- [ ] 모니터링 설정
- [ ] 로그 설정
- [ ] SSL 인증서 설치

### 배포 후

- [ ] 헬스체크 확인
- [ ] API 테스트
- [ ] 성능 테스트
- [ ] 로그 확인
- [ ] 모니터링 대시보드 확인
- [ ] 백업 테스트
- [ ] 장애 대응 계획 수립

---

## FAQ

### Q1: 시드 데이터를 여러 번 실행해도 되나요?

**A**: 네, 안전합니다. 시드 스크립트는 중복 실행을 방지하도록 설계되었습니다. 이미 존재하는 데이터는 건너뜁니다.

### Q2: Super Admin 비밀번호를 잊어버렸어요.

**A**: 데이터베이스에서 직접 비밀번호를 재설정할 수 있습니다:

```bash
# 새 비밀번호 해시 생성 (Node.js)
node -e "const bcrypt = require('bcrypt'); bcrypt.hash('NewPassword123!', 10).then(console.log);"

# PostgreSQL에서 업데이트
psql -U postgres -d sololite_admin
UPDATE admin_users SET password = 'hash_from_above' WHERE username = 'root';
```

### Q3: 포트를 변경하려면?

**A**: `.env.local` 파일에서 포트 설정:

```bash
GATEWAY_PORT=3000
ADMIN_HTTP_PORT=3009
AUTH_HTTP_PORT=3008
# ...
```

### Q4: 데이터베이스를 초기화하려면?

**A**: 개발 환경에서만:

```bash
# 1. 데이터베이스 드롭
dropdb sololite_admin
dropdb sololite_auth
# ...

# 2. 재생성 및 마이그레이션
./scripts/init-schema.sh
pnpm migration:run:all
pnpm seed:admin
```

### Q5: 추가 관리자를 만들려면?

**A**: API 또는 시드 스크립트 수정:

```bash
# API로 생성 (Super Admin 권한 필요)
curl -X POST http://localhost:3000/api/v1/admin/users \
  -H "Authorization: Bearer SUPER_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newadmin",
    "email": "newadmin@example.com",
    "password": "SecurePassword123!",
    "firstName": "New",
    "lastName": "Admin",
    "role": "ADMIN"
  }'
```

---

## 다음 단계

초기 설정이 완료되었다면:

1. **파트너 관리 가이드** - [PARTNER-API-GUIDE.md](./PARTNER-API-GUIDE.md)
2. **API 문서** - `http://localhost:3000/api/v1/reference`
3. **프로덕션 배포** - [DEPLOYMENT.md](./DEPLOYMENT.md)
4. **모니터링 설정** - [MONITORING.md](./MONITORING.md)

---

## 지원

문제가 발생하면:

- **이슈 트래커**: https://github.com/yourusername/sololite/issues
- **이메일**: support@yourdomain.com
- **문서**: https://docs.yourdomain.com

---

_마지막 업데이트: 2025-10-11_  
_버전: 1.0.0_
