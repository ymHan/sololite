# API Admin Service 🛡️

Solo Lite의 **엔터프라이즈급 관리자 서비스**입니다. 관리자 계정, 역할/권한, API 키, 세션, 로그인 시도, 감사 로그 및 고급 보안 기능을 관리합니다.

## 🚀 주요 기능

### 🔐 **관리자 계정 관리**
- **승인 프로세스**: PENDING → ACTIVE 승인 시스템
- **계정 상태 관리**: ACTIVE, LOCKED, SUSPENDED, PENDING, EXPIRED
- **자동 잠금**: 실패 시도에 따른 자동 계정 잠금
- **비밀번호 정책**: 강도 검증, 만료 시각 관리
- **MFA 지원**: TOTP 기반 다중 인증

### 🛡️ **고급 보안 기능**
- **IP 접근 제어**: 화이트리스트/블랙리스트 관리
- **보안 정책**: 비밀번호, 로그인, API 정책 설정
- **위험도 분석**: 로그인 시도 위험도 점수
- **지리적 추적**: IP 기반 국가/도시 정보
- **디바이스 지문**: 디바이스 추적 및 관리

### 👥 **역할/권한 관리**
- **RBAC 시스템**: 역할 기반 접근 제어
- **역할 우선순위**: 역할 간 우선순위 시스템
- **권한 만료**: 시간 제한 권한 부여
- **시스템/사용자 구분**: 기본 데이터 보호

### 🔑 **API 키 관리**
- **범위 제한**: 세밀한 API 권한 제어
- **사용 추적**: 사용 횟수, IP, 시간 추적
- **만료 관리**: API 키 만료 시각 설정

### 📊 **세션 관리**
- **토큰 해시**: 안전한 세션 토큰 관리
- **리프레시 토큰**: 자동 토큰 갱신
- **지리적 정보**: 세션별 위치 추적
- **디바이스 관리**: 모바일/데스크톱 구분

### 📝 **감사 로그**
- **파티셔닝**: 월별 파티션으로 성능 최적화
- **변경 추적**: 변경 전/후 값 저장
- **레벨 분류**: INFO, WARNING, ERROR, CRITICAL
- **메타데이터**: 확장 가능한 메타데이터 저장

## 기술 스택

- **NestJS**: Node.js 프레임워크
- **TypeORM**: ORM
- **gRPC**: 마이크로서비스 통신
- **PostgreSQL**: 데이터베이스
- **bcrypt**: 비밀번호 해싱
- **Nx**: 모노레포 관리

## 📡 API 엔드포인트

### 🔐 **관리자 계정 관리**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `CreateAdmin` | 관리자 생성 (PENDING 상태) | 🔒 HIGH |
| `GetAdmin` | 관리자 조회 | 🔒 MEDIUM |
| `ListAdmins` | 관리자 목록 조회 | 🔒 MEDIUM |
| `UpdateAdmin` | 관리자 정보 수정 | 🔒 HIGH |
| `DeleteAdmin` | 관리자 삭제 (Soft Delete) | 🔒 HIGH |
| `ApproveAdmin` | 관리자 승인 (PENDING → ACTIVE) | 🔒 CRITICAL |
| `LockAdmin` | 관리자 계정 잠금 | 🔒 CRITICAL |
| `UnlockAdmin` | 관리자 계정 잠금 해제 | 🔒 CRITICAL |
| `LoginAdmin` | 관리자 로그인 (통합 보안) | 🔒 CRITICAL |

### 👥 **역할 관리**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `CreateAdminRole` | 역할 생성 (우선순위 설정) | 🔒 HIGH |
| `GetAdminRole` | 역할 조회 | 🔒 MEDIUM |
| `ListAdminRoles` | 역할 목록 조회 | 🔒 MEDIUM |
| `UpdateAdminRole` | 역할 수정 | 🔒 HIGH |
| `DeleteAdminRole` | 역할 삭제 (Soft Delete) | 🔒 HIGH |

### 🔑 **권한 관리**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `CreateAdminPermission` | 권한 생성 (카테고리 분류) | 🔒 HIGH |
| `GetAdminPermission` | 권한 조회 | 🔒 MEDIUM |
| `ListAdminPermissions` | 권한 목록 조회 | 🔒 MEDIUM |
| `UpdateAdminPermission` | 권한 수정 | 🔒 HIGH |
| `DeleteAdminPermission` | 권한 삭제 (Soft Delete) | 🔒 HIGH |

### 🔐 **API 키 관리**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `CreateAdminApiKey` | API 키 생성 (범위 제한) | 🔒 HIGH |
| `GetAdminApiKey` | API 키 조회 | 🔒 MEDIUM |
| `ListAdminApiKeys` | API 키 목록 조회 | 🔒 MEDIUM |
| `UpdateAdminApiKey` | API 키 수정 | 🔒 HIGH |
| `DeleteAdminApiKey` | API 키 삭제 (Soft Delete) | 🔒 HIGH |

### 📊 **세션 관리**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `GetAdminSession` | 세션 조회 (지리적 정보) | 🔒 MEDIUM |
| `ListAdminSessions` | 세션 목록 조회 | 🔒 MEDIUM |

### 🔍 **로그인 시도 관리**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `GetAdminLoginAttempt` | 로그인 시도 조회 | 🔒 MEDIUM |
| `ListAdminLoginAttempts` | 로그인 시도 목록 조회 | 🔒 MEDIUM |

### 📝 **감사 로그 관리**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `GetAdminAuditLog` | 감사 로그 조회 | 🔒 MEDIUM |
| `ListAdminAuditLogs` | 감사 로그 목록 조회 | 🔒 MEDIUM |

### 🛡️ **보안 정책 관리**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `CreateSecurityPolicy` | 보안 정책 생성 | 🔒 CRITICAL |
| `GetSecurityPolicy` | 보안 정책 조회 | 🔒 HIGH |
| `ListSecurityPolicies` | 보안 정책 목록 조회 | 🔒 HIGH |
| `UpdateSecurityPolicy` | 보안 정책 수정 | 🔒 CRITICAL |
| `DeleteSecurityPolicy` | 보안 정책 삭제 | 🔒 CRITICAL |
| `ValidatePassword` | 비밀번호 강도 검증 | 🔒 MEDIUM |

### 🌐 **IP 접근 제어**
| 메서드 | 설명 | 보안 레벨 |
|--------|------|-----------|
| `CreateIpAccessControl` | IP 접근 제어 규칙 생성 | 🔒 HIGH |
| `GetIpAccessControl` | IP 접근 제어 규칙 조회 | 🔒 MEDIUM |
| `ListIpAccessControls` | IP 접근 제어 목록 조회 | 🔒 MEDIUM |
| `CheckIpAccess` | IP 접근 권한 확인 | 🔒 HIGH |
| `AddToWhitelist` | 화이트리스트 추가 | 🔒 HIGH |
| `AddToBlacklist` | 블랙리스트 추가 | 🔒 HIGH |

## 🚀 사용 예제

### **1. 관리자 생성 및 승인**
```typescript
// 1. 관리자 생성 (PENDING 상태)
const createAdminResponse = await adminService.create({
  email: 'newadmin@company.com',
  displayName: 'New Admin',
  password: 'SecurePass123!',
  status: AdminStatus.PENDING,
});

// 2. 관리자 승인 (SUPER_ADMIN만 가능)
const approveResponse = await adminService.approveAdmin({
  adminId: createAdminResponse.admin.id,
  reason: 'Approved by supervisor',
});
```

### **2. 보안 정책 설정**
```typescript
// 비밀번호 정책 생성
const passwordPolicy = await securityPolicyService.create({
  name: 'password_policy',
  policyType: 'password',
  config: {
    min_length: 12,
    require_uppercase: true,
    require_lowercase: true,
    require_numbers: true,
    require_symbols: true,
    max_age_days: 90,
  },
});

// 비밀번호 검증
const validation = await securityPolicyService.validatePassword('MyPassword123!');
if (!validation.isValid) {
  console.log('Password errors:', validation.errors);
}
```

### **3. IP 접근 제어**
```typescript
// 화이트리스트 추가
await ipAccessControlService.addToWhitelist(
  '192.168.1.100',
  'Trusted office IP',
  new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30일 후 만료
);

// IP 접근 확인
const access = await ipAccessControlService.checkIpAccess({
  ipAddress: '192.168.1.100'
});
console.log('Access allowed:', access.allowed);
```

### **4. 통합 로그인 (보안 강화)**
```typescript
const loginResponse = await adminService.loginAdmin({
  email: 'admin@company.com',
  password: 'SecurePass123!',
  ipAddress: '192.168.1.100',
  userAgent: 'Mozilla/5.0...',
  deviceFingerprint: 'device123',
});

if (loginResponse.success) {
  console.log('Welcome:', loginResponse.admin.displayName);
} else {
  console.log('Login failed:', loginResponse.message);
}
```

## 🔒 보안 가이드

### **보안 레벨별 접근 제어**
- **🔒 CRITICAL**: 시스템 관리자만 접근 가능
- **🔒 HIGH**: 관리자 권한 필요
- **🔒 MEDIUM**: 인증된 사용자 접근 가능

### **권장 보안 설정**
```typescript
// 1. 강력한 비밀번호 정책
const passwordPolicy = {
  min_length: 12,
  require_uppercase: true,
  require_lowercase: true,
  require_numbers: true,
  require_symbols: true,
  max_age_days: 90,
};

// 2. 로그인 보안 정책
const loginPolicy = {
  max_attempts: 3,
  lockout_duration_minutes: 15,
  session_timeout_minutes: 60,
  max_sessions: 3,
  require_mfa: true,
};
```

## 📊 환경 변수

```env
# 서비스 설정
ADMIN_SERVICE_URL=0.0.0.0:50053

# 데이터베이스 설정
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=admin
DB_PASSWORD=password
DB_DATABASE=sololite_admin

# 보안 설정
JWT_SECRET=your-jwt-secret
BCRYPT_ROUNDS=12
```

## 실행 방법

### 개발 환경
```bash
nx serve api-admin
```

### 프로덕션 환경
```bash
nx build api-admin
npm run start:prod
```

## 데이터베이스 스키마

이 서비스는 `admin_service.sql`에 정의된 스키마를 사용합니다:

- `admins`: 관리자 계정
- `roles`: 역할 정의
- `permissions`: 권한 정의
- `role_permissions`: 역할-권한 매핑
- `admin_roles`: 관리자-역할 매핑
- `admin_api_keys`: 관리자 API 키
- `admin_sessions`: 관리자 세션
- `admin_login_attempts`: 로그인 시도 기록
- `audit_logs`: 감사 로그

## 보안 기능

- **비밀번호 해싱**: bcrypt를 사용한 안전한 비밀번호 저장
- **MFA 지원**: TOTP 기반 다중 인증
- **세션 관리**: 안전한 세션 추적 및 관리
- **API 키 관리**: 관리자용 API 키 생성 및 검증
- **로그인 시도 제한**: 무차별 대입 공격 방지
- **감사 로그**: 모든 관리자 행위 기록
- **Soft Delete**: 데이터 복구 가능한 삭제

## 개발 가이드

### 새로운 기능 추가
1. DTO 정의 (`src/dto/`)
2. Service 로직 구현 (`src/services/`)
3. Controller 메서드 추가 (`src/controllers/`)
4. Proto 파일 업데이트 (필요시)
5. 테스트 작성

### 데이터베이스 마이그레이션
1. `admin_service.sql` 스키마 수정
2. TypeORM 엔티티 업데이트
3. 마이그레이션 스크립트 생성
4. 테스트 환경에서 검증
