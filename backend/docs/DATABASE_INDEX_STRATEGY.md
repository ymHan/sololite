# SoloLite Backend 데이터베이스 인덱스 전략

> 작성일: 2025년 1월 1일  
> 버전: 1.0.0  
> 대상: PostgreSQL 14+

---

## 📋 목차

1. [개요](#개요)
2. [현재 인덱스 현황](#현재-인덱스-현황)
3. [쿼리 패턴 분석](#쿼리-패턴-분석)
4. [인덱스 전략](#인덱스-전략)
5. [성능 최적화 권장사항](#성능-최적화-권장사항)
6. [모니터링 및 유지보수](#모니터링-및-유지보수)

---

## 🎯 개요

### 목적
- 데이터베이스 쿼리 성능 최적화
- 인덱스 사용률 및 효과성 모니터링
- 확장성 고려한 인덱스 설계 가이드라인 제시

### 범위
- 8개 마이크로서비스의 62개 엔티티
- PostgreSQL 기반 인덱스 전략
- Read/Write 분리 아키텍처 고려

---

## 📊 현재 인덱스 현황

### 1. **Auth Service (인증 서비스)**

#### Users 테이블
```sql
-- 현재 인덱스
CREATE INDEX idx_users_partner_id ON auth.users(partner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON auth.users(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_email ON auth.users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_last_login_at ON auth.users(last_login_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_locked_until ON auth.users(locked_until) WHERE locked_until IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX idx_users_password_expires_at ON auth.users(password_expires_at) WHERE password_expires_at IS NOT NULL AND deleted_at IS NULL;
```

**분석**: ✅ **우수한 인덱스 설계**
- 소프트 삭제 고려한 조건부 인덱스
- 자주 조회되는 필드들에 대한 최적화
- 보안 관련 필드 인덱싱

### 2. **Camera Service (카메라 서비스)**

#### Devices 테이블
```sql
-- 현재 인덱스
CREATE INDEX idx_devices_partner_id ON camera.devices(partner_id);
CREATE INDEX idx_devices_status ON camera.devices(status);
CREATE INDEX idx_devices_camera_key ON camera.devices(camera_key);
```

**분석**: ⚠️ **개선 필요**
- 위치 기반 쿼리를 위한 공간 인덱스 부재
- 태그 검색을 위한 GIN 인덱스 필요

### 3. **WZA Monitor Service (Wowza 모니터링)**

#### Streams 테이블
```sql
-- 현재 인덱스
CREATE INDEX idx_streams_server_id ON wza_monitor_service.streams(server_id);
CREATE INDEX idx_streams_status ON wza_monitor_service.streams(status);
CREATE INDEX idx_streams_created_at ON wza_monitor_service.streams(created_at);
```

#### Server Health 테이블
```sql
-- 현재 인덱스
CREATE INDEX idx_server_health_server_id ON wza_monitor_service.server_health(server_id);
CREATE INDEX idx_server_health_status ON wza_monitor_service.server_health(status);
CREATE INDEX idx_server_health_last_check ON wza_monitor_service.server_health(last_check);
CREATE INDEX idx_server_health_created_at ON wza_monitor_service.server_health(created_at);
```

**분석**: ✅ **시간 기반 쿼리 최적화**
- 시계열 데이터 조회에 적합한 인덱스

### 4. **File Upload Service (파일 업로드)**

#### File Metadata 테이블
```sql
-- 현재 인덱스
CREATE INDEX idx_file_metadata_original_name_uploaded_by ON files.file_metadata(original_name, uploaded_by);
CREATE INDEX idx_file_metadata_file_type_created_at ON files.file_metadata(file_type, created_at);
CREATE INDEX idx_file_metadata_status_created_at ON files.file_metadata(status, created_at);
```

**분석**: ✅ **복합 인덱스 활용**
- 다중 컬럼 조회 최적화

---

## 🔍 쿼리 패턴 분석

### 1. **자주 사용되는 쿼리 패턴**

#### 인증 관련
```sql
-- 사용자 로그인 (가장 빈번)
SELECT * FROM auth.users WHERE email = ? AND deleted_at IS NULL;

-- 파트너별 사용자 목록
SELECT * FROM auth.users WHERE partner_id = ? AND deleted_at IS NULL ORDER BY created_at DESC;

-- 비밀번호 만료 사용자 조회
SELECT * FROM auth.users WHERE password_expires_at <= NOW() AND deleted_at IS NULL;
```

#### 카메라 관리
```sql
-- 파트너별 디바이스 목록
SELECT * FROM camera.devices WHERE partner_id = ? AND status = 'ACTIVE';

-- 위치 기반 디바이스 검색 (개선 필요)
SELECT * FROM camera.devices WHERE ST_DWithin(
  ST_Point(longitude, latitude), 
  ST_Point(?, ?), 
  ?
);
```

#### 파일 관리
```sql
-- 사용자별 파일 목록 (페이지네이션)
SELECT * FROM files.file_metadata 
WHERE uploaded_by = ? AND status = 'completed' 
ORDER BY created_at DESC LIMIT ? OFFSET ?;

-- 파일 검색 (텍스트 검색)
SELECT * FROM files.file_metadata 
WHERE original_name ILIKE ? OR description ILIKE ? OR ? = ANY(tags);
```

#### 모니터링
```sql
-- 최근 메트릭 조회
SELECT * FROM wza_monitor_service.metrics 
WHERE server_id = ? AND timestamp >= ? 
ORDER BY timestamp DESC;

-- 서버 상태 조회
SELECT * FROM wza_monitor_service.server_health 
WHERE server_id = ? 
ORDER BY last_check DESC LIMIT 1;
```

### 2. **성능 병목 지점**

#### 🔴 **높은 우선순위**
1. **위치 기반 쿼리**: PostGIS 인덱스 부재
2. **텍스트 검색**: Full-text search 인덱스 필요
3. **태그 검색**: GIN 인덱스 최적화 필요

#### 🟡 **중간 우선순위**
1. **시간 범위 쿼리**: 파티셔닝 고려
2. **복합 정렬**: 다중 컬럼 인덱스 최적화

---

## 🎯 인덱스 전략

### 1. **즉시 구현 권장 인덱스**

#### A. 위치 기반 쿼리 최적화
```sql
-- PostGIS 확장 활성화 (필요시)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 카메라 디바이스 위치 인덱스
CREATE INDEX idx_devices_location ON camera.devices USING GIST (
  ST_Point(longitude, latitude)
) WHERE longitude IS NOT NULL AND latitude IS NOT NULL;

-- 반경 검색 최적화
CREATE INDEX idx_devices_location_partner ON camera.devices USING GIST (
  ST_Point(longitude, latitude)
) WHERE partner_id IS NOT NULL;
```

#### B. 텍스트 검색 최적화
```sql
-- 파일 검색을 위한 Full-text search 인덱스
CREATE INDEX idx_file_metadata_search ON files.file_metadata 
USING GIN (to_tsvector('english', original_name || ' ' || COALESCE(description, '')));

-- 태그 검색 최적화
CREATE INDEX idx_file_metadata_tags ON files.file_metadata USING GIN (tags);
CREATE INDEX idx_devices_tags ON camera.devices USING GIN (tags);
```

#### C. 복합 쿼리 최적화
```sql
-- 예약 중복 검사를 위한 복합 인덱스
CREATE INDEX idx_reservations_channel_time ON bullmq_service.recording_reservations 
(channel_key, start_time, end_time) 
WHERE status NOT IN ('CANCELLED', 'FAILED');

-- 사용자 세션 조회 최적화
CREATE INDEX idx_user_sessions_user_expires ON auth.user_sessions 
(user_id, expires_at) WHERE deleted_at IS NULL;
```

### 2. **단계별 구현 계획**

#### **1단계: 핵심 성능 개선 (1-2주)**
```sql
-- 우선순위 1: 위치 기반 쿼리
CREATE INDEX idx_devices_location ON camera.devices USING GIST (
  ST_Point(longitude, latitude)
);

-- 우선순위 2: 텍스트 검색
CREATE INDEX idx_file_metadata_search ON files.file_metadata 
USING GIN (to_tsvector('english', original_name || ' ' || COALESCE(description, '')));
```

#### **2단계: 복합 쿼리 최적화 (2-3주)**
```sql
-- 예약 시스템 최적화
CREATE INDEX idx_reservations_overlap_check ON bullmq_service.recording_reservations 
(channel_key, start_time, end_time, status);

-- 메트릭 시계열 최적화
CREATE INDEX idx_metrics_time_series ON wza_monitor_service.metrics 
(server_id, stream_id, timestamp DESC);
```

#### **3단계: 고급 최적화 (3-4주)**
```sql
-- 파티셔닝 고려 (대용량 테이블)
-- 예: metrics 테이블을 월별로 파티셔닝
CREATE TABLE wza_monitor_service.metrics_2025_01 
PARTITION OF wza_monitor_service.metrics 
FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
```

---

## ⚡ 성능 최적화 권장사항

### 1. **인덱스 설계 원칙**

#### A. **선택성(Selectivity) 고려**
```sql
-- 높은 선택성: 인덱스 효율성 높음
CREATE INDEX idx_users_email ON auth.users(email); -- 유니크 값

-- 낮은 선택성: 인덱스 효율성 낮음
CREATE INDEX idx_users_status ON auth.users(status); -- 제한된 값 (ACTIVE, INACTIVE, etc.)
```

#### B. **복합 인덱스 컬럼 순서**
```sql
-- 올바른 순서: 선택성이 높은 컬럼을 앞에
CREATE INDEX idx_file_metadata_user_type_created ON files.file_metadata 
(uploaded_by, file_type, created_at);

-- 잘못된 순서: 선택성이 낮은 컬럼을 앞에
CREATE INDEX idx_file_metadata_type_user_created ON files.file_metadata 
(file_type, uploaded_by, created_at);
```

#### C. **조건부 인덱스 활용**
```sql
-- 소프트 삭제 고려
CREATE INDEX idx_users_active ON auth.users(email) WHERE deleted_at IS NULL;

-- 활성 상태만 인덱싱
CREATE INDEX idx_devices_active ON camera.devices(partner_id) WHERE status = 'ACTIVE';
```

### 2. **쿼리 최적화 가이드라인**

#### A. **N+1 문제 방지**
```typescript
// ❌ 잘못된 방식
const users = await userRepository.find();
for (const user of users) {
  user.roles = await roleRepository.find({ userId: user.id });
}

// ✅ 올바른 방식
const users = await userRepository.find({
  relations: ['roles']
});
```

#### B. **페이지네이션 최적화**
```sql
-- ❌ OFFSET 사용 (대용량 데이터에서 느림)
SELECT * FROM files.file_metadata ORDER BY created_at DESC LIMIT 20 OFFSET 1000;

-- ✅ 커서 기반 페이지네이션
SELECT * FROM files.file_metadata 
WHERE created_at < '2024-12-01' 
ORDER BY created_at DESC LIMIT 20;
```

#### C. **집계 쿼리 최적화**
```sql
-- 인덱스 활용한 집계
CREATE INDEX idx_metrics_server_timestamp ON wza_monitor_service.metrics 
(server_id, timestamp DESC);

-- 효율적인 집계 쿼리
SELECT server_id, AVG(cpu_usage), MAX(timestamp)
FROM wza_monitor_service.metrics 
WHERE server_id = ? AND timestamp >= ?
GROUP BY server_id;
```

### 3. **Read/Write 분리 최적화**

#### A. **읽기 전용 복제본 활용**
```typescript
// 복잡한 분석 쿼리는 읽기 전용 DB 사용
const analyticsData = await readRepository
  .createQueryBuilder('metric')
  .select(['server_id', 'AVG(cpu_usage) as avg_cpu'])
  .where('timestamp >= :startDate', { startDate })
  .groupBy('server_id')
  .getRawMany();
```

#### B. **쓰기 최적화**
```typescript
// 배치 업데이트로 트랜잭션 최소화
await writeRepository.query(`
  UPDATE auth.users 
  SET last_login_at = NOW() 
  WHERE id = ANY($1)
`, [userIds]);
```

---

## 📈 모니터링 및 유지보수

### 1. **인덱스 사용률 모니터링**

#### A. **인덱스 사용 통계 조회**
```sql
-- 인덱스 사용률 확인
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan as index_scans,
  idx_tup_read as tuples_read,
  idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes 
WHERE schemaname IN ('auth', 'camera', 'files', 'wza_monitor_service', 'bullmq_service')
ORDER BY idx_scan DESC;
```

#### B. **미사용 인덱스 식별**
```sql
-- 사용되지 않는 인덱스 찾기
SELECT 
  schemaname,
  tablename,
  indexname,
  pg_size_pretty(pg_relation_size(indexrelid)) as index_size
FROM pg_stat_user_indexes 
WHERE idx_scan = 0 
  AND schemaname IN ('auth', 'camera', 'files', 'wza_monitor_service', 'bullmq_service')
ORDER BY pg_relation_size(indexrelid) DESC;
```

### 2. **성능 모니터링 쿼리**

#### A. **슬로우 쿼리 식별**
```sql
-- 슬로우 쿼리 로그 활성화 (postgresql.conf)
-- log_min_duration_statement = 1000  -- 1초 이상 쿼리 로그

-- 현재 실행 중인 쿼리 모니터링
SELECT 
  pid,
  now() - pg_stat_activity.query_start AS duration,
  query,
  state
FROM pg_stat_activity 
WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes';
```

#### B. **테이블 크기 및 인덱스 크기 모니터링**
```sql
-- 테이블별 크기 및 인덱스 크기
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as total_size,
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) as table_size,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) as index_size
FROM pg_tables 
WHERE schemaname IN ('auth', 'camera', 'files', 'wza_monitor_service', 'bullmq_service')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### 3. **정기 유지보수 작업**

#### A. **인덱스 재구성 (월 1회)**
```sql
-- 인덱스 재구성으로 성능 최적화
REINDEX INDEX CONCURRENTLY idx_users_email;
REINDEX INDEX CONCURRENTLY idx_devices_partner_id;

-- 통계 정보 업데이트
ANALYZE auth.users;
ANALYZE camera.devices;
ANALYZE files.file_metadata;
```

#### B. **인덱스 정리 (분기 1회)**
```sql
-- 미사용 인덱스 제거 (신중하게!)
-- DROP INDEX IF EXISTS unused_index_name;

-- 중복 인덱스 확인 및 정리
SELECT 
  t.relname as table_name,
  i.relname as index_name,
  a.attname as column_name
FROM pg_class t
JOIN pg_index ix ON t.oid = ix.indrelid
JOIN pg_class i ON i.oid = ix.indexrelid
JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
WHERE t.relkind = 'r'
  AND t.relname IN ('users', 'devices', 'file_metadata')
ORDER BY t.relname, i.relname;
```

---

## 🚀 구현 로드맵

### **1주차: 핵심 인덱스 구현**
- [ ] PostGIS 확장 설치 및 위치 인덱스 생성
- [ ] 파일 검색용 Full-text search 인덱스 생성
- [ ] 태그 검색용 GIN 인덱스 생성

### **2주차: 복합 쿼리 최적화**
- [ ] 예약 시스템 복합 인덱스 생성
- [ ] 사용자 세션 조회 인덱스 최적화
- [ ] 메트릭 시계열 인덱스 개선

### **3주차: 모니터링 시스템 구축**
- [ ] 인덱스 사용률 모니터링 쿼리 작성
- [ ] 성능 대시보드 구성
- [ ] 알림 시스템 설정

### **4주차: 문서화 및 교육**
- [ ] 인덱스 전략 문서 완성
- [ ] 개발팀 교육 자료 준비
- [ ] 모니터링 가이드 작성

---

## 📚 참고 자료

### PostgreSQL 공식 문서
- [PostgreSQL Indexes](https://www.postgresql.org/docs/current/indexes.html)
- [Query Planning](https://www.postgresql.org/docs/current/planner-optimizer.html)
- [Performance Tips](https://www.postgresql.org/docs/current/performance-tips.html)

### PostGIS 문서
- [PostGIS Spatial Indexes](https://postgis.net/docs/using_postgis_dbmanagement.html#spatial_indexes)
- [Spatial Queries](https://postgis.net/docs/using_postgis_dbmanagement.html#spatial_queries)

### 성능 튜닝 가이드
- [Database Performance Tuning](https://wiki.postgresql.org/wiki/Performance_Optimization)
- [Index Maintenance](https://wiki.postgresql.org/wiki/Index_Maintenance)

---

**작성자**: AI Assistant  
**검토자**: Database Team  
**승인자**: Tech Lead  
**다음 검토일**: 2025년 4월 1일
