# 🔍 전체 데이터베이스 스키마 분석

**분석 일시:** 2025-10-11 16:35:00

---

## 📊 데이터베이스별 스키마 구성

### 1. admin_service (4개 스키마, 12개 테이블)
- **admin**: 6개 테이블 (핵심)
- **audit**: 1개 테이블
- **security**: 4개 테이블
- **system**: 1개 테이블

### 2. auth_service (4개 스키마, 16개 테이블)
- **auth**: 9개 테이블 (핵심)
- **audit**: 1개 테이블
- **security**: 5개 테이블
- **saga**: 1개 테이블 (saga_states)

### 3. partner_service (2개 스키마, 5개 테이블)
- **partner**: 4개 테이블 (핵심)
- **audit**: 1개 테이블

### 4. bullmq_service (2개 스키마, 6개 테이블)
- **queue**: 4개 테이블
- **recording**: 2개 테이블

### 5. saga_service (1개 스키마, ?개 테이블)
- **saga**: ?개 테이블

### 6. wza_service (1개 스키마, ?개 테이블)
- **wza_monitor_service**: ?개 테이블

### 7. file_upload_service (2개 스키마, ?개 테이블)
- **files**: ?개 테이블
- **audit**: ?개 테이블

### 8. camera_service (4개 스키마, 16개 테이블) ✅
- **camera**: 11개 테이블
- **monitoring**: 2개 테이블
- **events**: 1개 테이블
- **audit**: 1개 테이블
- ~~**auth**: 삭제됨~~ ✅

---

## 🤔 분석 필요 사항

### 1. security 스키마 (admin, auth 서비스에 존재)

**질문:**
- security 테이블들은 각 서비스별로 필요한가?
- 아니면 중앙화된 security 서비스가 필요한가?

**테이블 내용 확인 필요:**
- admin_service.security: 4개 테이블
- auth_service.security: 5개 테이블

### 2. saga 스키마 (auth_service에 존재)

**상황:**
- auth_service에 saga.saga_states 테이블 1개
- saga_service DB도 별도로 존재

**질문:**
- auth_service가 자체 saga 상태를 관리?
- saga_service와의 관계는?

### 3. audit 스키마 (여러 서비스에 중복)

**발견:**
- admin_service.audit
- auth_service.audit
- partner_service.audit
- file_upload_service.audit
- camera_service.audit

**질문:**
- 각 서비스가 자체 감사 로그를 관리?
- 아니면 중앙화된 audit 서비스 필요?

---

## 🎯 다음 작업

1. ✅ camera_service - 정리 완료
2. ⏳ security 스키마 용도 확인
3. ⏳ saga 스키마 용도 확인
4. ⏳ audit 중복 검토
5. ⏳ 모든 DDL 재생성
6. ⏳ 모든 문서 업데이트

---

**작성자:** Cursor AI Assistant
