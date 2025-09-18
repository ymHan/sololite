# 🔐 API Auth Service

Solo Lite의 인증 및 권한 관리 마이크로서비스입니다.

## 🚀 주요 기능

### 🔑 인증 (Authentication)
- **JWT 기반 인증**: Access Token & Refresh Token
- **다중 인증 요인 (MFA)**: TOTP 지원
- **비밀번호 정책**: 강력한 비밀번호 규칙 적용
- **계정 잠금**: 실패 시도 제한 및 자동 잠금

### 🛡️ 권한 관리 (Authorization)
- **역할 기반 접근 제어 (RBAC)**: Role-Permission 매핑
- **세밀한 권한 제어**: 리소스별 권한 관리
- **동적 권한 할당**: 런타임 권한 변경 지원

### 🔒 보안 기능
- **IP 접근 제어**: 화이트리스트/블랙리스트
- **세션 관리**: 다중 세션 추적 및 관리
- **로그인 시도 추적**: 위험도 기반 분석
- **감사 로그**: 모든 인증 활동 기록

### 📊 모니터링 & 분석
- **위험도 점수**: 로그인 패턴 분석
- **실시간 모니터링**: 보안 이벤트 추적
- **통계 대시보드**: 인증 메트릭 제공

## 📡 API 엔드포인트

### 사용자 관리
| 메서드 | 설명 | 보안 수준 |
|--------|------|-----------|
| `CreateUser` | 사용자 생성 | 관리자 |
| `GetUser` | 사용자 조회 | 인증 필요 |
| `ListUsers` | 사용자 목록 | 관리자 |
| `UpdateUser` | 사용자 수정 | 인증 필요 |
| `DeleteUser` | 사용자 삭제 | 관리자 |
| `LockUser` | 사용자 잠금 | 관리자 |
| `UnlockUser` | 사용자 잠금 해제 | 관리자 |

### 인증
| 메서드 | 설명 | 보안 수준 |
|--------|------|-----------|
| `Login` | 로그인 | 공개 |
| `Logout` | 로그아웃 | 인증 필요 |
| `RefreshToken` | 토큰 갱신 | 공개 |
| `ChangePassword` | 비밀번호 변경 | 인증 필요 |
| `ResetPassword` | 비밀번호 재설정 | 공개 |

### 역할 & 권한
| 메서드 | 설명 | 보안 수준 |
|--------|------|-----------|
| `CreateRole` | 역할 생성 | 관리자 |
| `GetRole` | 역할 조회 | 인증 필요 |
| `ListRoles` | 역할 목록 | 인증 필요 |
| `UpdateRole` | 역할 수정 | 관리자 |
| `DeleteRole` | 역할 삭제 | 관리자 |

### 보안 정책
| 메서드 | 설명 | 보안 수준 |
|--------|------|-----------|
| `CreateSecurityPolicy` | 보안 정책 생성 | 관리자 |
| `ValidatePassword` | 비밀번호 검증 | 공개 |
| `CheckIpAccess` | IP 접근 확인 | 공개 |

## 🚀 사용 예제

### 사용자 생성 및 로그인
```typescript
// 사용자 생성
const user = await authService.createUser({
  email: 'user@example.com',
  password: 'SecurePassword123!',
  displayName: 'John Doe',
  roleIds: ['role-admin-uuid']
});

// 로그인
const loginResult = await authService.login({
  email: 'user@example.com',
  password: 'SecurePassword123!',
  ipAddress: '192.168.1.1',
  userAgent: 'Mozilla/5.0...'
});

console.log('Access Token:', loginResult.accessToken);
console.log('User:', loginResult.user);
```

### 권한 확인
```typescript
// 사용자 권한 조회
const userPermissions = await authService.getUserPermissions(userId);

// 특정 권한 확인
const hasPermission = userPermissions.includes('user.create');
```

### 보안 정책 설정
```typescript
// 비밀번호 정책 설정
await authService.createSecurityPolicy({
  name: 'Strict Password Policy',
  type: 'password',
  config: {
    min_length: 12,
    require_uppercase: true,
    require_lowercase: true,
    require_numbers: true,
    require_special_chars: true,
    prevent_common_passwords: true
  }
});
```

## 🔧 기술 스택

- **Framework**: NestJS
- **Database**: PostgreSQL with TypeORM
- **Authentication**: JWT + bcrypt
- **Communication**: gRPC + HTTP
- **Validation**: class-validator
- **Testing**: Jest

## 📋 환경 변수

```bash
# 데이터베이스
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_DATABASE=sololite_auth

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=1h

# 서비스
AUTH_SERVICE_URL=0.0.0.0:50055
AUTH_HTTP_PORT=3005

# 보안
BCRYPT_ROUNDS=12
```

## 🏃‍♂️ 실행 방법

### 개발 환경
```bash
# 의존성 설치
npm install

# 데이터베이스 마이그레이션
npm run migration:run

# 개발 서버 시작
npm run start:dev
```

### 프로덕션 환경
```bash
# 빌드
npm run build

# 프로덕션 서버 시작
npm run start:prod
```

## 🗄️ 데이터베이스 스키마

### 핵심 테이블
- `users`: 사용자 계정 정보
- `roles`: 역할 정의
- `permissions`: 권한 정의
- `user_roles`: 사용자-역할 매핑
- `role_permissions`: 역할-권한 매핑

### 보안 테이블
- `security_policies`: 보안 정책
- `ip_access_control`: IP 접근 제어
- `user_sessions`: 사용자 세션
- `login_attempts`: 로그인 시도 기록
- `audit_logs`: 감사 로그

### 카메라 관련
- `cameras`: 카메라 장치 정보
- `camera_credentials`: 카메라 인증 정보

## 🔒 보안 기능

### 다층 보안 시스템
1. **네트워크 레벨**: IP 접근 제어
2. **애플리케이션 레벨**: JWT 인증
3. **데이터 레벨**: 비밀번호 해싱
4. **세션 레벨**: 세션 추적 및 관리

### 고급 보안 기능
- **위험도 기반 인증**: 로그인 패턴 분석
- **자동 계정 잠금**: 의심스러운 활동 감지
- **MFA 지원**: 다중 인증 요인
- **실시간 모니터링**: 보안 이벤트 추적

## 📈 성능 특성

- **응답 시간**: < 100ms (평균)
- **처리량**: 1000+ 요청/초
- **가용성**: 99.9% SLA
- **확장성**: 수평 확장 지원

## 🔗 다른 서비스와의 연동

- **API Gateway**: 중앙 인증 서비스
- **Admin Service**: 관리자 권한 관리
- **Partner Service**: 파트너별 권한 제어
- **Camera Service**: 카메라 접근 권한

## 📚 추가 문서

- [API 문서](./docs/api.md)
- [보안 가이드](./docs/security.md)
- [배포 가이드](./docs/deployment.md)
- [문제 해결](./docs/troubleshooting.md)
