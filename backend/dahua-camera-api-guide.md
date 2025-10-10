# Dahua 카메라 모델 등록 가이드

## 📝 생성된 파일
- `dahua-camera-models.json` - 2개의 Dahua 카메라 모델 정보

## 🔌 API 엔드포인트
```
POST http://localhost:3004/camera/models
Content-Type: application/json
```

## 📊 카메라 모델 정보

### 1. DH-IPC-HFW4841T-ZAS
- **제조사**: Dahua
- **제품군**: IPC-HFW4841 시리즈
- **타입**: Bullet 카메라
- **해상도**: 4K (3840x2160) @ 20fps
- **렌즈**: 모터라이즈드 가변 초점 2.7-13.5mm
- **야간 거리**: 60m IR
- **특징**: Starlight, SMD+, IP67, IK10

### 2. DH-IPC-HFW4841R-ZAS
- **제조사**: Dahua
- **제품군**: IPC-HFW4841 시리즈
- **타입**: Bullet 카메라
- **해상도**: 4K (3840x2160) @ 20fps
- **렌즈**: 모터라이즈드 가변 초점 2.7-13.5mm
- **야간 거리**: 60m IR
- **특징**: Starlight, SMD+, IP67, IK10

## 🚀 사용 방법

### 방법 1: curl로 각 모델 개별 등록

```bash
# DH-IPC-HFW4841T-ZAS 등록
curl -X POST http://localhost:3004/camera/models \
  -H "Content-Type: application/json" \
  -d '{
    "vendor": "Dahua",
    "family": "IPC-HFW4841",
    "modelCode": "DH-IPC-HFW4841T-ZAS",
    "mount": "bullet",
    "sensorInches": 0.33,
    "maxResolution": "3840x2160",
    "maxFpsMain": 20,
    "varifocalRange": "2.7-13.5mm",
    "apertureMax": "F1.5",
    "irDistanceM": 60,
    "wdrDb": 120,
    "audioInOut": "1/1",
    "alarmInOut": "2/1",
    "sdMaxGb": 256,
    "protectionIp": "IP67",
    "protectionIk": "IK10",
    "poe": true,
    "power12vdc": true,
    "codecSupport": ["H.265", "H.264", "MJPEG"],
    "onvifProfiles": ["Profile S", "Profile G", "Profile T"],
    "protocols": ["HTTP", "HTTPS", "RTSP", "ONVIF", "SDK"],
    "operatingTemp": "-30°C ~ +60°C",
    "totalBwMbps": 50
  }'

# DH-IPC-HFW4841R-ZAS 등록
curl -X POST http://localhost:3004/camera/models \
  -H "Content-Type: application/json" \
  -d '{
    "vendor": "Dahua",
    "family": "IPC-HFW4841",
    "modelCode": "DH-IPC-HFW4841R-ZAS",
    "mount": "bullet",
    "sensorInches": 0.33,
    "maxResolution": "3840x2160",
    "maxFpsMain": 20,
    "varifocalRange": "2.7-13.5mm",
    "apertureMax": "F1.5",
    "irDistanceM": 60,
    "wdrDb": 120,
    "audioInOut": "1/1",
    "alarmInOut": "2/1",
    "sdMaxGb": 256,
    "protectionIp": "IP67",
    "protectionIk": "IK10",
    "poe": true,
    "power12vdc": true,
    "codecSupport": ["H.265", "H.264", "MJPEG"],
    "onvifProfiles": ["Profile S", "Profile G", "Profile T"],
    "protocols": ["HTTP", "HTTPS", "RTSP", "ONVIF", "SDK"],
    "operatingTemp": "-30°C ~ +60°C",
    "totalBwMbps": 50
  }'
```

### 방법 2: jq를 사용한 자동 등록

```bash
# JSON 파일의 각 모델을 순회하며 자동 등록
cat dahua-camera-models.json | jq -c '.[]' | while read model; do
  curl -X POST http://localhost:3004/camera/models \
    -H "Content-Type: application/json" \
    -d "$model"
  echo ""
done
```

### 방법 3: Node.js 스크립트

```javascript
const fs = require('fs');
const axios = require('axios');

const models = JSON.parse(fs.readFileSync('dahua-camera-models.json', 'utf8'));

async function registerModels() {
  for (const model of models) {
    try {
      const response = await axios.post('http://localhost:3004/camera/models', model);
      console.log(`✓ ${model.modelCode} 등록 성공:`, response.data);
    } catch (error) {
      console.error(`✗ ${model.modelCode} 등록 실패:`, error.response?.data || error.message);
    }
  }
}

registerModels();
```

## 📦 응답 예시

### 성공 응답 (201 Created)
```json
{
  "success": true,
  "message": "Model created successfully",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "vendor": "Dahua",
    "family": "IPC-HFW4841",
    "modelCode": "DH-IPC-HFW4841T-ZAS",
    "mount": "bullet",
    "maxResolution": "3840x2160",
    "createdAt": "2025-10-10T13:50:00.000Z",
    "updatedAt": "2025-10-10T13:50:00.000Z"
  }
}
```

### 실패 응답 (400 Bad Request)
```json
{
  "success": false,
  "message": "Failed to create model",
  "error": "Model with this code already exists"
}
```

## 🔍 등록 확인

```bash
# 등록된 모델 목록 조회
curl http://localhost:3004/camera/models

# 특정 모델 조회 (ID 필요)
curl http://localhost:3004/camera/models/{model-id}
```

## 📋 필수 필드
- `vendor` (string): 제조사명
- `family` (string): 제품군
- `modelCode` (string): 모델 코드
- `mount` (enum): 'dome' | 'bullet' | 'ptz' | 'other'
- `sensorInches` (number): 센서 크기
- `maxResolution` (string): 최대 해상도
- `maxFpsMain` (number): 최대 프레임 레이트

## 📌 참고사항
- Camera Service는 기본적으로 `localhost:3004` 포트에서 실행됩니다
- Swagger 문서: http://localhost:3004/api/docs
- 데이터베이스: `camera_service` > `camera.models` 테이블

