# RTMP 설정 및 사용법

## 개요

이 워커 노드는 MediaMTX를 사용하여 RTMP 수신기(ingest) 기능을 제공합니다. 카메라가 RTMP 푸시를 보내면, 워커 노드가 이를 받아서 GStreamer 파이프라인으로 처리할 수 있습니다.

## 아키텍처

```
카메라 (RTMP 푸시) → MediaMTX (RTMP 서버) → GStreamer 파이프라인 → 출력
```

## 설치 요구사항

### 1. MediaMTX 설치

```bash
# Ubuntu/Debian
wget https://github.com/bluenviron/mediamtx/releases/latest/download/mediamtx_linux_amd64.tar.gz
tar -xzf mediamtx_linux_amd64.tar.gz
sudo mv mediamtx /usr/local/bin/
sudo chmod +x /usr/local/bin/mediamtx

# 또는 Docker 사용
docker pull aler9/mediamtx:latest
```

### 2. GStreamer 설치

```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install gstreamer1.0-tools gstreamer1.0-plugins-base gstreamer1.0-plugins-good \
                     gstreamer1.0-plugins-bad gstreamer1.0-plugins-ugly gstreamer1.0-libav \
                     gstreamer1.0-x gstreamer1.0-alsa gstreamer1.0-gl gstreamer1.0-gtk3 \
                     gstreamer1.0-qt5 gstreamer1.0-pulseaudio

# NVIDIA GPU 사용 시
sudo apt-get install gstreamer1.0-nvidia
```

## 설정

### 1. MediaMTX 설정 파일

`mediamtx.yml` 파일이 이미 생성되어 있습니다. 주요 설정:

- **RTMP 포트**: 1935 (기본값)
- **HLS 포트**: 8080
- **WebRTC 포트**: 8081
- **API 포트**: 8082
- **메트릭 포트**: 8083

### 2. 환경 변수 설정

`.env` 파일에 다음 설정을 추가:

```env
# RTMP 설정
RTMP_PORT=1935
RTMP_HLS_PORT=8080
RTMP_WEBRTC_PORT=8081
RTMP_API_PORT=8082
RTMP_METRICS_PORT=8083
RTMP_MAX_CONNECTIONS=10
```

## 사용법

### 1. 카메라 연결

카메라를 워커 노드에 연결하려면:

```
rtmp://워커노드IP:1935/스트림키
```

예시:
```
rtmp://192.168.1.100:1935/camera1
rtmp://192.168.1.100:1935/entrance
rtmp://192.168.1.100:1935/parking
```

### 2. GStreamer 파이프라인 생성

RTMP 입력을 사용하는 파이프라인을 생성할 때:

```typescript
// RTMP 풀 방식으로 파이프라인 생성
const pipeline = await gstreamerService.createPipeline(
  'pipeline1',
  'Camera1 Pipeline',
  'cpu-x264',
  {
    input: {
      type: 'rtmp',
      url: 'rtmp://localhost:1935/camera1', // 로컬 MediaMTX 서버
      format: 'h264',
      resolution: '1920x1080',
      framerate: 30,
      bitrate: 5000000,
    },
    output: {
      type: 'rtmp',
      url: 'rtmp://output-server/live/stream1',
      format: 'h264',
      resolution: '1920x1080',
      framerate: 30,
      bitrate: 5000000,
      codec: 'x264',
    },
  }
);
```

### 3. 스트림 모니터링

#### HLS 스트림 확인
```
http://워커노드IP:8080/스트림키/index.m3u8
```

#### WebRTC 스트림 확인
```
webrtc://워커노드IP:8081/스트림키
```

#### API 상태 확인
```
http://워커노드IP:8082/v3/paths/list
```

#### 메트릭 확인
```
http://워커노드IP:8083/metrics
```

## 문제 해결

### 1. MediaMTX가 시작되지 않는 경우

```bash
# MediaMTX 바이너리 확인
which mediamtx

# 권한 확인
ls -la /usr/local/bin/mediamtx

# 포트 사용 중인지 확인
sudo netstat -tlnp | grep :1935
```

### 2. 카메라 연결이 안 되는 경우

```bash
# MediaMTX 로그 확인
journalctl -u mediamtx -f

# 방화벽 설정 확인
sudo ufw status
sudo ufw allow 1935/tcp
```

### 3. GStreamer 파이프라인 오류

```bash
# GStreamer 플러그인 확인
gst-inspect-1.0 rtmpsrc
gst-inspect-1.0 flvdemux

# 디버그 모드로 실행
GST_DEBUG=3 npm run start
```

## 성능 최적화

### 1. 버퍼 설정

```yaml
# mediamtx.yml
rtmp:
  readBufferCount: 1024  # 기본값: 512
  readBufferSize: 8192   # 기본값: 4096
```

### 2. 동시 연결 수 제한

```yaml
# mediamtx.yml
paths:
  all:
    maxReaders: 10
    maxPublishers: 5
```

### 3. GStreamer 파이프라인 최적화

```typescript
// CPU 사용량 최적화
const config = {
  input: {
    // ... 기존 설정
  },
  output: {
    // ... 기존 설정
    codec: 'nvenc', // GPU 가속 사용
  },
  filters: [
    'videoscale method=0', // 빠른 스케일링
    'videorate max-rate=30', // 프레임레이트 제한
  ],
};
```

## 모니터링

### 1. Prometheus 메트릭

워커 노드는 Prometheus 메트릭을 제공합니다:

```
# 파이프라인 상태
fos_worker_pipeline_state{id="pipeline1",name="Camera1"} 1

# RTMP 수신기 상태
fos_worker_rtmp_ingest_state 1
fos_worker_rtmp_cameras_connected 3
```

### 2. 헬스 체크

```bash
# RTMP 수신기 상태 확인
curl http://워커노드IP:8082/v3/paths/list

# GStreamer 서비스 상태 확인
curl http://워커노드IP:3000/health
```

## 보안 고려사항

### 1. 인증 설정

프로덕션 환경에서는 인증을 활성화하세요:

```yaml
# mediamtx.yml
paths:
  all:
    publishUser: "username"
    publishPass: "password"
    readUser: "viewer"
    readPass: "viewerpass"
```

### 2. IP 제한

특정 IP에서만 접근 허용:

```yaml
# mediamtx.yml
paths:
  all:
    publishIPs: ["192.168.1.0/24"]
    readIPs: ["10.0.0.0/8"]
```

### 3. SSL/TLS

HTTPS를 통한 보안 연결:

```yaml
# mediamtx.yml
hls:
  port: 443
  enable: true
  certificateFile: "/path/to/cert.pem"
  keyFile: "/path/to/key.pem"
```

## 참고 자료

- [MediaMTX 공식 문서](https://github.com/bluenviron/mediamtx)
- [GStreamer RTMP 플러그인](https://gstreamer.freedesktop.org/documentation/rtmp/)
- [RTMP 프로토콜 스펙](https://www.adobe.com/devnet/rtmp.html)
