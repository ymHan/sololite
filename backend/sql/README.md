# 데이터베이스 DDL 파일

## 📚 개요

이 디렉토리는 SoloLite Backend 프로젝트의 모든 데이터베이스 스키마 정의(DDL)를 포함합니다.
각 마이크로서비스별로 독립적인 데이터베이스 스키마를 관리합니다.

## 📁 파일 목록

| 파일명 | 데이터베이스 | 설명 | 라인 수 |
|--------|-------------|------|---------|
| `auth_service-ddl.sql` | auth_service | 사용자 인증 및 권한 관리 | ~1,472 |
| `admin_service-ddl.sql` | admin_service | 관리자 계정 및 시스템 설정 | ~1,211 |
| `camera_service-ddl.sql` | camera_service | 카메라 디바이스 관리 | ~1,813 |
| `partner_service-ddl.sql` | partner_service | 파트너 조직 관리 | ~503 |
| `bullmq_service-ddl.sql` | bullmq_service | 작업 큐 및 스케줄링 | ~673 |
| `wza_service-ddl.sql` | wza_service | Wowza 스트리밍 서버 관리 | ~1,203 |
| `file_upload_service-ddl.sql` | file_upload_service | 파일 업로드 및 메타데이터 | ~193 |
| `saga_service-ddl.sql` | saga_service | 분산 트랜잭션 관리 | ~402 |

## 🔧 생성 방법

### 자동 생성 (권장)
```bash
# 모든 데이터베이스 DDL 생성
./scripts/generate-all-ddl.sh
```

### 수동 생성
```bash
# 특정 데이터베이스만 생성
docker exec sololite-postgres-master pg_dump \
  -U postgres \
  -d auth_service \
  --schema-only \
  --no-owner \
  --no-privileges \
  > sql/auth_service-ddl.sql
```

## 📊 데이터베이스별 상세 정보

### 1. auth_service (사용자 인증)
**스키마**: `auth`, `security`, `audit`

**주요 테이블**:
- `auth.users` - 사용자 계정
- `auth.user_sessions` - 활성 세션
- `auth.roles` - 역할 정의
- `auth.permissions` - 권한 정의
- `security.login_attempts` - 로그인 시도 기록
- `security.api_keys` - API 키 관리
- `security.revoked_tokens` - 폐기된 토큰

**기능**:
- JWT 기반 인증
- 역할 기반 접근 제어 (RBAC)
- 다단계 인증 (MFA)
- 세션 관리
- API 키 관리

### 2. admin_service (관리자)
**스키마**: `admin`, `security`, `audit`, `system`

**주요 테이블**:
- `admin.admins` - 관리자 계정
- `admin.admin_users` - 관리자 사용자
- `admin.admin_sessions` - 관리자 세션
- `admin.roles` - 역할
- `admin.permissions` - 권한
- `system.system_configs` - 시스템 설정
- `security.admin_api_keys` - 관리자 API 키
- `audit.admin_audit_logs` - 감사 로그

**기능**:
- 관리자 계정 관리
- 시스템 설정 관리
- 보안 정책 관리
- 감사 로그 추적

### 3. camera_service (카메라 디바이스)
**스키마**: `camera`, `audit`

**주요 테이블**:
- `camera.devices` - 카메라 디바이스
- `camera.models` - 카메라 모델 정보
- `camera.stream_profiles` - 스트리밍 프로필
- `camera.device_events` - 디바이스 이벤트
- `camera.firmware` - 펌웨어 정보
- `camera.publish_targets` - 퍼블리시 대상

**기능**:
- 카메라 디바이스 관리
- 모델별 기능 관리
- 스트림 프로필 설정
- 펌웨어 관리

### 4. partner_service (파트너)
**스키마**: `partner`, `audit`

**주요 테이블**:
- `partner.partners` - 파트너 조직
- `partner.partner_settings` - 파트너 설정
- `partner.partner_permissions` - 파트너 권한
- `partner.partner_usage` - 사용량 추적
- `audit.partner_audit_logs` - 감사 로그

**기능**:
- 파트너 조직 관리
- 사용량 추적 및 제한
- 권한 관리

### 5. bullmq_service (작업 큐)
**스키마**: `bullmq`

**주요 테이블**:
- `bullmq.channels` - 채널 정보
- `bullmq.recording_reservations` - 녹화 예약
- `bullmq.reservation_logs` - 예약 로그
- `bullmq.job_metadata` - 작업 메타데이터
- `bullmq.queue_statistics` - 큐 통계

**기능**:
- 녹화 예약 관리
- 작업 큐 관리
- 스케줄링

### 6. wza_service (Wowza 스트리밍)
**스키마**: `wza`, `audit`

**주요 테이블**:
- `wza.wowza_servers` - Wowza 서버
- `wza.streams` - 스트림 정보
- `wza.stream_health` - 스트림 상태
- `wza.server_health` - 서버 상태
- `wza.alerts` - 알림
- `wza.metrics` - 메트릭

**기능**:
- Wowza 서버 모니터링
- 스트림 상태 추적
- 알림 관리
- 성능 메트릭 수집

### 7. file_upload_service (파일 업로드)
**스키마**: `files`, `audit`

**주요 테이블**:
- `files.file_metadata` - 파일 메타데이터
- `audit.file_access_logs` - 파일 접근 로그

**기능**:
- 파일 업로드 관리
- 메타데이터 추적
- 접근 로그

### 8. saga_service (분산 트랜잭션)
**스키마**: `saga`

**주요 테이블**:
- `saga.saga_states` - Saga 상태 관리

**기능**:
- 분산 트랜잭션 조정
- Saga 패턴 구현
- 트랜잭션 보상 처리

## 🔄 DDL 재생성

### 전체 재생성
```bash
./scripts/generate-all-ddl.sh
```

### 개별 데이터베이스
```bash
docker exec sololite-postgres-master pg_dump \
  -U postgres \
  -d <database_name> \
  --schema-only \
  --no-owner \
  --no-privileges \
  > sql/<database_name>-ddl.sql
```

## 📌 네이밍 컨벤션

모든 DDL 파일은 PostgreSQL 표준을 따릅니다:
- **테이블명**: snake_case (예: `admin_users`, `user_sessions`)
- **컬럼명**: snake_case (예: `created_at`, `user_id`)
- **인덱스**: `idx_<table>_<columns>` (예: `idx_users_email`)
- **제약조건**: 
  - PK: `<table>_pkey`
  - FK: `<table>_<column>_fkey`
  - CHK: `chk_<table>_<description>`

## 🔍 DDL 파일 구조

각 DDL 파일은 다음 순서로 구성됩니다:

1. **스키마 생성** - CREATE SCHEMA 문
2. **확장 모듈** - CREATE EXTENSION 문
3. **사용자 정의 타입** - CREATE TYPE 문 (ENUM 등)
4. **함수** - CREATE FUNCTION 문
5. **테이블** - CREATE TABLE 문
6. **인덱스** - CREATE INDEX 문
7. **제약조건** - ALTER TABLE ... ADD CONSTRAINT 문
8. **트리거** - CREATE TRIGGER 문

## 📖 사용 예시

### DDL 파일로 데이터베이스 생성
```bash
# 새 데이터베이스 생성
docker exec sololite-postgres-master psql -U postgres -c "CREATE DATABASE new_auth_service;"

# DDL 파일 실행
docker exec -i sololite-postgres-master psql -U postgres -d new_auth_service < sql/auth_service-ddl.sql
```

### DDL 파일 비교
```bash
# 두 버전 비교
diff sql/auth_service-ddl.sql sql/auth_service-ddl-backup.sql
```

## ⚠️ 주의사항

1. **데이터 미포함**: DDL 파일은 스키마만 포함하며 데이터는 포함하지 않습니다.
2. **owner 제거**: `--no-owner` 옵션으로 소유자 정보 제거됨
3. **권한 제거**: `--no-privileges` 옵션으로 권한 정보 제거됨
4. **버전 관리**: DDL 파일은 Git으로 버전 관리되어야 합니다.

## 🔐 보안

- 비밀번호나 민감한 데이터는 포함되지 않습니다.
- 스키마 구조만 포함됩니다.
- 프로덕션 환경에서 사용 시 적절한 권한 설정 필요합니다.

## 📅 업데이트 정책

- **주기**: Entity 변경 시마다 재생성
- **버전 관리**: Git commit과 함께 DDL 파일 커밋
- **마이그레이션**: TypeORM 마이그레이션으로 스키마 변경 후 DDL 재생성

## 🛠️ 트러블슈팅

### DDL 생성 실패
```bash
# Docker 컨테이너 상태 확인
docker ps | grep postgres

# PostgreSQL 연결 테스트
docker exec sololite-postgres-master psql -U postgres -c "SELECT version();"
```

### 권한 문제
```bash
# 스크립트에 실행 권한 부여
chmod +x scripts/generate-all-ddl.sh
```

## 📚 참고 문서

- [PostgreSQL pg_dump 문서](https://www.postgresql.org/docs/current/app-pgdump.html)
- [TypeORM Migration 가이드](https://typeorm.io/migrations)
- [프로젝트 Entity 문서](../libs/entities/README.md)

---

**최종 업데이트**: 2025-01-09  
**DDL 버전**: snake_case 정규화 완료  
**상태**: ✅ 최신

