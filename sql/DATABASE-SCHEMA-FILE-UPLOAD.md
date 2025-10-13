# 📊 File Upload Service 데이터베이스 스키마 명세서

## 개요

**데이터베이스:** `file_upload_service`  
**PostgreSQL 버전:** 16-alpine  
**스키마 개수:** 2개 (files, audit)  
**테이블 개수:** 2개

---

## 📋 목차

- [스키마 구조](#스키마-구조)
- [Files 스키마](#files-스키마)
- [Audit 스키마](#audit-스키마)
- [관계도](#관계도)
- [인덱스 전략](#인덱스-전략)

---

## 스키마 구조

```text
file_upload_service
├── files (파일 메타데이터)
│   └── file_metadata        - 파일 정보
│
└── audit (감사 로그)
    └── file_access_logs     - 파일 접근 로그
```

---

## Files 스키마

### 1. file_metadata (파일 메타데이터) - 메인 테이블 ⭐

**목적:** 업로드된 파일의 메타정보 관리

| 컬럼             | 타입         | Null | 기본값            | 설명                   |
| ---------------- | ------------ | ---- | ----------------- | ---------------------- |
| `id`             | uuid         | NO   | gen_random_uuid() | 기본키                 |
| `originalName`   | varchar(255) | NO   | -                 | 원본 파일명            |
| `storedName`     | varchar(255) | NO   | -                 | 저장된 파일명 (UNIQUE) |
| `filePath`       | varchar(500) | NO   | -                 | 파일 경로              |
| `fileUrl`        | varchar(500) | NO   | -                 | 파일 URL               |
| `fileType`       | varchar(50)  | NO   | -                 | 파일 타입              |
| `mimeType`       | varchar(100) | NO   | -                 | MIME 타입              |
| `extension`      | varchar(10)  | NO   | -                 | 파일 확장자            |
| `size`           | bigint       | NO   | -                 | 파일 크기 (bytes)      |
| `hash`           | varchar(32)  | YES  | -                 | 파일 해시 (MD5)        |
| `status`         | varchar(20)  | NO   | 'uploading'       | 업로드 상태            |
| `description`    | text         | YES  | -                 | 파일 설명              |
| `tags`           | text[]       | NO   | '{}'              | 태그 목록              |
| `metadata`       | jsonb        | YES  | -                 | 추가 메타데이터        |
| `uploadedBy`     | uuid         | YES  | -                 | 업로드 사용자 ID       |
| `downloadCount`  | integer      | NO   | 0                 | 다운로드 횟수          |
| `lastAccessedAt` | timestamp    | YES  | -                 | 마지막 접근 시간       |
| `expiresAt`      | timestamp    | YES  | -                 | 만료 시간              |
| `createdAt`      | timestamp    | NO   | now()             | 생성 시간              |
| `updatedAt`      | timestamp    | NO   | now()             | 수정 시간              |

**인덱스:**

- PK: `file_metadata_pkey` (id)
- UNIQUE: `UQ_7f3f3bf1567d324ed85d740ecb2` (storedName)
- INDEX: `IDX_185e428a67b7eb85478f15ebe3` (status, createdAt)
- INDEX: `IDX_65ccda0bec652d5025140ed7f2` (fileType, createdAt)
- INDEX: `IDX_997c201e555dbaebb24de1a82c` (originalName, uploadedBy)

**Trigger:**

- `update_file_metadata_updated_at`: updatedAt 자동 갱신

**특징:**

- ✅ **파일 중복 방지**: storedName UNIQUE 제약
- ✅ **파일 무결성**: hash 필드로 검증
- ✅ **접근 추적**: lastAccessedAt, downloadCount
- ✅ **만료 관리**: expiresAt으로 임시 파일 관리

---

## Audit 스키마

### 1. file_access_logs (파일 접근 로그)

**목적:** 파일 다운로드/접근 감사 추적

| 컬럼             | 타입         | Null | 기본값            | 설명                            |
| ---------------- | ------------ | ---- | ----------------- | ------------------------------- |
| `id`             | uuid         | NO   | gen_random_uuid() | 기본키                          |
| `fileId`         | uuid         | NO   | -                 | 파일 ID (FK)                    |
| `userId`         | uuid         | YES  | -                 | 사용자 ID                       |
| `userName`       | varchar(100) | YES  | -                 | 사용자 이름                     |
| `action`         | varchar(20)  | NO   | -                 | 액션 (upload, download, delete) |
| `ipAddress`      | varchar(45)  | NO   | -                 | IP 주소                         |
| `userAgent`      | text         | YES  | -                 | User-Agent                      |
| `requestHeaders` | jsonb        | YES  | -                 | 요청 헤더                       |
| `statusCode`     | integer      | YES  | -                 | HTTP 상태 코드                  |
| `responseTime`   | integer      | YES  | -                 | 응답 시간 (ms)                  |
| `errorMessage`   | text         | YES  | -                 | 에러 메시지                     |
| `metadata`       | jsonb        | YES  | -                 | 추가 메타데이터                 |
| `createdAt`      | timestamp    | NO   | now()             | 생성 시간                       |

**인덱스:**

- PK: `file_access_logs_pkey` (id)
- INDEX: `IDX_451dfc7d6d634887a303f68977` (fileId, action, createdAt)
- INDEX: `IDX_6668d43dc12f8d38b5d0e3bf4a` (userId, createdAt)
- INDEX: `IDX_15a8fd8f69715e6f56f6604153` (ipAddress, createdAt)

**외래키:**

- fileId → files.file_metadata(id) ON DELETE CASCADE

**특징:**

- ✅ **완전한 감사 추적**: 모든 파일 접근 기록
- ✅ **성능 모니터링**: responseTime 추적
- ✅ **보안 분석**: IP, User-Agent 기록

---

## 관계도

```text
┌─────────────────────────┐
│  files.file_metadata    │
│  ────────────────────   │
│  • id (PK)              │
│  • storedName (UNIQUE)  │
│  • uploadedBy           │
│  • downloadCount        │
└────────────┬────────────┘
             │
             │ 1:N
             │
             ▼
┌─────────────────────────┐
│ audit.file_access_logs  │
│  ────────────────────   │
│  • id (PK)              │
│  • fileId (FK)          │
│  • userId               │
│  • action               │
│  • ipAddress            │
└─────────────────────────┘
```

---

## 인덱스 전략

### 1. 고성능 조회

**file_metadata:**

- `(status, createdAt)` - 상태별 최근 파일 조회
- `(fileType, createdAt)` - 파일 타입별 조회
- `(originalName, uploadedBy)` - 사용자별 파일 검색

**file_access_logs:**

- `(fileId, action, createdAt)` - 파일별 접근 로그
- `(userId, createdAt)` - 사용자별 접근 기록
- `(ipAddress, createdAt)` - IP별 접근 패턴 분석

### 2. 자동 정리 기능

```sql
-- 만료된 파일 자동 정리 (Cron Job)
DELETE FROM files.file_metadata
WHERE expiresAt < NOW()
  AND status != 'uploading';

-- 오래된 접근 로그 정리 (90일 이상)
DELETE FROM audit.file_access_logs
WHERE createdAt < NOW() - INTERVAL '90 days';
```

---

## 보안 고려사항

### 1. 파일 접근 제어

- `uploadedBy` 필드로 소유자 확인
- 접근 로그 기록으로 비정상 접근 탐지

### 2. 파일 무결성

- `hash` 필드로 파일 변조 검증
- `storedName` UNIQUE로 중복 업로드 방지

### 3. 민감 정보 관리

- 파일 경로 암호화 권장
- 파일 URL에 서명된 토큰 사용 권장

---

## 사용 예시

### 1. 파일 업로드

```sql
INSERT INTO files.file_metadata (
  "originalName", "storedName", "filePath", "fileUrl",
  "fileType", "mimeType", "extension", "size",
  "hash", "uploadedBy"
) VALUES (
  'document.pdf', 'abc123.pdf', '/uploads/2025/10/abc123.pdf',
  'https://cdn.example.com/files/abc123.pdf',
  'document', 'application/pdf', 'pdf', 1048576,
  'a1b2c3d4e5f6...', 'user-uuid'
);
```

### 2. 파일 접근 로깅

```sql
INSERT INTO audit.file_access_logs (
  "fileId", "userId", "userName", "action",
  "ipAddress", "userAgent", "statusCode", "responseTime"
) VALUES (
  'file-uuid', 'user-uuid', 'John Doe', 'download',
  '192.168.1.100', 'Mozilla/5.0...', 200, 45
);
```

### 3. 다운로드 횟수 증가

```sql
UPDATE files.file_metadata
SET "downloadCount" = "downloadCount" + 1,
    "lastAccessedAt" = NOW()
WHERE id = 'file-uuid';
```

---

## 성능 최적화

### 1. 파티셔닝 전략 (미래)

```sql
-- 날짜 기반 파티셔닝 (접근 로그)
CREATE TABLE audit.file_access_logs_2025_10
  PARTITION OF audit.file_access_logs
  FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
```

### 2. 통계 쿼리

```sql
-- 파일 타입별 사용량
SELECT "fileType", COUNT(*), SUM(size) as total_size
FROM files.file_metadata
WHERE status = 'completed'
GROUP BY "fileType"
ORDER BY total_size DESC;

-- 최다 다운로드 파일
SELECT "originalName", "downloadCount", "uploadedBy"
FROM files.file_metadata
ORDER BY "downloadCount" DESC
LIMIT 10;
```

---

## 마이그레이션 가이드

### 파일 만료 정책 추가

```sql
-- 기본 만료 시간 설정 (30일)
ALTER TABLE files.file_metadata
ALTER COLUMN "expiresAt"
SET DEFAULT NOW() + INTERVAL '30 days';
```

### 파일 암호화 지원

```sql
-- 암호화 필드 추가
ALTER TABLE files.file_metadata
ADD COLUMN "isEncrypted" boolean DEFAULT false,
ADD COLUMN "encryptionAlgo" varchar(50);
```

---

**Last Updated:** 2025-10-11  
**Version:** 1.0.0  
**Database Version:** PostgreSQL 16.10
