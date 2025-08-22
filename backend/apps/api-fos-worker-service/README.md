# FOS Worker Service

FOS (Face Overlay System) Worker Service는 GStreamer/FFmpeg을 사용하여 RTMP 스트림에 실시간 오버레이를 적용하는 고성능 워커 서비스입니다.

## 주요 기능

### 🎬 GStreamer/FFmpeg 프로세스 실행
- **child_process spawn**을 통한 안전한 프로세스 관리
- **파이프라인 preset** 시스템 (CPU x264, GPU NVENC)
- **자동 재시작 정책** 및 장애 복구
- **프로세스 생명주기** 모니터링

### 🔄 RTMP in→overlay→RTMP out 파이프라인
- **CPU x264 preset**: 소프트웨어 기반 H.264 인코딩
- **GPU NVENC preset**: NVIDIA GPU 가속 H.264 인코딩
- **실시간 오버레이**: 텍스트, 이미지, 워터마크 등
- **스트림 품질 유지**: 원본 품질 보존

### 📊 헬스비트 및 메트릭
- **ingress FPS/bitrate/latency** 모니터링
- **Prometheus 메트릭** 내보내기
- **실시간 성능 지표** 수집
- **시스템 리소스** 사용량 추적

### ⚡ 작업 관리 및 백프레셔
- **동시 파이프라인 N개** 제한
- **작업 큐** 및 우선순위 관리
- **백프레셔 제어** 시스템
- **자동 부하 분산**

## 아키텍처

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   RTMP Input    │───▶│  GStreamer      │───▶│  RTMP Output    │
│   Stream        │    │  Pipeline       │    │  Stream         │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Overlay       │
                       │   Engine        │
                       └─────────────────┘
```

## 설치 및 실행

### 필수 요구사항

- **Node.js** 18+ 
- **GStreamer** 1.0+
- **FFmpeg** 4.0+
- **NVIDIA GPU** (NVENC 사용 시)

### 환경 설정

```bash
# 환경 변수 파일 복사
cp env.example .env

# 환경 변수 설정
NODE_ENV=development
PORT=3001
WORKER_ID=worker-001
MAX_CONCURRENT_JOBS=4
MAX_CONCURRENT_PIPELINES=4
```

### 의존성 설치

```bash
# 프로젝트 루트에서
npm install

# GStreamer 플러그인 설치 (Ubuntu/Debian)
sudo apt-get install gstreamer1.0-plugins-base gstreamer1.0-plugins-good \
                     gstreamer1.0-plugins-bad gstreamer1.0-plugins-ugly \
                     gstreamer1.0-libav gstreamer1.0-tools

# FFmpeg 설치
sudo apt-get install ffmpeg
```

### 서비스 실행

```bash
# 개발 모드
npm run serve:worker

# 프로덕션 빌드
npm run build:worker
npm run serve:worker:production
```

## API 엔드포인트

### GStreamer 파이프라인 관리

```http
# 파이프라인 생성
POST /api/gstreamer/pipelines
{
  "name": "overlay-pipeline",
  "config": {
    "input": { "type": "rtmp", "url": "rtmp://input/stream" },
    "output": { "type": "rtmp", "url": "rtmp://output/stream", "codec": "x264" },
    "overlays": [...]
  }
}

# 파이프라인 상태 조회
GET /api/gstreamer/pipelines/{id}

# 파이프라인 제어
PUT /api/gstreamer/pipelines/{id}/control
{
  "command": "start|stop|restart"
}

# Prometheus 메트릭
GET /api/gstreamer/metrics/prometheus
```

### 오버레이 작업 관리

```http
# 작업 제출
POST /api/overlay/jobs
{
  "jobId": "job-001",
  "inputStreamUrl": "rtmp://input/stream",
  "outputStreamUrl": "rtmp://output/stream",
  "overlays": [
    {
      "type": "text",
      "text": "Live Overlay",
      "position": "top-left",
      "x": 10,
      "y": 10
    }
  ]
}

# 작업 상태 조회
GET /api/overlay/jobs/{id}

# 큐 상태 확인
GET /api/overlay/queue/status

# 백프레셔 상태
GET /api/overlay/queue/backpressure
```

### RTMP 스트림 관리

```http
# 스트림 상태 확인
GET /api/rtmp/health

# 시스템 리소스
GET /api/gstreamer/system/resources
```

## 파이프라인 Preset

### CPU x264 Preset
```bash
gst-launch-1.0 \
  rtspsrc location=rtmp://input/stream ! \
  h264parse ! avdec_h264 ! \
  textoverlay text="Overlay Text" xpos=10 ypos=10 ! \
  x264enc ! \
  h264parse ! flvmux ! \
  rtmpsink location=rtmp://output/stream
```

### GPU NVENC Preset
```bash
gst-launch-1.0 \
  rtspsrc location=rtmp://input/stream ! \
  h264parse ! avdec_h264 ! \
  textoverlay text="Overlay Text" xpos=10 ypos=10 ! \
  nvenc ! \
  h264parse ! flvmux ! \
  rtmpsink location=rtmp://output/stream
```

## 모니터링 및 메트릭

### Prometheus 메트릭

```prometheus
# 파이프라인 상태
fos_worker_pipeline_state{id="pipeline-001",name="overlay-pipeline"} 1

# 성능 메트릭
fos_worker_pipeline_fps{id="pipeline-001"} 30.5
fos_worker_pipeline_bitrate{id="pipeline-001"} 5000000
fos_worker_pipeline_latency{id="pipeline-001"} 75.2

# RTMP 스트림 메트릭
fos_worker_rtmp_stream_state{id="stream-001",name="live-stream"} 1
fos_worker_rtmp_stream_fps{id="stream-001"} 29.8
```

### 헬스 체크

```http
GET /api/gstreamer/health
GET /api/overlay/health
GET /api/rtmp/health

Response:
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "service": "GStreamer"
}
```

## 성능 튜닝

### 동시성 설정
```bash
# 동시 작업 수
MAX_CONCURRENT_JOBS=4

# 동시 파이프라인 수
MAX_CONCURRENT_PIPELINES=4

# 동시 RTMP 스트림 수
MAX_CONCURRENT_STREAMS=8
```

### 백프레셔 제어
```bash
# 백프레셔 임계값 (0.0-1.0)
BACKPRESSURE_THRESHOLD=0.8

# 큐 크기
MAX_QUEUE_SIZE=100

# 작업 타임아웃 (ms)
JOB_TIMEOUT=300000
```

### GPU 최적화
```bash
# NVIDIA GPU 사용
ENABLE_NVIDIA_GPU=true

# NVENC 프리셋
NVENC_PRESET=fast

# NVENC 품질 (낮을수록 고품질)
NVENC_QUALITY=23
```

## 장애 복구

### 자동 재시작
- **파이프라인 크래시** 시 자동 재시작
- **최대 재시작 시도 횟수** 제한
- **지연 재시작**으로 시스템 안정성 확보

### 오류 처리
- **프로세스 종료 코드** 모니터링
- **stderr 로그** 분석 및 오류 추적
- **타임아웃 기반** 장애 감지

### 상태 복구
- **서비스 재시작** 시 이전 상태 복원
- **작업 큐** 지속성 보장
- **메트릭 데이터** 보존

## 로깅

### 로그 레벨
```bash
LOG_LEVEL=info  # debug, info, warn, error
LOG_FORMAT=json # json, simple
```

### 로그 예시
```json
{
  "level": "info",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "service": "GStreamer",
  "message": "Pipeline pipeline-001 started successfully",
  "pipelineId": "pipeline-001",
  "preset": "cpu-x264"
}
```

## 개발 가이드

### 새로운 Preset 추가
```typescript
// gstreamer.service.ts
private initializePresets(): void {
  this.pipelinePresets.set('custom-preset', {
    name: 'custom-preset',
    description: '사용자 정의 프리셋',
    config: { ... },
    gstreamerCommand: 'gst-launch-1.0',
    ffmpegCommand: 'ffmpeg',
  });
}
```

### 새로운 오버레이 타입 추가
```typescript
// overlay-job.dto.ts
export enum OverlayType {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  CUSTOM = 'custom', // 새로운 타입
}
```

### 메트릭 확장
```typescript
// gstreamer.service.ts
getPrometheusMetrics(): string {
  let metrics = '';
  
  // 새로운 메트릭 추가
  metrics += `# HELP fos_worker_custom_metric Custom metric\n`;
  metrics += `# TYPE fos_worker_custom_metric gauge\n`;
  metrics += `fos_worker_custom_metric{id="${id}"} ${value}\n`;
  
  return metrics;
}
```

## 문제 해결

### 일반적인 문제

1. **GStreamer 플러그인 누락**
   ```bash
   sudo apt-get install gstreamer1.0-plugins-ugly
   ```

2. **NVIDIA GPU 인식 실패**
   ```bash
   nvidia-smi  # GPU 상태 확인
   sudo apt-get install nvidia-utils-xxx
   ```

3. **포트 충돌**
   ```bash
   netstat -tulpn | grep :3001  # 포트 사용 확인
   ```

4. **메모리 부족**
   ```bash
   # 동시 파이프라인 수 줄이기
   MAX_CONCURRENT_PIPELINES=2
   ```

### 디버깅

```bash
# GStreamer 디버그 로그
export GST_DEBUG=2

# 상세 로그 레벨
LOG_LEVEL=debug

# 메트릭 수집 간격 줄이기
METRICS_COLLECTION_INTERVAL=1000
```

## 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다.

## 기여

버그 리포트, 기능 제안, 풀 리퀘스트를 환영합니다.

## 연락처

- **개발팀**: dev@company.com
- **문서**: https://docs.company.com/fos-worker
- **이슈 트래커**: https://github.com/company/fos-worker/issues
