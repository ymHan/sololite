# Solo Lite - MSA 데이터베이스 아키텍처

## 🎯 목표: 완전한 MSA를 위한 서비스별 독립 데이터베이스

### 📊 현재 구조 vs 목표 구조

#### 현재 (단일 DB)
```
sololite_db
├── auth_service.sql
├── bullmq_service.sql  
├── partner_service.sql
├── media_service.sql
├── camera_service.sql
└── wowza_service.sql
```

#### 목표 (서비스별 독립 DB)
```
auth_db          ← api-auth-service
bullmq_db        ← api-bullmq  
partner_db       ← api-partner
media_db         ← api-media
camera_db        ← api-camera
wowza_db         ← api-wowza
admin_db         ← api-admin
```

## 🏗️ 서비스별 데이터베이스 설계

### 1️⃣ **auth_db** (api-auth-service)
```sql
-- 사용자 인증 및 권한 관리
- users
- user_sessions  
- user_permissions
- auth_audit_logs
```

### 2️⃣ **bullmq_db** (api-bullmq)
```sql
-- 큐 및 예약 관리
- channels
- recording_reservations
- reservation_logs
- reservation_status (ENUM)
```

### 3️⃣ **partner_db** (api-partner)
```sql
-- 파트너/기관 관리
- partners
- partner_settings
- partner_permissions
- partner_usage
- partner_audit_logs
```

### 4️⃣ **media_db** (api-media)
```sql
-- 미디어 파일 관리
- videos
- clips
- thumbnails
- sprite_indexes
- media_audit_logs
```

### 5️⃣ **camera_db** (api-camera)
```sql
-- 카메라 및 스트리밍 관리
- cameras
- camera_settings
- streaming_sessions
- camera_audit_logs
```

### 6️⃣ **wowza_db** (api-wowza)
```sql
-- Wowza 서버 모니터링
- wowza_node
- wowza_metric
- wowza_metric_latest
```

## 🔄 데이터베이스 분리 전략

### Phase 1: 준비 단계
1. **서비스별 스키마 분리**
   - 각 서비스의 SQL 파일을 독립 DB용으로 수정
   - 공통 테이블 제거 (users, partners 등)

2. **환경변수 분리**
   - 각 서비스별 DB 연결 정보 설정
   - 서비스 간 통신을 위한 gRPC 설정

### Phase 2: 마이그레이션 단계
1. **새로운 DB 생성**
   ```bash
   # 각 서비스별 DB 생성
   createdb auth_db
   createdb bullmq_db
   createdb partner_db
   createdb media_db
   createdb camera_db
   createdb wowza_db
   ```

2. **데이터 마이그레이션**
   - 기존 데이터를 서비스별로 분리
   - 외래키 관계 해결

### Phase 3: 서비스 분리 단계
1. **서비스별 독립 배포**
   - 각 서비스가 자체 DB에만 접근
   - 서비스 간 통신은 gRPC 사용

2. **모니터링 및 최적화**
   - 각 DB별 성능 모니터링
   - 필요시 샤딩 또는 복제 설정

## 🔗 서비스 간 데이터 연동

### gRPC를 통한 데이터 조회
```typescript
// api-media에서 파트너 정보 조회
const partnerInfo = await this.partnerGrpcClient.getPartner(partnerId);

// api-bullmq에서 사용자 권한 확인  
const userPermissions = await this.authGrpcClient.getUserPermissions(userId);
```

### 이벤트 기반 데이터 동기화
```typescript
// 파트너 생성 시 다른 서비스에 알림
await this.eventBus.publish('partner.created', { partnerId, partnerData });
```

## 📈 장점

### 1️⃣ **완전한 서비스 독립성**
- 각 서비스가 자체 DB 스키마 변경 가능
- 서비스별 배포 및 확장 가능

### 2️⃣ **성능 최적화**
- 서비스별 DB 튜닝 가능
- 불필요한 조인 제거

### 3️⃣ **장애 격리**
- 한 서비스의 DB 장애가 다른 서비스에 영향 없음
- 서비스별 백업 및 복구 가능

### 4️⃣ **보안 강화**
- 서비스별 접근 권한 제어
- 민감한 데이터 격리

## ⚠️ 고려사항

### 1️⃣ **데이터 일관성**
- 분산 트랜잭션 복잡성
- 이벤트 기반 최종 일관성 필요

### 2️⃣ **운영 복잡성**
- 여러 DB 관리 필요
- 모니터링 및 백업 복잡성 증가

### 3️⃣ **개발 복잡성**
- 서비스 간 데이터 조회 시 gRPC 호출 필요
- 로컬 개발 환경 설정 복잡성

## 🚀 구현 로드맵

### Week 1-2: 설계 및 준비
- [ ] 서비스별 DB 스키마 설계
- [ ] 환경변수 구조 설계
- [ ] 마이그레이션 스크립트 작성

### Week 3-4: 개발 및 테스트
- [ ] 서비스별 DB 연결 설정
- [ ] gRPC 서비스 간 통신 구현
- [ ] 통합 테스트

### Week 5-6: 배포 및 최적화
- [ ] 스테이징 환경 배포
- [ ] 성능 테스트 및 최적화
- [ ] 프로덕션 배포

## 📝 결론

완전한 MSA로 전환하기 위해서는 **서비스별 독립 데이터베이스**가 필수입니다. 

현재 단일 DB 구조에서 점진적으로 분리하여 각 서비스의 독립성을 확보하고, gRPC를 통한 서비스 간 통신으로 데이터 연동을 구현하는 것이 최적의 접근 방법입니다.
