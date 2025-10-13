# SoloLite Backend 데이터베이스 인덱스 최적화 스크립트

> 작성일: 2025년 1월 1일  
> 목적: 데이터베이스 쿼리 성능 최적화를 위한 인덱스 자동 생성 및 모니터링

---

## 📁 파일 구조

```
scripts/
├── README.md                      # 이 파일
├── create-optimized-indexes.sql   # 인덱스 생성 SQL 스크립트
├── apply-indexes.sh               # 인덱스 적용 실행 스크립트
├── monitor-indexes.sh             # 인덱스 모니터링 스크립트
└── test-index-performance.sql     # 인덱스 성능 테스트 스크립트
```

---

## 🚀 빠른 시작

### 1. 환경 설정

```bash
# 환경변수 설정 (선택사항)
export DB_HOST=localhost
export DB_PORT=5432
export DB_NAME=sololite
export DB_USER=postgres
```

### 2. 인덱스 적용

```bash
# 인덱스 생성 스크립트 실행
cd /home/onyxsard/workspace/sololite/backend
./scripts/apply-indexes.sh
```

### 3. 성능 테스트

```bash
# 인덱스 성능 테스트 실행
psql -h localhost -U postgres -d sololite -f scripts/test-index-performance.sql
```

### 4. 모니터링

```bash
# 인덱스 사용률 모니터링
./scripts/monitor-indexes.sh
```

---

## 📋 상세 사용법

### 🔧 인덱스 적용 스크립트 (`apply-indexes.sh`)

**목적**: 데이터베이스에 최적화된 인덱스를 단계별로 생성

**실행 방법**:
```bash
./scripts/apply-indexes.sh
```

**주요 기능**:
1. **PostGIS 확장 설치**: 위치 기반 쿼리 최적화
2. **위치 인덱스 생성**: PostGIS GIST 인덱스로 공간 쿼리 최적화
3. **텍스트 검색 인덱스**: Full-text search로 전문 검색 최적화
4. **태그 검색 인덱스**: GIN 인덱스로 배열 검색 최적화
5. **복합 쿼리 인덱스**: 다중 컬럼 조회 최적화
6. **시계열 데이터 인덱스**: 시간 기반 쿼리 최적화

**생성되는 인덱스**:
- `idx_devices_location_gist`: 카메라 위치 반경 검색
- `idx_file_metadata_fts`: 파일 Full-text search
- `idx_file_metadata_tags_gin`: 파일 태그 검색
- `idx_reservations_channel_time_range`: 예약 중복 검사
- `idx_user_sessions_user_expires`: 사용자 세션 조회
- `idx_metrics_server_timestamp`: 메트릭 시계열 조회

### 📊 모니터링 스크립트 (`monitor-indexes.sh`)

**목적**: 생성된 인덱스의 사용률 및 성능 모니터링

**실행 방법**:
```bash
./scripts/monitor-indexes.sh
```

**모니터링 항목**:
1. **인덱스 사용률**: 스캔 횟수, 읽은 튜플 수
2. **인덱스 크기**: 테이블 대비 인덱스 크기 비율
3. **미사용 인덱스**: 사용되지 않는 인덱스 식별
4. **테이블별 요약**: 테이블당 인덱스 현황
5. **슬로우 쿼리**: 실행 중인 긴 쿼리 식별
6. **효과성 분석**: 인덱스 효율성 측정

### 🧪 성능 테스트 스크립트 (`test-index-performance.sql`)

**목적**: 생성된 인덱스의 성능 효과 검증

**실행 방법**:
```bash
psql -h localhost -U postgres -d sololite -f scripts/test-index-performance.sql
```

**테스트 항목**:
1. **위치 기반 쿼리**: PostGIS 인덱스 성능 테스트
2. **텍스트 검색**: Full-text search 성능 테스트
3. **태그 검색**: GIN 인덱스 성능 테스트
4. **복합 쿼리**: 다중 조건 조회 성능 테스트
5. **시계열 데이터**: 시간 기반 조회 성능 테스트
6. **성능 비교**: 인덱스 ON vs OFF 비교

---

## 📈 예상 성능 향상

### 🎯 주요 최적화 효과

| 쿼리 타입 | 최적화 전 | 최적화 후 | 성능 향상 |
|-----------|-----------|-----------|-----------|
| **위치 기반 쿼리** | 전체 테이블 스캔 | 인덱스 스캔 | **100배+** |
| **텍스트 검색** | ILIKE 패턴 매칭 | Full-text search | **10-50배** |
| **태그 검색** | 배열 전체 스캔 | GIN 인덱스 | **50-100배** |
| **복합 쿼리** | 다중 조건 스캔 | 복합 인덱스 | **5-20배** |
| **시계열 데이터** | 시간 범위 스캔 | 시간 인덱스 | **10-100배** |

### 📊 구체적 성능 개선 사례

#### 1. 카메라 위치 검색
```sql
-- 최적화 전: 5-10초
SELECT * FROM camera.devices 
WHERE ST_DWithin(ST_Point(longitude, latitude), ST_Point(127.0276, 37.4979), 100);

-- 최적화 후: 10-50ms (100-500배 향상)
```

#### 2. 파일 텍스트 검색
```sql
-- 최적화 전: 2-5초
SELECT * FROM files.file_metadata 
WHERE original_name ILIKE '%test%' OR description ILIKE '%test%';

-- 최적화 후: 50-200ms (10-100배 향상)
```

#### 3. 태그 검색
```sql
-- 최적화 전: 1-3초
SELECT * FROM files.file_metadata 
WHERE 'tag1' = ANY(tags);

-- 최적화 후: 10-50ms (20-300배 향상)
```

---

## 🔍 모니터링 가이드

### 📅 정기 모니터링 스케줄

| 주기 | 작업 | 스크립트 |
|------|------|----------|
| **주 1회** | 인덱스 사용률 확인 | `monitor-indexes.sh` |
| **월 1회** | 미사용 인덱스 정리 | `monitor-indexes.sh` + 수동 정리 |
| **분기 1회** | 인덱스 재구성 | `REINDEX` 명령어 |
| **반기 1회** | 성능 테스트 | `test-index-performance.sql` |

### 🚨 주의사항

#### 인덱스 생성 시
- **CONCURRENTLY 옵션**: 운영 중에도 안전하게 생성
- **대용량 테이블**: 생성 시간이 오래 걸릴 수 있음
- **디스크 공간**: 인덱스 크기만큼 추가 공간 필요

#### 모니터링 시
- **사용률 0**: 1개월 후 제거 검토
- **효율성 50% 미만**: 인덱스 최적화 검토
- **크기 50% 이상**: 테이블 대비 인덱스 크기 검토

---

## 🛠️ 문제 해결

### ❌ 일반적인 문제

#### 1. PostGIS 확장 설치 실패
```bash
# PostgreSQL 버전 확인
psql -c "SELECT version();"

# PostGIS 설치 (Ubuntu/Debian)
sudo apt-get install postgresql-14-postgis-3

# PostGIS 설치 (CentOS/RHEL)
sudo yum install postgis30_14
```

#### 2. 권한 부족 오류
```sql
-- 데이터베이스 소유자 권한 확인
SELECT datname, datowner, usename 
FROM pg_database d 
JOIN pg_user u ON d.datowner = u.usesysid 
WHERE datname = 'sololite';

-- 필요한 권한 부여
GRANT CREATE ON DATABASE sololite TO your_user;
```

#### 3. 인덱스 생성 실패
```sql
-- 인덱스 상태 확인
SELECT * FROM pg_stat_progress_create_index;

-- 실패한 인덱스 삭제
DROP INDEX CONCURRENTLY IF EXISTS failed_index_name;
```

### 🔧 성능 튜닝 팁

#### 1. 인덱스 크기 최적화
```sql
-- 중복 인덱스 제거
SELECT 
  t.relname as table_name,
  i.relname as index_name,
  a.attname as column_name
FROM pg_class t
JOIN pg_index ix ON t.oid = ix.indrelid
JOIN pg_class i ON i.oid = ix.indexrelid
JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
WHERE t.relname = 'your_table'
ORDER BY t.relname, i.relname;
```

#### 2. 통계 정보 업데이트
```sql
-- 테이블별 통계 업데이트
ANALYZE auth.users;
ANALYZE camera.devices;
ANALYZE files.file_metadata;
```

#### 3. 쿼리 최적화
```sql
-- 실행 계획 분석
EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM your_table WHERE your_condition;

-- 인덱스 힌트 사용
SELECT /*+ IndexScan(your_table your_index) */ 
FROM your_table WHERE your_condition;
```

---

## 📚 추가 자료

### 🔗 관련 문서
- [DATABASE_INDEX_STRATEGY.md](../docs/DATABASE_INDEX_STRATEGY.md): 상세 인덱스 전략
- [DATABASE_MIGRATION_STRATEGY.md](../docs/DATABASE_MIGRATION_STRATEGY.md): 마이그레이션 전략
- [PROJECT_EVALUATION.md](../docs/PROJECT_EVALUATION.md): 프로젝트 평가

### 📖 PostgreSQL 공식 문서
- [PostgreSQL Indexes](https://www.postgresql.org/docs/current/indexes.html)
- [PostGIS Documentation](https://postgis.net/docs/)
- [Query Performance](https://www.postgresql.org/docs/current/performance-tips.html)

### 🛠️ 도구 및 확장
- [pg_stat_statements](https://www.postgresql.org/docs/current/pgstatstatements.html): 쿼리 통계
- [pg_hint_plan](https://github.com/ossc-db/pg_hint_plan): 쿼리 힌트
- [pg_qualstats](https://github.com/powa-team/pg_qualstats): 조건절 통계

---

## 📞 지원 및 문의

### 🐛 버그 리포트
인덱스 스크립트 사용 중 문제가 발생하면 다음 정보와 함께 리포트해주세요:

1. **PostgreSQL 버전**: `SELECT version();`
2. **PostGIS 버전**: `SELECT PostGIS_Version();`
3. **에러 메시지**: 전체 에러 로그
4. **테이블 크기**: 영향받는 테이블의 행 수
5. **실행 환경**: OS, 메모리, CPU 정보

### 💡 개선 제안
성능 개선이나 새로운 인덱스 제안이 있으면 언제든지 알려주세요!

---

**작성자**: AI Assistant  
**검토자**: Database Team  
**최종 업데이트**: 2025년 1월 1일