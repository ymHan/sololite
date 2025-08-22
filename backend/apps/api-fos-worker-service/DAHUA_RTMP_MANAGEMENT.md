# Dahua 카메라 RTMP 타깃 관리

## 개요

이 워커 노드는 Dahua 카메라의 RTMP 설정을 동적으로 관리하여 오버레이 작업 시에만 스트림을 워커 노드로 전송하고, 작업 완료 후 자동으로 기본 타깃(Wowza/MediaMTX)으로 복원합니다.

## 아키텍처

```
기본 상태: 카메라 → Wowza/MediaMTX
오버레이 작업 시: 카메라 → 워커 노드 RTMP 수신기 → GStreamer 파이프라인 → 출력
작업 완료 후: 카메라 → Wowza/MediaMTX (자동 복원)
```

## 주요 기능

### 1. RTMP 설정 백업 및 복원
- 오버레이 작업 시작 전 현재 RTMP 설정 자동 백업
- 작업 완료 후 원래 설정으로 자동 복원
- 백업 이력 관리 및 추적

### 2. 동적 타깃 변경
- Dahua HTTP API를 통한 RTMP 설정 실시간 변경
- 오버레이 작업 시에만 워커 노드로 타깃 변경
- 작업 완료 후 기본 타깃으로 자동 복원

### 3. 타깃 변경 이력 추적
- 모든 타깃 변경 이력 기록
- 변경 이유, 시간, 작업 ID 등 상세 정보 저장
- 최근 100개 변경 이력 유지

## Dahua RTMP 설정 구조

### 기본 RTMP_NVR 설정
```json
{
  "Enable": true,
  "Address": "192.168.1.100",
  "Port": 1935,
  "StreamPath": "live/stream",
  "Audio": true,
  "Video": true,
  "FrameRate": 25,
  "BitRate": 2048,
  "Quality": "High",
  "GOP": 50,
  "Profile": "Main",
  "Main": [
    {
      "Enable": true,
      "Url": "rtmp://192.168.1.100:1935/live/stream",
      "StreamName": "stream",
      "Resolution": "1920x1080",
      "FrameRate": 25,
      "BitRate": 2048,
      "Quality": "High",
      "GOP": 50,
      "Profile": "Main"
    }
  ],
  "Sub": [
    {
      "Enable": false,
      "Url": "",
      "StreamName": "",
      "Resolution": "640x480",
      "FrameRate": 15,
      "BitRate": 512,
      "Quality": "Medium",
      "GOP": 30,
      "Profile": "Baseline"
    }
  ]
}
```

## 사용법

### 1. 카메라 등록 및 기본 설정

```typescript
// 환경 변수나 설정 파일에 카메라 정보 추가
cameras:
  dahua:
    - cameraId: "camera_001"
      name: "Entrance Camera"
      ipAddress: "192.168.1.101"
      port: 80
      username: "admin"
      password: "password123"
      model: "IPC-HDW4431C-A"
      location: "Main Entrance"
      defaultRtmpTarget:
        type: "wowza"
        host: "192.168.1.100"
        port: 1935
        app: "live"
        streamKey: "entrance"
        fullUrl: "rtmp://192.168.1.100:1935/live/entrance"
```

### 2. 오버레이 작업 시작 시 자동 타깃 변경

```typescript
// 오버레이 작업 제출 시 자동으로 카메라 타깃이 워커 노드로 변경됨
const job = await gstreamerService.submitOverlayJob({
  jobId: 'overlay_001',
  input: { 
    type: 'rtmp', 
    url: 'rtmp://192.168.1.101:1935/live/entrance' // Dahua 카메라
  },
  overlays: [
    {
      type: 'text',
      position: 'top-left',
      properties: { text: 'LIVE', fontSize: 32 }
    }
  ],
  output: {
    url: 'rtmp://output-server/live/entrance_with_overlay',
    codec: 'auto'
  }
});

// 이 시점에서 카메라의 RTMP 타깃이 자동으로 워커 노드로 변경됨
// rtmp://192.168.1.101:1935/live/entrance → rtmp://localhost:1935/live/camera_001
```

### 3. 작업 완료 후 자동 복원

```typescript
// 작업이 완료되거나 실패하면 자동으로 기본 타깃으로 복원
// rtmp://localhost:1935/live/camera_001 → rtmp://192.168.1.100:1935/live/entrance

// 수동으로 복원할 수도 있음
await gstreamerService.revertDahuaToDefaultTarget('camera_001', 'Manual revert');
```

### 4. 타깃 변경 이력 조회

```typescript
// 특정 카메라의 타깃 변경 이력 조회
const history = gstreamerService.getTargetChangeHistory('camera_001');
console.log('Target change history:', history);

// 예시 출력:
[
  {
    oldTarget: {
      host: '192.168.1.100',
      type: 'wowza',
      fullUrl: 'rtmp://192.168.1.100:1935/live/entrance'
    },
    newTarget: {
      host: 'localhost',
      type: 'worker',
      fullUrl: 'rtmp://localhost:1935/live/camera_001'
    },
    reason: 'overlay',
    changeTime: '2024-01-15T10:30:00.000Z',
    overlayJobId: 'overlay_001'
  }
]
```

## API 엔드포인트

### 1. RTMP 타깃 변경
```http
POST /api/dahua/change-rtmp-target
Content-Type: application/json

{
  "cameraId": "camera_001",
  "newTarget": {
    "host": "localhost",
    "port": 1935,
    "app": "live",
    "streamKey": "camera_001",
    "type": "worker"
  },
  "reason": "overlay",
  "overlayJobId": "overlay_001",
  "duration": 3600,
  "revertAfterJob": true
}
```

### 2. 기본 타깃으로 복원
```http
POST /api/dahua/revert-to-default
Content-Type: application/json

{
  "cameraId": "camera_001",
  "reason": "Overlay job completed"
}
```

### 3. 카메라 상태 조회
```http
GET /api/dahua/cameras
GET /api/dahua/cameras/{cameraId}
GET /api/dahua/cameras/{cameraId}/rtmp-config
GET /api/dahua/cameras/{cameraId}/target-history
```

## 설정 예시

### 1. 환경 변수 설정
```env
# Dahua 카메라 설정
DAHUA_CAMERAS_CONFIG_PATH=./config/cameras.yml
DAHUA_API_TIMEOUT=10000
DAHUA_MAX_RETRIES=3
DAHUA_RETRY_DELAY=2000

# RTMP 타깃 설정
DEFAULT_RTMP_TARGET_HOST=192.168.1.100
DEFAULT_RTMP_TARGET_PORT=1935
DEFAULT_RTMP_TARGET_APP=live
WORKER_RTMP_INGEST_HOST=localhost
WORKER_RTMP_INGEST_PORT=1935
WORKER_RTMP_INGEST_APP=live
```

### 2. 카메라 설정 파일 (cameras.yml)
```yaml
dahua:
  - cameraId: "camera_001"
    name: "Entrance Camera"
    ipAddress: "192.168.1.101"
    port: 80
    username: "admin"
    password: "password123"
    model: "IPC-HDW4431C-A"
    location: "Main Entrance"
    defaultRtmpTarget:
      type: "wowza"
      host: "192.168.1.100"
      port: 1935
      app: "live"
      streamKey: "entrance"
      description: "Main entrance live stream"
  
  - cameraId: "camera_002"
    name: "Parking Camera"
    ipAddress: "192.168.1.102"
    port: 80
    username: "admin"
    password: "password123"
    model: "IPC-HDW4431C-A"
    location: "Parking Lot"
    defaultRtmpTarget:
      type: "wowza"
      host: "192.168.1.100"
      port: 1935
      app: "live"
      streamKey: "parking"
      description: "Parking lot monitoring"
```

## 보안 고려사항

### 1. 인증
- Dahua 카메라 접근 시 Basic/Digest 인증 사용
- 환경 변수를 통한 민감 정보 관리
- API 키 기반 워커 노드 인증

### 2. 네트워크 보안
- 카메라와 워커 노드 간 VPN 또는 전용 네트워크 사용
- 방화벽을 통한 포트 제한
- RTMP 스트림 암호화 고려

### 3. 접근 제어
- IP 기반 접근 제한
- 사용자별 권한 관리
- 작업 로그 및 감사 추적

## 모니터링 및 알림

### 1. 메트릭 수집
```typescript
// 시스템 상태 조회
const status = gstreamerService.getSystemResources();
console.log('Dahua cameras:', status.dahuaCameras);

// 출력 예시:
{
  dahuaCameras: {
    totalCameras: 5,
    overlayActiveCameras: 2,
    totalBackups: 5,
    totalTargetChanges: 15
  }
}
```

### 2. 이벤트 알림
```typescript
// 타깃 변경 이벤트 리스너
gstreamerService.on('rtmpTargetChanged', (data) => {
  console.log(`Camera ${data.cameraId} RTMP target changed:`, data);
  // 알림 발송, 로그 기록 등
});

// 타깃 복원 이벤트 리스너
gstreamerService.on('rtmpTargetReverted', (data) => {
  console.log(`Camera ${data.cameraId} RTMP target reverted:`, data);
  // 알림 발송, 로그 기록 등
});
```

### 3. 헬스 체크
```typescript
// 카메라 온라인 상태 확인
const camera = gstreamerService.getDahuaCamera('camera_001');
if (camera && !camera.isOnline) {
  console.warn(`Camera ${camera.cameraId} is offline`);
  // 오프라인 카메라가 오버레이 작업 중이면 타깃 복원
  if (camera.isOverlayActive) {
    await gstreamerService.revertDahuaToDefaultTarget(camera.cameraId, 'Camera offline');
  }
}
```

## 문제 해결

### 1. 타깃 변경 실패
```bash
# 로그 확인
tail -f logs/gstreamer.log | grep "Failed to change RTMP target"

# 카메라 연결 상태 확인
curl -u admin:password http://192.168.1.101:80/cgi-bin/global.cgi?action=getCurrentTime

# RTMP 설정 확인
curl -u admin:password http://192.168.1.101:80/cgi-bin/configManager.cgi?action=getConfig&name=RTMP_NVR
```

### 2. 자동 복원 실패
```bash
# 백업 설정 확인
curl http://localhost:3000/api/dahua/cameras/camera_001/rtmp-config

# 수동 복원
curl -X POST http://localhost:3000/api/dahua/revert-to-default \
  -H "Content-Type: application/json" \
  -d '{"cameraId": "camera_001", "reason": "Manual revert"}'
```

### 3. 성능 최적화
```yaml
# 동시 타깃 변경 수 제한
dahua:
  maxConcurrentChanges: 3
  changeTimeout: 30000
  retryAttempts: 3
  retryDelay: 5000
```

## 참고 자료

- [Dahua API 문서](https://dahuasecurity.com/support/technical-documentation)
- [RTMP 프로토콜 스펙](https://www.adobe.com/devnet/rtmp.html)
- [GStreamer RTMP 플러그인](https://gstreamer.freedesktop.org/documentation/rtmp/)
- [MediaMTX RTMP 서버](https://github.com/bluenviron/mediamtx)
