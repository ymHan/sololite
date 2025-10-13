# 🔄 Saga 패턴 사용 분석

**분석 일시:** 2025-10-11 16:10:00  
**분석자:** Cursor AI Assistant

---

## 📊 현재 Saga 패턴 사용 현황

### ✅ Auth Service - Saga 패턴 사용 중

**사용 위치:** `apps/api-auth/src/services/auth.service.ts`

**사용 목적:**
- 로그인/회원가입 프로세스에서 여러 서비스 간 분산 트랜잭션 관리
- 롤백 기능으로 실패 시 일관성 보장

**주요 사용 시나리오:**
1. **로그인 프로세스**
   - 사용자 검증 (User Service 또는 Admin Service)
   - 세션 생성 (Session Service)
   - 로그인 시도 기록 (LoginAttempt)
   - 실패 시 자동 롤백

2. **회원가입 프로세스**
   - 사용자 생성
   - 기본 역할 부여
   - 환영 이메일 발송 (예정)
   - 실패 시 자동 롤백

**Saga Steps:**
```typescript
const loginSaga: SagaDefinition = {
  steps: [
    {
      name: 'validateUser',
      execute: async () => { /* 사용자 검증 */ },
      compensate: async () => { /* 보상 처리 */ }
    },
    {
      name: 'createSession',
      execute: async () => { /* 세션 생성 */ },
      compensate: async () => { /* 세션 삭제 */ }
    },
    {
      name: 'recordLoginAttempt',
      execute: async () => { /* 기록 */ },
      compensate: async () => { /* 기록 삭제 */ }
    }
  ]
};
```

---

### ❌ Camera Service - Saga 패턴 미사용

**현재 상태:**
- Camera Service는 Saga 패턴을 사용하지 않음
- 단순 CRUD 작업만 수행
- 트랜잭션은 TypeORM의 기본 트랜잭션만 사용

**이유:**
- Camera 작업은 대부분 단일 서비스 내에서 완료
- 다른 서비스와의 복잡한 조율이 필요 없음
- Saga의 오버헤드가 불필요

---

## 🤔 Camera Service에 Saga가 필요한 시나리오

### 가능한 사용 사례 (향후 고려)

#### 1. **카메라 등록 프로세스 (복잡한 경우)**
```
Step 1: Partner Service에서 파트너 검증
Step 2: Camera Service에서 디바이스 생성
Step 3: BullMQ Service에서 모니터링 큐 등록
Step 4: WZA Service에서 스트림 채널 생성

실패 시 → 모든 단계 롤백
```

#### 2. **카메라 삭제 프로세스 (의존성 있는 경우)**
```
Step 1: 진행 중인 녹화 중지 (BullMQ Service)
Step 2: 활성 스트림 종료 (WZA Service)
Step 3: 디바이스 soft delete (Camera Service)
Step 4: 권한 회수 (Auth Service)

실패 시 → 롤백
```

#### 3. **펌웨어 업데이트 프로세스**
```
Step 1: 펌웨어 다운로드 (File Upload Service)
Step 2: 체크섬 검증 (Camera Service)
Step 3: 카메라로 전송 (외부 API)
Step 4: 업데이트 상태 기록 (Camera Service)

실패 시 → 이전 버전 복구
```

---

## 📊 Auth Service vs Camera Service 비교

| 항목 | Auth Service | Camera Service |
|------|-------------|----------------|
| **Saga 패턴** | ✅ 사용 중 | ❌ 미사용 |
| **다중 서비스 호출** | ✅ Admin, User, Session 조율 | ❌ 단일 서비스 |
| **트랜잭션 복잡도** | 🔴 높음 (3-4 단계) | 🟢 낮음 (1-2 단계) |
| **롤백 필요성** | 🔴 필수 (보안) | 🟡 선택적 |
| **실패 영향** | 🔴 치명적 (인증 실패) | 🟡 중간 (재시도 가능) |

---

## 💡 권장사항

### Camera Service - 현재 구조 유지 권장 ✅

**이유:**
1. **단순성:** 대부분의 카메라 작업은 단일 서비스 내에서 완료
2. **성능:** Saga 오버헤드 없이 빠른 응답
3. **유지보수:** 코드 복잡도 낮음
4. **오류 처리:** TypeORM의 트랜잭션으로 충분

**예외 상황 (향후 Saga 도입 고려):**
- 카메라 등록 시 Partner Service 검증 + BullMQ 큐 등록 + WZA 스트림 채널 생성이 **필수**가 되는 경우
- 펌웨어 업데이트가 여러 서비스와 조율이 필요한 경우
- 카메라 삭제 시 연관된 모든 리소스를 원자적으로 정리해야 하는 경우

---

## 🔍 현재 Camera Service의 트랜잭션 처리

### 단순 CRUD
```typescript
async createDevice(data: CreateDeviceDto): Promise<Device> {
  // TypeORM이 자동으로 트랜잭션 처리
  const device = this.deviceRepository.create(data);
  return await this.deviceRepository.save(device);
}
```

### 관계형 데이터 처리
```typescript
async createDeviceWithNetwork(deviceData, networkData) {
  // 현재: 2번의 독립적인 API 호출
  // 1. POST /devices
  // 2. POST /devices/{id}/network-interfaces
  
  // 향후 Saga 패턴 도입 시:
  // - 두 작업을 하나의 Saga로 묶음
  // - Device 생성 실패 시 Network 생성 안 함
  // - Network 생성 실패 시 Device 롤백
}
```

---

## 🎯 결론

### 현재
- ✅ Auth Service: Saga 패턴 사용 (로그인/회원가입)
- ❌ Camera Service: Saga 패턴 미사용 (단순 CRUD)

### 향후 방향
- Camera Service는 **현재 구조 유지 권장**
- 복잡한 다중 서비스 조율이 필요한 경우에만 Saga 도입 검토
- 대부분의 카메라 작업은 TypeORM 트랜잭션으로 충분

---

**작성자:** Cursor AI Assistant  
**버전:** 1.0.0  
**참조:** `backend/libs/saga/` - Saga 패턴 라이브러리
