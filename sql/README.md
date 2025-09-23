# SoloLite 데이터베이스 스키마

이 디렉토리는 SoloLite 백엔드의 마이크로서비스별 데이터베이스 스키마를 포함합니다.

## 📁 파일 구조

### 🔐 **auth_service.sql**
- **역할**: 인증 및 권한 관리
- **주요 테이블**: 
  - `users` - 사용자 정보
  - `roles` - 역할 관리
  - `permissions` - 권한 정의
  - `api_keys` - API 키 관리
  - `revoked_tokens` - 리보크된 토큰
  - `camera_credentials` - 카메라 인증 정보
- **특징**: JWT 토큰, API 키, 사용자 세션 관리
- **시드 데이터**: 기본 사용자 역할, 권한, 시스템 설정 포함

### 👨‍💼 **admin_service.sql**
- **역할**: 관리자 및 시스템 관리
- **주요 테이블**:
  - `admins` - 관리자 계정
  - `admin_roles` - 관리자 역할
  - `admin_permissions` - 관리자 권한
  - `admin_api_keys` - 관리자 API 키
  - `system_settings` - 시스템 설정
- **특징**: 관리자 권한, 시스템 설정, 감사 로그
- **시드 데이터**: 기본 관리자 계정, 역할, 권한 포함

### 🤝 **partner_service.sql**
- **역할**: 파트너 관리 및 권한
- **주요 테이블**:
  - `partners` - 파트너 정보
  - `partner_permissions` - 파트너 권한
  - `partner_settings` - 파트너 설정
  - `partner_usage` - 사용량 추적
  - `partner_audit_logs` - 감사 로그
- **특징**: 파트너별 권한, 사용량 모니터링, API 키 관리
- **시드 데이터**: 시스템 파트너, 기본 권한, 설정 포함

### 📹 **camera_service.sql**
- **역할**: 카메라 및 디바이스 관리
- **주요 테이블**:
  - `models` - 카메라 모델 카탈로그
  - `devices` - 카메라 장치 인벤토리
  - `network_interfaces` - 네트워크 인터페이스
  - `stream_profiles` - 스트림 프로필
  - `publish_targets` - 퍼블리시 타깃
  - `health_checks` - 헬스체크
- **특징**: 카메라 모델, 스트림 설정, 네트워크 관리
- **시드 데이터**: 일반적인 카메라 모델, 스트림 프로필, 퍼블리시 타깃 포함

### 🔄 **bullmq_service.sql**
- **역할**: 백그라운드 작업 큐 관리
- **주요 테이블**:
  - `jobs` - 작업 큐
  - `job_logs` - 작업 로그
  - `queue_stats` - 큐 통계
  - `failed_jobs` - 실패한 작업
- **특징**: 작업 스케줄링, 큐 모니터링, 실패 처리
- **시드 데이터**: 불필요 (런타임에 동적 생성)

### 📊 **wza_service.sql**
- **역할**: Wowza 서버 관리
- **주요 테이블**:
  - `wowza_nodes` - Wowza 노드
  - `wowza_applications` - Wowza 애플리케이션
  - `wowza_streams` - 스트림 관리
  - `wowza_metrics` - 메트릭 데이터
- **특징**: Wowza 서버 관리, 스트림 모니터링
- **시드 데이터**: 기본 Wowza 서버, 모니터링 설정, 알림 설정 포함

### 🔄 **saga_service.sql**
- **역할**: 분산 트랜잭션 관리 (Saga 패턴)
- **주요 테이블**:
  - `saga_instances` - Saga 인스턴스
  - `saga_steps` - Saga 단계
  - `saga_compensations` - 보상 트랜잭션
  - `saga_logs` - Saga 로그
- **특징**: 분산 트랜잭션, 보상 로직, 상태 관리
- **시드 데이터**: 불필요 (런타임에 동적 생성)

## 🌱 시드 데이터 (Seed Data)

각 서비스별로 필요한 초기 데이터가 포함되어 있습니다:

### ✅ **시드 데이터 포함 서비스**
- **auth_service.sql**: 기본 사용자 역할, 권한, 시스템 설정
- **admin_service.sql**: 기본 관리자 계정, 역할, 권한
- **partner_service.sql**: 시스템 파트너, 기본 권한, 설정
- **camera_service.sql**: 일반적인 카메라 모델, 스트림 프로필, 퍼블리시 타깃
- **wza_service.sql**: 기본 Wowza 서버, 모니터링 설정, 알림 설정

### ❌ **시드 데이터 불필요 서비스**
- **bullmq_service.sql**: 작업 큐는 런타임에 동적으로 생성됨
- **saga_service.sql**: 분산 트랜잭션 상태는 런타임에 관리됨

## 🚀 사용 방법

### 1. 데이터베이스 생성
```bash
# 각 서비스별 데이터베이스 생성
createdb -h <host> -U <user> auth_service
createdb -h <host> -U <user> admin_service
createdb -h <host> -U <user> partner_service
createdb -h <host> -U <user> camera_service
createdb -h <host> -U <user> bullmq_service
createdb -h <host> -U <user> wza_service
createdb -h <host> -U <user> saga_service
```

### 2. 스키마 적용
```bash
# 각 서비스별 스키마 적용
psql -h <host> -U <user> -d auth_service -f auth_service.sql
psql -h <host> -U <user> -d admin_service -f admin_service.sql
psql -h <host> -U <user> -d partner_service -f partner_service.sql
psql -h <host> -U <user> -d camera_service -f camera_service.sql
psql -h <host> -U <user> -d bullmq_service -f bullmq_service.sql
psql -h <host> -U <user> -d wza_service -f wza_service.sql
psql -h <host> -U <user> -d saga_service -f saga_service.sql
```

### 3. 환경변수 설정
```bash
# .env.local 파일에 데이터베이스 정보 설정
DB_WRITE_HOST=your_db_host
DB_WRITE_PORT=5432
DB_READ_HOST=your_db_host
DB_READ_PORT=5433
DB_USERNAME=postgres
DB_PASSWORD=your_password

# 서비스별 데이터베이스 이름
AUTH_DB_NAME=auth_service
ADMIN_DB_NAME=admin_service
PARTNER_DB_NAME=partner_service
CAMERA_DB_NAME=camera_service
BULLMQ_DB_NAME=bullmq_service
WZA_DB_NAME=wza_service
```

## 🔧 마이그레이션

### 새로운 마이그레이션 생성
```bash
# 마이그레이션 파일 생성
touch migrations/002_add_new_feature.sql

# 마이그레이션 실행
psql -h <host> -U <user> -d <database> -f migrations/002_add_new_feature.sql
```

### 스키마 업데이트
```bash
# 기존 스키마 백업
pg_dump -h <host> -U <user> -d <database> --schema-only > backup_$(date +%Y%m%d).sql

# 새로운 스키마 적용
psql -h <host> -U <user> -d <database> -f <new_schema>.sql
```

## 📊 모니터링

### 데이터베이스 상태 확인
```sql
-- 테이블 목록 확인
\dt

-- 인덱스 확인
\di

-- 함수 목록 확인
\df

-- 데이터베이스 크기 확인
SELECT pg_size_pretty(pg_database_size('database_name'));
```

### 성능 모니터링
```sql
-- 활성 연결 확인
SELECT * FROM pg_stat_activity;

-- 느린 쿼리 확인
SELECT query, mean_time, calls 
FROM pg_stat_statements 
ORDER BY mean_time DESC 
LIMIT 10;
```

## 🔐 보안

### 권한 관리
- 각 서비스별로 별도의 데이터베이스 사용자 생성 권장
- 최소 권한 원칙 적용
- 정기적인 권한 검토

### 백업
- 일일 자동 백업 설정
- 스키마 변경 전 백업 필수
- 복구 테스트 정기 수행

## 📝 주의사항

1. **스키마 변경 시**: 항상 백업을 먼저 생성하세요
2. **마이그레이션**: 프로덕션 환경에서는 점진적 마이그레이션 권장
3. **인덱스**: 대용량 테이블의 인덱스 생성은 오프 피크 시간에 수행
4. **트리거**: 트리거 함수 변경 시 의존성 확인 필요

---

**생성일**: 2024-09-23  
**버전**: 1.0.0  
**마지막 업데이트**: 데이터베이스 스키마 덤프 및 정리
