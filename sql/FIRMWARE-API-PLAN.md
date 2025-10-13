# 📝 Firmware API 정상화 계획

**작성일:** 2025-10-11 16:45:00

---

## 🎯 목표

Camera Service의 Firmware 관련 API를 정상화하여 완전한 CRUD 기능 제공

---

## 📊 현재 상태

### 존재하는 파일
- ✅ `firmware.entity.ts` - 펌웨어 엔티티 (camelCase)
- ✅ `firmware-update.entity.ts` - 펌웨어 업데이트 엔티티 (camelCase)
- ✅ `firmware.dto.ts` - 펌웨어 DTO (camelCase로 수정 완료)
- ✅ `firmware.service.ts` - 펌웨어 서비스 (camelCase로 수정 완료)
- ❌ `camera.controller.ts` - 펌웨어 엔드포인트 **미구현**
- ❌ Gateway 펌웨어 프록시 - **미구현**

### DB 스키마
- `camera.firmwares` - 펌웨어 버전 정보
- `camera.firmware_updates` - 펌웨어 업데이트 기록

---

## 📋 필요한 작업

### 1. Controller 엔드포인트 추가

#### Firmwares (펌웨어 버전 관리)
- `POST /camera/firmwares` - 펌웨어 버전 등록
- `GET /camera/firmwares` - 펌웨어 버전 목록
- `GET /camera/firmwares/:id` - 펌웨어 버전 상세
- `PUT /camera/firmwares/:id` - 펌웨어 버전 수정
- `DELETE /camera/firmwares/:id` - 펌웨어 버전 삭제
- `GET /camera/models/:modelId/firmwares` - 특정 모델의 펌웨어 목록

#### Firmware Updates (펌웨어 업데이트 관리)
- `POST /camera/devices/:deviceId/firmware-updates` - 펌웨어 업데이트 시작
- `GET /camera/devices/:deviceId/firmware-updates` - 디바이스 업데이트 이력
- `GET /camera/firmware-updates/:id` - 업데이트 상세
- `PUT /camera/firmware-updates/:id` - 업데이트 상태 변경
- `DELETE /camera/firmware-updates/:id` - 업데이트 취소
- `POST /camera/firmware-updates/batch` - 배치 업데이트

### 2. Gateway 프록시 추가
- `/api/v1/camera/firmwares/*` → Camera Service
- `/api/v1/camera/firmware-updates/*` → Camera Service

### 3. DTO 검증
- CreateFirmwareDto
- UpdateFirmwareDto
- FirmwareUpdateDto
- BatchUpdateDto

### 4. Swagger 문서화
- 모든 엔드포인트에 대한 Swagger 설명 추가
- 예시 요청/응답 추가

---

## 🔧 구현 순서

1. ✅ DTO 정리 (완료)
2. ✅ Service 정리 (완료)
3. ⏳ Controller 엔드포인트 추가
4. ⏳ Gateway 프록시 추가
5. ⏳ 빌드 및 테스트
6. ⏳ 문서화

---

**작성자:** Cursor AI Assistant
