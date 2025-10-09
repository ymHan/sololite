# 🐘 DBeaver PostgreSQL 연결 가이드

**작성일**: 2025년 10월 9일  
**목적**: Docker PostgreSQL에 DBeaver로 올바르게 연결하기

---

## ⚠️ 문제 상황

**증상**: DBeaver에서 `postgres` 데이터베이스만 보이고 나머지 8개가 안 보임

**원인**: DBeaver의 데이터베이스 필터 또는 캐시 문제

---

## ✅ 해결 방법

### Step 1: 연결 정보 확인

```
호스트: localhost (또는 127.0.0.1)
포트: 5432
데이터베이스: postgres (초기 연결용)
사용자: postgres
비밀번호: postgres123
```

### Step 2: DBeaver 연결 설정

#### 1. 새 연결 만들기

```
1. Database > New Database Connection
2. PostgreSQL 선택
3. Next
```

#### 2. 연결 정보 입력

```
Main 탭:
├─ Host: localhost
├─ Port: 5432
├─ Database: postgres (중요!)
├─ Username: postgres
├─ Password: postgres123
└─ [x] Show all databases (체크!) ⭐
```

#### 3. **중요!** PostgreSQL 탭 설정

```
PostgreSQL 탭:
├─ [x] Show all databases ⭐⭐⭐
├─ [ ] Show template databases (체크 해제)
└─ Database: postgres (기본)
```

#### 4. 연결 테스트

```
Test Connection 버튼 클릭
→ "Connected" 메시지 확인
```

#### 5. Finish

---

### Step 3: 데이터베이스 새로고침

#### 방법 1: 연결 새로고침

```
1. 왼쪽 Database Navigator에서
2. 연결 우클릭
3. "Refresh" 또는 F5
```

#### 방법 2: 데이터베이스 필터 해제

```
1. 연결 우클릭
2. "Edit Connection"
3. PostgreSQL 탭
4. [x] Show all databases 확인
5. OK
6. 연결 우클릭 > Refresh
```

#### 방법 3: 캐시 초기화

```
1. 연결 우클릭
2. "Invalidate/Reconnect"
3. 또는 연결 삭제 후 재생성
```

---

## 🔍 올바른 연결 확인

### DBeaver에서 보여야 하는 것

```
localhost (postgres@localhost:5432)
├─ 📁 Databases
│  ├─ admin_service ✅
│  ├─ auth_service ✅
│  ├─ bullmq_service ✅
│  ├─ camera_service ✅
│  ├─ file_upload_service ✅
│  ├─ partner_service ✅
│  ├─ postgres (시스템)
│  ├─ saga_service ✅
│  └─ wza_service ✅
```

### auth_service 스키마 확인

```
auth_service
├─ 📁 Schemas
│  ├─ audit
│  ├─ auth
│  ├─ public
│  └─ security
│     ├─ api_keys ✅
│     ├─ ip_access_control ✅
│     ├─ login_attempts ✅
│     ├─ revoked_tokens ✅
│     └─ security_policies ✅
```

---

## 🚨 문제 해결

### 문제 1: 여전히 postgres만 보임

**해결책 1: 데이터베이스 필터 확인**

```
1. 연결 우클릭 > Edit Connection
2. PostgreSQL 탭
3. "Database" 필드 확인
   - "postgres"로 되어 있어야 함
   - 특정 DB 이름이면 그것만 보임!
4. "Show all databases" 체크 확인
5. OK > Refresh
```

**해결책 2: SQL로 직접 확인**

```sql
-- DBeaver SQL Editor에서 실행
SELECT datname FROM pg_database 
WHERE datistemplate = false 
ORDER BY datname;

-- 결과:
-- admin_service
-- auth_service
-- bullmq_service
-- camera_service
-- file_upload_service
-- partner_service
-- postgres
-- saga_service
-- wza_service
```

**해결책 3: 연결 재생성**

```
1. 기존 연결 삭제
2. 새로 연결 생성
3. [x] Show all databases 꼭 체크!
4. Test Connection
5. Finish
```

---

### 문제 2: 다른 PostgreSQL에 연결됨

**확인 방법**:

```sql
-- DBeaver SQL Editor에서
SELECT version();
SELECT inet_server_addr(), inet_server_port();

-- Docker PostgreSQL이면:
-- PostgreSQL 16.x
-- inet_server_addr: (null) 또는 172.x.x.x
```

**로컬 PostgreSQL인 경우**:

```bash
# 로컬 PostgreSQL 중지
sudo systemctl stop postgresql

# Docker PostgreSQL만 사용
# DBeaver 재연결
```

---

### 문제 3: 권한 문제

```sql
-- DBeaver SQL Editor에서 권한 확인
SELECT * FROM pg_roles WHERE rolname = 'postgres';

-- 데이터베이스 권한 확인
SELECT datname, datacl FROM pg_database;
```

---

## 🎯 올바른 DBeaver 연결 (체크리스트)

### ✅ 연결 전 확인

- [ ] Docker PostgreSQL 실행 중
  ```bash
  docker ps | grep postgres
  ```

- [ ] 포트 5432 사용 확인
  ```bash
  docker port sololite-postgres-master
  # 5432/tcp -> 0.0.0.0:5432 ✅
  ```

- [ ] 연결 테스트
  ```bash
  docker exec sololite-postgres-master psql -U postgres -c "\l"
  # 8개 데이터베이스 보여야 함 ✅
  ```

### ✅ DBeaver 설정

- [ ] Host: `localhost`
- [ ] Port: `5432`
- [ ] Database: `postgres`
- [ ] Username: `postgres`
- [ ] Password: `postgres123`
- [ ] ⭐ **Show all databases**: 체크!

### ✅ 연결 후 확인

- [ ] Database Navigator에서 9개 DB 보임
- [ ] auth_service > security 스키마 > 5개 테이블
- [ ] Refresh (F5) 시도

---

## 🔧 빠른 해결 방법

### 방법 1: DBeaver 재연결

```
1. 기존 연결 우클릭 > Delete
2. 새 연결 생성
3. 설정:
   Host: localhost
   Port: 5432
   Database: postgres
   User: postgres
   Password: postgres123
   
4. PostgreSQL 탭:
   [x] Show all databases ⭐
   
5. Test Connection
6. Finish
7. F5 (새로고침)
```

### 방법 2: SQL로 강제 확인

```sql
-- DBeaver SQL Editor (Ctrl+\)
\c postgres

-- 모든 데이터베이스 조회
SELECT datname FROM pg_database 
WHERE datistemplate = false 
ORDER BY datname;

-- auth_service 연결
\c auth_service

-- 테이블 확인
\dt security.*
```

---

## 📸 스크린샷 가이드

### DBeaver 설정 화면

```
┌─────────────────────────────────────────┐
│  Connection Settings                    │
├─────────────────────────────────────────┤
│  Main │ PostgreSQL │ SSH │ SSL │ ...   │
├─────────────────────────────────────────┤
│                                          │
│  PostgreSQL 탭:                          │
│                                          │
│  [x] Show all databases  ← 여기 체크!   │
│  [ ] Show template databases             │
│  [ ] Show databases not available...    │
│                                          │
│  Database: postgres                      │
│                                          │
└─────────────────────────────────────────┘
```

---

## 🎯 최종 확인

### 터미널에서 확인

```bash
# Docker PostgreSQL 데이터베이스 목록
docker exec sololite-postgres-master psql -U postgres -c "\l" | grep -E "admin_service|auth_service|partner_service"

# 예상 결과:
# admin_service       | postgres | UTF8 ...
# auth_service        | postgres | UTF8 ...
# bullmq_service      | postgres | UTF8 ...
# camera_service      | postgres | UTF8 ...
# file_upload_service | postgres | UTF8 ...
# partner_service     | postgres | UTF8 ...
# saga_service        | postgres | UTF8 ...
# wza_service         | postgres | UTF8 ...
```

---

## 💡 정리

### 현재 상황

```
✅ Docker PostgreSQL: 정상 실행 중
✅ localhost:5432: Docker PostgreSQL
✅ 데이터베이스: 8개 모두 생성됨
✅ auth_service: 테이블 5개 있음
⚠️ DBeaver: "Show all databases" 설정 필요
```

### 해결 방법

```
DBeaver 설정에서:
PostgreSQL 탭 > [x] Show all databases

또는:
연결 삭제 후 재생성
```

---

**DBeaver에서 "Show all databases" 체크하시면 모든 DB가 보일 겁니다!** ✅

