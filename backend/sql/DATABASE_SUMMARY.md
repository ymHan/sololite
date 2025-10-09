# 데이터베이스 구조 요약

## 📊 전체 개요

SoloLite Backend는 마이크로서비스 아키텍처를 따르며, 각 서비스가 독립적인 데이터베이스를 사용합니다.

### 통계
- **총 데이터베이스**: 8개
- **총 DDL 라인**: ~7,470 라인
- **네이밍 컨벤션**: snake_case (PostgreSQL 표준)

---

## 🗂️ 데이터베이스 목록

| # | 데이터베이스 | 서비스 | DDL 라인 | 주요 스키마 |
|---|-------------|--------|----------|-------------|
| 1 | auth_service | 인증 서비스 | 1,472 | auth, security, audit |
| 2 | admin_service | 관리자 서비스 | 1,211 | admin, security, audit, system |
| 3 | camera_service | 카메라 서비스 | 1,813 | camera, audit |
| 4 | partner_service | 파트너 서비스 | 503 | partner, audit |
| 5 | bullmq_service | 작업 큐 서비스 | 673 | bullmq |
| 6 | wza_service | 스트리밍 모니터 | 1,203 | wza, audit |
| 7 | file_upload_service | 파일 업로드 | 193 | files, audit |
| 8 | saga_service | 분산 트랜잭션 | 402 | saga |

---

## 🔗 데이터베이스 간 관계

```
┌─────────────────┐
│  auth_service   │──┐
│  (사용자 인증)   │  │
└─────────────────┘  │
                     │
┌─────────────────┐  │  ┌─────────────────┐
│ admin_service   │  ├─→│ partner_service │
│ (관리자)        │  │  │ (파트너)        │
└─────────────────┘  │  └─────────────────┘
                     │
┌─────────────────┐  │
│ camera_service  │←─┘
│ (카메라)        │
└─────────────────┘
         ↓
┌─────────────────┐     ┌─────────────────┐
│  wza_service    │←───→│ bullmq_service  │
│ (스트리밍)      │     │ (작업 큐)       │
└─────────────────┘     └─────────────────┘
         ↑                      ↑
         │                      │
         └──────┬───────────────┘
                │
    ┌───────────────────────┐
    │  saga_service         │
    │  (분산 트랜잭션 조정)  │
    └───────────────────────┘
```

---

## 📦 공통 스키마 패턴

### 모든 엔티티의 기본 컬럼
```sql
id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
created_at  timestamptz NOT NULL DEFAULT now()
updated_at  timestamptz NOT NULL DEFAULT now()
deleted_at  timestamptz NULL  -- 소프트 삭제
```

### 감사 로그 (Audit Logs)
대부분의 서비스가 `audit` 스키마를 가지며:
```sql
audit.{service}_audit_logs
  - user_id / admin_id
  - action
  - resource_type
  - resource_id
  - ip_address
  - user_agent
  - created_at
```

### 보안 스키마 (Security)
auth_service와 admin_service는 `security` 스키마를 가집니다:
```sql
security.login_attempts     -- 로그인 시도 기록
security.api_keys           -- API 키 관리
security.ip_access_control  -- IP 접근 제어
security.security_policies  -- 보안 정책
security.revoked_tokens     -- 폐기된 토큰
```

---

## 🔑 주요 인덱스 전략

### 사용자 검색
```sql
CREATE INDEX idx_users_email ON auth.users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_partner ON auth.users(partner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON auth.users(status) WHERE deleted_at IS NULL;
```

### 세션 관리
```sql
CREATE INDEX idx_user_sessions_user ON auth.user_sessions(user_id);
CREATE INDEX idx_user_sessions_expires ON auth.user_sessions(expires_at);
CREATE INDEX idx_user_sessions_token ON auth.user_sessions(session_token_hash);
```

### 감사 로그
```sql
CREATE INDEX idx_audit_logs_user_action ON audit.audit_logs(user_id, action);
CREATE INDEX idx_audit_logs_resource ON audit.audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON audit.audit_logs(created_at DESC);
```

---

## 🚀 성능 최적화

### 파티셔닝
큰 테이블(감사 로그 등)은 날짜 기반 파티셔닝 고려:
```sql
-- 월별 파티셔닝 예시
CREATE TABLE audit.audit_logs_2025_01 PARTITION OF audit.audit_logs
FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
```

### 자동 정리
오래된 로그 자동 삭제:
```sql
-- 90일 이상 된 감사 로그 삭제
DELETE FROM audit.audit_logs 
WHERE created_at < NOW() - INTERVAL '90 days';
```

---

## 📈 용량 모니터링

### 데이터베이스 크기 확인
```bash
docker exec sololite-postgres-master psql -U postgres -c "
  SELECT 
    datname as database,
    pg_size_pretty(pg_database_size(datname)) as size
  FROM pg_database
  WHERE datname LIKE '%_service'
  ORDER BY pg_database_size(datname) DESC;
"
```

### 테이블 크기 확인
```bash
docker exec sololite-postgres-master psql -U postgres -d auth_service -c "
  SELECT 
    schemaname || '.' || tablename as table,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
  FROM pg_tables
  WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
  ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
  LIMIT 10;
"
```

---

## 🔄 백업 및 복구

### 전체 백업 (스키마 + 데이터)
```bash
# 모든 데이터베이스 백업
for db in auth_service admin_service camera_service partner_service \
          bullmq_service wza_service file_upload_service saga_service; do
    docker exec sololite-postgres-master pg_dump \
        -U postgres \
        -d "$db" \
        -F c \
        > "backups/${db}_$(date +%Y%m%d_%H%M%S).backup"
done
```

### 복구
```bash
# 백업에서 복구
docker exec -i sololite-postgres-master pg_restore \
    -U postgres \
    -d auth_service \
    -c \
    < backups/auth_service_20250109_120000.backup
```

---

## 📞 문의

DDL 관련 질문이나 스키마 변경이 필요한 경우:
1. Entity 파일 수정
2. TypeORM 마이그레이션 생성
3. DDL 재생성: `./scripts/generate-all-ddl.sh`

---

**생성일**: 2025-01-09  
**버전**: 1.0.0  
**상태**: ✅ 프로덕션 준비 완료

