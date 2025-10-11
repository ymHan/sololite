# 🧹 Camera Service DB 정리 계획

**작성일:** 2025-10-11 16:32:00

---

## 🚨 발견된 문제

### 1. 레거시 auth 스키마 ⚠️

**위치:** camera_service DB  
**테이블:**
- `auth.cameras` (데이터: 0건)
- `auth.camera_credentials` (데이터: 0건)

**문제:**
- auth 스키마는 auth_service DB에 있어야 함
- camera_service DB에 존재하는 것은 설계 오류
- 엔티티 파일도 없음
- 완전히 비어있음

**조치:** 🗑️ 삭제 필요

---

### 2. firmware_updates 테이블 문서 누락

**DB 존재:** ✅ `camera.firmware_updates`  
**엔티티 존재:** ✅ `firmware-update.entity.ts`  
**문서화:** ❌ DATABASE-SCHEMA-CAMERA.md에 없음

**조치:** 📝 문서 추가 필요

---

## 🔧 정리 작업

### Step 1: 레거시 auth 스키마 삭제

```sql
-- camera_service DB 연결
\c camera_service

-- 테이블 삭제 (외래키 CASCADE)
DROP TABLE IF EXISTS auth.camera_credentials CASCADE;
DROP TABLE IF EXISTS auth.cameras CASCADE;

-- 스키마 삭제
DROP SCHEMA IF EXISTS auth CASCADE;
```

**실행 명령:**
```bash
docker exec sololite-postgres-master psql -U postgres -d camera_service <<SQL
DROP TABLE IF EXISTS auth.camera_credentials CASCADE;
DROP TABLE IF EXISTS auth.cameras CASCADE;
DROP SCHEMA IF EXISTS auth CASCADE;
SQL
```

---

### Step 2: DDL 재생성

```bash
cd backend/sql
docker exec sololite-postgres-master pg_dump -U postgres -d camera_service \
  --schema-only --no-owner --no-privileges \
  > DATABASE-SCHEMA-CAMERA.sql
```

---

### Step 3: 문서 업데이트

DATABASE-SCHEMA-CAMERA.md에 추가할 테이블:
- ✅ firmware_updates (현재 누락)

---

## 📊 정리 전후 비교

### Before (현재)
```
camera_service DB:
├── camera (11개 테이블)
├── monitoring (2개)
├── events (1개)
├── audit (1개)
└── auth (2개) ⚠️ 불필요
     ├── cameras (0건)
     └── camera_credentials (0건)

총 5개 스키마, 18개 테이블
```

### After (정리 후)
```
camera_service DB:
├── camera (11개 테이블)
├── monitoring (2개)
├── events (1개)
└── audit (1개)

총 4개 스키마, 16개 테이블
```

---

## ⚠️ 안전성 확인

### auth 스키마 삭제 전 체크리스트:
- ✅ 데이터 확인: 0건 (비어있음)
- ✅ 엔티티 확인: 없음 (코드에서 사용 안 함)
- ✅ 외래키 확인: auth.camera_credentials만 참조 (같이 삭제됨)
- ✅ 애플리케이션 확인: 사용하지 않음

**결론:** 안전하게 삭제 가능 ✅

---

## 🎯 실행 순서

1. ✅ 분석 완료
2. ⏳ auth 스키마 삭제
3. ⏳ DDL 재생성
4. ⏳ 문서 업데이트
5. ⏳ 서비스 재시작 없이 확인

---

**작성자:** Cursor AI Assistant  
**위험도:** 낮음 (데이터 없음, 사용되지 않음)
