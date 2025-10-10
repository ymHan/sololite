# 펌웨어 업데이트 API 테스트 가이드

## ✅ 구현 완료 상태

모든 Phase (1~5) 구현 완료! 🎉

- ✅ Phase 1: 기본 펌웨어 관리 API
- ✅ Phase 2: FirmwareUpdate 테이블 생성
- ✅ Phase 3: 단일 디바이스 업데이트
- ✅ Phase 4: 상태 추적 & 모니터링
- ✅ Phase 5: 고급 기능 (취소/재시도/롤백)

---

## 📊 생성된 파일

### 엔티티
- `libs/entities/camera-service/firmware-update.entity.ts`

### DTO
- `apps/api-camera/src/dto/firmware.dto.ts`

### 서비스
- `apps/api-camera/src/services/firmware.service.ts`
- `apps/api-camera/src/services/camera-http.service.ts`

### 컨트롤러
- `apps/api-camera/src/controllers/firmware.controller.ts`

### 마이그레이션
- `migrations/camera-service/20251010142524-create-firmware-updates-table.ts`

### 데이터베이스
- ✅ 로컬 DB: `camera.firmware_updates` 테이블 생성 완료
- ✅ 스테이징 DB: `camera.firmware_updates` 테이블 생성 완료

---

## 🚀 API 엔드포인트 목록

### 1. 펌웨어 관리 (5개)

```http
POST   /camera/firmwares                          # 펌웨어 등록
GET    /camera/firmwares/models/:modelId/list     # 모델별 펌웨어 목록
GET    /camera/firmwares/:id                      # 펌웨어 상세 조회
PUT    /camera/firmwares/:id/mark-latest          # 최신 버전으로 표시
GET    /camera/firmwares/distribution             # 버전 분포
```

### 2. 펌웨어 업데이트 (4개)

```http
POST   /camera/firmwares/devices/:deviceId/update # 단일 디바이스 업데이트
POST   /camera/firmwares/batch-update              # 일괄 업데이트
GET    /camera/firmwares/updates/:updateId         # 업데이트 상태 조회
GET    /camera/firmwares/devices/:deviceId/update-history  # 업데이트 이력
```

### 3. 고급 기능 (4개)

```http
POST   /camera/firmwares/updates/:updateId/cancel   # 업데이트 취소
POST   /camera/firmwares/updates/:updateId/retry    # 재시도
POST   /camera/firmwares/updates/:updateId/rollback # 롤백
GET    /camera/firmwares/dashboard                  # 대시보드
```

**총 13개 API 엔드포인트**

---

## 🧪 테스트 시나리오

### 준비: Camera Service 실행

```bash
cd /home/onyxsard/workspace/sololite/backend
pnpm run start:camera

# 또는
./scripts/service-manager.sh start camera

# 확인
curl http://localhost:3004/camera/health
```

### 시나리오 1: 펌웨어 등록

먼저 Dahua 카메라 모델을 등록해야 합니다:

```bash
# 1. 카메라 모델 등록 (dahua-camera-models.json 사용)
curl -X POST http://localhost:3004/camera/models \
  -H "Content-Type: application/json" \
  -d @dahua-camera-models.json

# 응답에서 model_id를 저장
MODEL_ID="..."
```

이제 펌웨어를 등록합니다:

```bash
# 2. 펌웨어 등록
curl -X POST http://localhost:3004/camera/firmwares \
  -H "Content-Type: application/json" \
  -d '{
    "model_id": "'$MODEL_ID'",
    "version": "2.840.0000000.39.R",
    "build_number": "build-20240115",
    "release_date": "2024-01-15",
    "file_size_bytes": 52428800,
    "checksum_sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "download_url": "https://example.com/firmware.bin",
    "is_stable": true,
    "is_latest": true,
    "release_notes": "보안 패치 및 성능 개선"
  }'

# 응답에서 firmware_id 저장
FIRMWARE_ID="..."
```

### 시나리오 2: 모델별 펌웨어 조회

```bash
# 모델의 모든 펌웨어 조회
curl "http://localhost:3004/camera/firmwares/models/$MODEL_ID/list"

# 안정 버전만 조회
curl "http://localhost:3004/camera/firmwares/models/$MODEL_ID/list?stable_only=true"

# 최신 버전만 조회
curl "http://localhost:3004/camera/firmwares/models/$MODEL_ID/list?latest=true"
```

### 시나리오 3: 디바이스 등록

```bash
# 3. 카메라 디바이스 등록
curl -X POST http://localhost:3004/camera/devices \
  -H "Content-Type: application/json" \
  -d '{
    "partner_id": "00000000-0000-0000-0000-000000000001",
    "model_id": "'$MODEL_ID'",
    "camera_key": "CAM-TEST-001",
    "name": "테스트 카메라",
    "status": "active",
    "credential_username": "admin",
    "credential_password": "admin123",
    "location_label": "테스트 로케이션",
    "latitude": 37.5665,
    "longitude": 126.9780
  }'

# 응답에서 device_id 저장
DEVICE_ID="..."
```

### 시나리오 4: 네트워크 인터페이스 등록

```bash
# 4. 네트워크 인터페이스 등록 (펌웨어 업데이트에 필요)
curl -X POST http://localhost:3004/camera/devices/$DEVICE_ID/network-interfaces \
  -H "Content-Type: application/json" \
  -d '{
    "interface_name": "eth0",
    "interface_type": "ethernet",
    "ip_address": "192.168.1.100",
    "subnet_mask": "255.255.255.0",
    "gateway": "192.168.1.1",
    "is_primary": true,
    "is_active": true
  }'
```

### 시나리오 5: 펌웨어 업데이트 시작

```bash
# 5. 최신 버전으로 업데이트
curl -X POST "http://localhost:3004/camera/firmwares/devices/$DEVICE_ID/update" \
  -H "Content-Type: application/json" \
  -d '{
    "update_to_latest": true,
    "backup_first": true,
    "auto_rollback": true
  }'

# 응답에서 update_id 저장
UPDATE_ID="..."
```

### 시나리오 6: 업데이트 상태 모니터링

```bash
# 업데이트 진행 상황 확인
curl "http://localhost:3004/camera/firmwares/updates/$UPDATE_ID"

# 실시간 모니터링 (1초마다)
watch -n 1 "curl -s http://localhost:3004/camera/firmwares/updates/$UPDATE_ID | jq '.data.status, .data.progress_percent'"
```

### 시나리오 7: 예약 업데이트

```bash
# 새벽 2시에 업데이트 예약
curl -X POST "http://localhost:3004/camera/firmwares/devices/$DEVICE_ID/update" \
  -H "Content-Type: application/json" \
  -d '{
    "firmware_id": "'$FIRMWARE_ID'",
    "scheduled_at": "2025-10-11T02:00:00Z",
    "backup_first": true
  }'
```

### 시나리오 8: 일괄 업데이트

```bash
# 여러 디바이스 동시 업데이트 (5분 간격)
curl -X POST http://localhost:3004/camera/firmwares/batch-update \
  -H "Content-Type: application/json" \
  -d '{
    "device_ids": ["'$DEVICE_ID'", "device-id-2", "device-id-3"],
    "firmware_id": "'$FIRMWARE_ID'",
    "stagger_interval_minutes": 5,
    "backup_first": true,
    "auto_rollback": true
  }'
```

### 시나리오 9: 실패 시 재시도

```bash
# 실패한 업데이트 재시도
curl -X POST "http://localhost:3004/camera/firmwares/updates/$UPDATE_ID/retry"
```

### 시나리오 10: 롤백

```bash
# 이전 버전으로 롤백
curl -X POST "http://localhost:3004/camera/firmwares/updates/$UPDATE_ID/rollback"
```

### 시나리오 11: 대시보드

```bash
# 전체 업데이트 현황
curl http://localhost:3004/camera/firmwares/dashboard

# 진행 중인 업데이트만
curl "http://localhost:3004/camera/firmwares/dashboard?status=installing"

# 실패한 업데이트만
curl "http://localhost:3004/camera/firmwares/dashboard?status=failed"
```

### 시나리오 12: 버전 분포 조회

```bash
# 전체 디바이스의 펌웨어 버전 분포
curl http://localhost:3004/camera/firmwares/distribution

# 특정 모델의 버전 분포
curl "http://localhost:3004/camera/firmwares/distribution?model_id=$MODEL_ID"
```

---

## 📋 전체 테스트 스크립트

```bash
#!/bin/bash

# 환경 변수
API_URL="http://localhost:3004"

echo "=== 1. 카메라 모델 등록 ==="
MODEL_RESP=$(curl -s -X POST $API_URL/camera/models \
  -H "Content-Type: application/json" \
  -d '{
    "vendor": "Dahua",
    "family": "IPC-HFW4841",
    "modelCode": "DH-IPC-HFW4841T-ZAS",
    "mount": "bullet",
    "sensorInches": 0.33,
    "maxResolution": "3840x2160",
    "maxFpsMain": 20
  }')

MODEL_ID=$(echo $MODEL_RESP | jq -r '.data.id')
echo "Model ID: $MODEL_ID"

echo ""
echo "=== 2. 펌웨어 등록 ==="
FIRMWARE_RESP=$(curl -s -X POST $API_URL/camera/firmwares \
  -H "Content-Type: application/json" \
  -d '{
    "model_id": "'$MODEL_ID'",
    "version": "2.840.0000000.39.R",
    "release_date": "2024-01-15",
    "file_size_bytes": 52428800,
    "is_stable": true,
    "is_latest": true
  }')

FIRMWARE_ID=$(echo $FIRMWARE_RESP | jq -r '.data.id')
echo "Firmware ID: $FIRMWARE_ID"

echo ""
echo "=== 3. 디바이스 등록 ==="
DEVICE_RESP=$(curl -s -X POST $API_URL/camera/devices \
  -H "Content-Type: application/json" \
  -d '{
    "partner_id": "00000000-0000-0000-0000-000000000001",
    "model_id": "'$MODEL_ID'",
    "camera_key": "CAM-TEST-001",
    "name": "테스트 카메라",
    "status": "active"
  }')

DEVICE_ID=$(echo $DEVICE_RESP | jq -r '.data.id')
echo "Device ID: $DEVICE_ID"

echo ""
echo "=== 4. 펌웨어 업데이트 시작 ==="
UPDATE_RESP=$(curl -s -X POST "$API_URL/camera/firmwares/devices/$DEVICE_ID/update" \
  -H "Content-Type: application/json" \
  -d '{
    "update_to_latest": true,
    "backup_first": true,
    "auto_rollback": true
  }')

UPDATE_ID=$(echo $UPDATE_RESP | jq -r '.data.id')
echo "Update ID: $UPDATE_ID"
echo "$UPDATE_RESP" | jq '.'

echo ""
echo "=== 5. 업데이트 상태 조회 ==="
curl -s "$API_URL/camera/firmwares/updates/$UPDATE_ID" | jq '.'

echo ""
echo "=== 6. 대시보드 조회 ==="
curl -s "$API_URL/camera/firmwares/dashboard" | jq '.'

echo ""
echo "=== 완료 ==="
```

---

## 🔍 Swagger 문서

Camera Service 시작 후:

```
http://localhost:3004/api/docs
```

Swagger UI에서 다음 섹션 확인:
- **Firmware Management** - 13개 엔드포인트

---

## ⚙️ 데이터베이스 확인

```bash
# firmware_updates 테이블 확인
docker exec sololite-postgres-master psql -U postgres -d camera_service -c "
  SELECT id, device_id, from_version, to_version, status, progress_percent, created_at 
  FROM camera.firmware_updates 
  ORDER BY created_at DESC 
  LIMIT 10;
"

# 진행 중인 업데이트 확인
docker exec sololite-postgres-master psql -U postgres -d camera_service -c "
  SELECT status, COUNT(*) as count
  FROM camera.firmware_updates
  WHERE deleted_at IS NULL
  GROUP BY status;
"
```

---

## 🔄 업데이트 프로세스 확인

업데이트는 다음 단계를 거칩니다:

```
1. pending → 2. downloading → 3. downloaded → 4. installing → 5. verifying → 6. completed
                                                                                  ↓
                                                                               failed
                                                                                  ↓
                                                                             rolled_back
```

각 단계는 `progress_percent`로 진행률을 추적합니다 (0-100%).

---

## 📝 주요 기능 특징

### 1. 다운로드 & 검증
- ✅ HTTP를 통한 펌웨어 다운로드
- ✅ SHA256 체크섬 검증
- ✅ 진행률 실시간 업데이트

### 2. 카메라 제어
- ✅ Dahua HTTP API 연동
- ✅ 펌웨어 업로드
- ✅ 자동 재부팅
- ✅ 재부팅 후 온라인 확인 (최대 5분)
- ✅ 버전 검증

### 3. 안전 장치
- ✅ 호환성 검증
- ✅ 체크섬 검증
- ✅ 재시도 메커니즘 (최대 3회)
- ✅ 롤백 기능

### 4. 일괄 업데이트
- ✅ 여러 디바이스 동시 처리
- ✅ 순차 업데이트 (stagger)
- ✅ 예약 업데이트

---

## 🚨 주의사항

### 1. 네트워크 인터페이스 필수
펌웨어 업데이트를 위해서는 디바이스에 `network_interfaces`가 등록되어 있어야 합니다:
```sql
SELECT * FROM camera.network_interfaces WHERE device_id = '...' AND is_primary = true;
```

### 2. 다운로드 URL
`download_url`이 실제로 접근 가능한 URL이어야 합니다.
테스트용으로는 로컬 파일 서버나 모의 URL을 사용하세요.

### 3. 카메라 API
실제 Dahua 카메라가 없는 경우, 카메라 HTTP API 호출은 실패합니다.
테스트 환경에서는 `CameraHttpService`를 모킹할 수 있습니다.

### 4. 재부팅 시간
카메라 재부팅 후 온라인 복귀까지 최대 5분 소요됩니다.

---

## 📊 실제 사용 예시

### 예시 1: Dahua 카메라 펌웨어 업데이트

```json
// POST /camera/firmwares
{
  "model_id": "uuid",
  "version": "2.840.0000000.39.R",
  "build_number": "build-20240115",
  "release_date": "2024-01-15",
  "file_size_bytes": 52428800,
  "checksum_sha256": "실제-SHA256-해시",
  "download_url": "https://firmware.dahuasecurity.com/...",
  "is_stable": true,
  "is_latest": true,
  "release_notes": "1. 보안 취약점 패치 (CVE-2024-xxxx)\n2. 네트워크 안정성 개선\n3. H.265 인코딩 최적화",
  "compatibility_matrix": {
    "min_hardware_version": "1.0",
    "supported_models": ["DH-IPC-HFW4841T-ZAS", "DH-IPC-HFW4841R-ZAS"],
    "incompatible_with": []
  },
  "installation_instructions": "1. 카메라 스트림 중지\n2. 업그레이드 시작\n3. 자동 재부팅 (약 5분)\n4. 버전 확인"
}
```

### 예시 2: 예약 업데이트 (새벽 시간대)

```json
// POST /camera/firmwares/devices/{deviceId}/update
{
  "update_to_latest": true,
  "scheduled_at": "2025-10-11T02:00:00Z",  // 새벽 2시
  "backup_first": true,
  "auto_rollback": true
}
```

### 예시 3: 대량 디바이스 순차 업데이트

```json
// POST /camera/firmwares/batch-update
{
  "device_ids": ["uuid1", "uuid2", "uuid3", "..."],
  "firmware_id": "firmware-uuid",
  "scheduled_at": "2025-10-11T02:00:00Z",
  "stagger_interval_minutes": 10,  // 10분 간격으로 순차 업데이트
  "backup_first": true,
  "auto_rollback": true
}

// 결과: 02:00 uuid1, 02:10 uuid2, 02:20 uuid3 순으로 업데이트
```

---

## 📈 모니터링

### 실시간 업데이트 현황

```bash
# 전체 대시보드
watch -n 2 "curl -s http://localhost:3004/camera/firmwares/dashboard | jq '.data.summary'"

# 특정 디바이스 모니터링
watch -n 1 "curl -s http://localhost:3004/camera/firmwares/updates/$UPDATE_ID | jq '{status: .data.status, progress: .data.progress_percent, error: .data.error_message}'"
```

### 데이터베이스 직접 확인

```bash
# 실시간 업데이트 모니터링
docker exec sololite-postgres-master psql -U postgres -d camera_service -c "
  SELECT 
    fu.id,
    d.name as device_name,
    fu.from_version,
    fu.to_version,
    fu.status,
    fu.progress_percent,
    fu.started_at,
    fu.error_message
  FROM camera.firmware_updates fu
  JOIN camera.devices d ON fu.device_id = d.id
  WHERE fu.deleted_at IS NULL
  ORDER BY fu.created_at DESC
  LIMIT 10;
"
```

---

## 🎯 다음 단계

1. ✅ Camera Service 재시작
2. ✅ Swagger 문서 확인
3. ✅ 테스트 데이터 등록
4. ✅ 펌웨어 업데이트 테스트

---

**작성일**: 2025-10-10  
**작성자**: AI Assistant  
**상태**: 구현 완료 ✅

