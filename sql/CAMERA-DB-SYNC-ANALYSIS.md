# 🔍 Camera Service DB 싱크 분석 리포트

**분석 일시:** 2025-10-11 16:30:00  
**분석 대상:** camera_service 데이터베이스 vs 엔티티 vs 문서

---

## 📊 현황 요약

### DB 실제 테이블: 18개
```
스키마별 분포:
- camera: 11개
- monitoring: 2개
- events: 1개
- audit: 1개
- auth: 2개 ⚠️ (문제!)
```

### 엔티티 파일: 17개
```
libs/entities/camera-service/*.entity.ts
```

---

## 🚨 발견된 문제

### 1. auth 스키마가 camera_service DB에 존재 ⚠️

**DB 테이블:**
- `auth.cameras`
- `auth.camera_credentials`

**문제점:**
- auth 스키마는 `auth_service` DB에 있어야 함
- `camera_service` DB에 auth 스키마가 있는 것은 비정상적
- 이 테이블들은 삭제하거나 camera 스키마로 이동 필요

**가능한 원인:**
- 마이그레이션 실수
- 이전 설계에서 남은 레거시 테이블

---

## 📋 전체 테이블 목록 비교

| 스키마 | 테이블 | 엔티티 존재 | 비고 |
|--------|--------|------------|------|
| **camera** | | | |
| camera | api_call_logs | ✅ | api-call-log.entity.ts |
| camera | api_endpoints | ✅ | api-endpoint.entity.ts |
| camera | camera_sessions | ✅ | camera-session.entity.ts |
| camera | devices | ✅ | device.entity.ts |
| camera | firmware_updates | ✅ | firmware-update.entity.ts |
| camera | firmwares | ✅ | firmware.entity.ts |
| camera | model_api_support | ✅ | model-api-support.entity.ts |
| camera | model_capabilities | ✅ | model-capabilities.entity.ts |
| camera | models | ✅ | model.entity.ts |
| camera | network_interfaces | ✅ | network-interface.entity.ts |
| camera | publish_targets | ✅ | publish-target.entity.ts |
| camera | stream_profiles | ✅ | stream-profile.entity.ts |
| **monitoring** | | | |
| monitoring | device_status_history | ✅ | device-status-history.entity.ts |
| monitoring | health_checks | ✅ | health-check.entity.ts |
| **events** | | | |
| events | device_events | ✅ | device-event.entity.ts |
| **audit** | | | |
| audit | audit_logs | ✅ | audit-log.entity.ts |
| **auth** ⚠️ | | | |
| auth | cameras | ❌ | 엔티티 없음 (잘못된 스키마) |
| auth | camera_credentials | ❌ | 엔티티 없음 (잘못된 스키마) |

---

## 🔍 auth 스키마 테이블 상세

### auth.cameras
```sql
docker exec sololite-postgres-master psql -U postgres -d camera_service \
  -c "\d auth.cameras"
```

### auth.camera_credentials
```sql
docker exec sololite-postgres-master psql -U postgres -d camera_service \
  -c "\d auth.camera_credentials"
```

---

## 💡 권장 조치

### Option 1: auth 스키마 테이블 삭제 (권장)

만약 이 테이블들이 사용되지 않는다면:

```sql
-- camera_service DB에서 auth 스키마 제거
DROP TABLE IF EXISTS auth.camera_credentials CASCADE;
DROP TABLE IF EXISTS auth.cameras CASCADE;
DROP SCHEMA IF EXISTS auth CASCADE;
```

### Option 2: camera 스키마로 이동

만약 이 테이블들이 필요하다면:

```sql
-- auth.cameras → camera.auth_cameras로 이동
ALTER TABLE auth.cameras SET SCHEMA camera;
ALTER TABLE camera.cameras RENAME TO auth_cameras;

-- auth.camera_credentials → camera.camera_credentials로 이동
ALTER TABLE auth.camera_credentials SET SCHEMA camera;
```

---

## 📄 DATABASE-SCHEMA-CAMERA.md 문서 업데이트 필요

현재 문서에는 `firmware_updates` 테이블이 누락되어 있을 수 있습니다.

### 확인 필요:
1. firmware_updates 테이블 문서화 여부
2. auth 스키마 테이블 문서화 여부
3. 실제 DB와 문서 일치성

---

## 🎯 다음 단계

1. ✅ DB 테이블 목록 확인 완료
2. ⏳ auth 스키마 테이블 용도 확인
3. ⏳ 불필요한 테이블 정리 or 이동
4. ⏳ DATABASE-SCHEMA-CAMERA.md 업데이트
5. ⏳ 엔티티 파일 생성/정리

---

**작성자:** Cursor AI Assistant  
**분석 대상:** camera_service (PostgreSQL 16.10)
