# FOS Worker Service

## 개요

FOS Worker Service는 실제 오버레이 작업을 수행하는 서비스입니다. 카메라로부터 RTMP 영상을 수신하고, GStreamer를 사용해서 오버레이를 적용한 후, Wowza Media Server로 전달하는 역할을 담당합니다.

## 주요 기능

### 1. RTMP 스트림 수신
- **카메라 연결**: 다양한 카메라 소스로부터 RTMP 스트림 수신
- **스트림 검증**: 입력 스트림의 품질 및 형식 검증
- **연결 관리**: 안정적인 RTMP 연결 유지 및 재연결 처리

### 2. GStreamer 기반 오버레이 처리
- **다양한 오버레이 타입 지원**:
  - 텍스트 오버레이 (폰트, 크기, 색상, 위치 등)
  - 이미지 오버레이 (로고, 워터마크 등)
  - 비디오 오버레이
  - 타임스탬프
  - 사용자 정의 오버레이
- **실시간 처리**: 지연 시간 최소화를 위한 최적화된 파이프라인
- **품질 보장**: 고품질 비디오 출력 유지

### 3. Wowza Media Server 전달
- **스트림 출력**: 처리된 영상을 Wowza로 RTMP 전송
- **형식 변환**: 다양한 출력 형식 지원 (H.264, H.265 등)
- **대역폭 최적화**: 네트워크 상황에 따른 적응형 품질 조정

### 4. 작업 관리 및 모니터링
- **작업 큐 관리**: 우선순위 기반 작업 스케줄링
- **실시간 모니터링**: 처리 상태, 성능 메트릭, 오류 추적
- **자동 복구**: 장애 발생 시 자동 복구 및 재시작

## 아키텍처

```
┌─────────────────┐    ┌──────────────────────┐    ┌─────────────────┐
│   Camera       │───▶│  FOS Worker         │───▶│  Wowza Media    │
│   (RTMP)       │    │  Service             │    │  Server         │
└─────────────────┘    │                      │    └─────────────────┘
                       │  ┌─────────────────┐ │
                       │  │  RTMP Input     │ │
                       │  │  Handler        │ │
                       │  └─────────────────┘ │
                       │           │          │
                       │  ┌─────────────────┐ │
                       │  │  GStreamer      │ │
                       │  │  Pipeline       │ │
                       │  │  (Overlay)      │ │
                       │  └─────────────────┘ │
                       │           │          │
                       │  ┌─────────────────┐ │
                       │  │  RTMP Output    │ │
                       │  │  Handler        │ │
                       │  └─────────────────┘ │
                       └──────────────────────┘
```

## 기술 스택

### 백엔드
- **NestJS**: Node.js 기반 프레임워크
- **TypeScript**: 타입 안전성 보장
- **Swagger**: API 문서화

### 미디어 처리
- **GStreamer**: 멀티미디어 파이프라인 처리
- **FFmpeg**: 비디오/오디오 코덱 지원
- **RTMP**: 실시간 스트리밍 프로토콜

### 모니터링
- **로깅**: 구조화된 로그 시스템
- **메트릭**: 성능 지표 수집
- **헬스 체크**: 서비스 상태 모니터링

## API 엔드포인트

### FOS Worker
- `GET /fos-worker/health` - Worker 상태 확인
- `GET /fos-worker/info` - Worker 정보 조회
- `POST /fos-worker/register` - FOS Controller에 등록

### 오버레이 작업
- `POST /overlay/jobs` - 오버레이 작업 생성
- `GET /overlay/jobs/:jobId` - 작업 상태 조회
- `PUT /overlay/jobs/:jobId/status` - 작업 상태 업데이트
- `DELETE /overlay/jobs/:jobId` - 작업 취소

### RTMP 처리
- `POST /rtmp/streams` - RTMP 스트림 시작
- `GET /rtmp/streams/:streamId` - 스트림 상태 조회
- `DELETE /rtmp/streams/:streamId` - 스트림 중지

### GStreamer
- `POST /gstreamer/pipelines` - 파이프라인 생성
- `GET /gstreamer/pipelines/:pipelineId` - 파이프라인 상태
- `PUT /gstreamer/pipelines/:pipelineId/control` - 파이프라인 제어
- `GET /gstreamer/pipelines/:pipelineId/metrics` - 성능 메트릭

## 환경 설정

### 필수 환경 변수
```bash
# 서비스 설정
SERVICE_NAME=api-fos-worker-service
PORT=3006
NODE_ENV=development

# FOS Controller 연결
FOS_CONTROLLER_ENDPOINT=http://localhost:3005
WORKER_ID=worker-001
WORKER_NAME=FOS Worker 1

# RTMP 설정
RTMP_INPUT_ENDPOINT=rtmp://localhost:1935
RTMP_INPUT_APP=live

# GStreamer 설정
GSTREAMER_PIPELINE_CONFIG=./config/gstreamer-pipeline.json
GSTREAMER_PLUGIN_PATH=/usr/lib/gstreamer-1.0

# Wowza 설정
WOWZA_SERVER_ENDPOINT=rtmp://localhost:1935
WOWZA_STREAM_NAME=overlay
```

## 실행 방법

### 1. 의존성 설치
```bash
npm install
```

### 2. 환경 설정
```bash
cp env.example .env
# .env 파일을 편집하여 실제 설정값 입력
```

### 3. GStreamer 설치 (Ubuntu/Debian)
```bash
sudo apt-get update
sudo apt-get install gstreamer1.0-tools gstreamer1.0-plugins-base \
                     gstreamer1.0-plugins-good gstreamer1.0-plugins-bad \
                     gstreamer1.0-plugins-ugly gstreamer1.0-libav \
                     gstreamer1.0-dev libgstreamer1.0-dev \
                     libgstreamer-plugins-base1.0-dev
```

### 4. 개발 모드 실행
```bash
npm run serve
```

### 5. 프로덕션 빌드
```bash
npm run build
npm run serve:production
```

## GStreamer 파이프라인 예시

### 기본 RTMP → RTMP 파이프라인
```bash
gst-launch-1.0 \
  rtmpsrc location=rtmp://localhost:1935/live/input ! \
  flvdemux ! \
  h264parse ! \
  avdec_h264 ! \
  videoconvert ! \
  textoverlay text="FOS Overlay" font-desc="Sans 24" \
    x-absolute=10 y-absolute=10 ! \
  videoconvert ! \
  x264enc ! \
  h264parse ! \
  flvmux ! \
  rtmpsink location=rtmp://localhost:1935/live/output
```

### 고급 오버레이 파이프라인
```bash
gst-launch-1.0 \
  rtmpsrc location=rtmp://localhost:1935/live/input ! \
  flvdemux ! \
  h264parse ! \
  avdec_h264 ! \
  videoconvert ! \
  textoverlay text="Live Stream" font-desc="Arial 32" \
    x-absolute=20 y-absolute=20 color=0xFFFFFFFF ! \
  textoverlay text="Timestamp: %Y-%m-%d %H:%M:%S" \
    font-desc="Monospace 16" x-absolute=20 y-absolute=60 ! \
  videoconvert ! \
  x264enc bitrate=2000 ! \
  h264parse ! \
  flvmux ! \
  rtmpsink location=rtmp://localhost:1935/live/output
```

## 모니터링 및 로깅

### 로그 레벨
- **ERROR**: 오류 및 장애 상황
- **WARN**: 경고 및 주의사항
- **INFO**: 일반 정보 및 상태 변경
- **DEBUG**: 상세 디버깅 정보
- **VERBOSE**: 매우 상세한 정보

### 성능 메트릭
- **FPS**: 초당 처리 프레임 수
- **Latency**: 처리 지연 시간
- **CPU Usage**: CPU 사용률
- **Memory Usage**: 메모리 사용률
- **Network Bandwidth**: 네트워크 대역폭 사용률

## 트러블슈팅

### 일반적인 문제
1. **GStreamer 플러그인 누락**: 필요한 플러그인 설치 확인
2. **RTMP 연결 실패**: 네트워크 및 방화벽 설정 확인
3. **메모리 부족**: 동시 작업 수 제한 또는 리소스 증가
4. **성능 저하**: GStreamer 파이프라인 최적화

### 로그 확인
```bash
# 서비스 로그 확인
tail -f logs/fos-worker.log

# GStreamer 로그 확인
export GST_DEBUG=3
export GST_DEBUG_FILE=./logs/gstreamer.log

# 에러 로그 확인
grep "ERROR" logs/fos-worker.log
```

## 확장성

### 수평 확장
- 여러 FOS Worker 인스턴스 실행
- 로드 밸런서를 통한 작업 분산
- 공유 저장소를 통한 상태 동기화

### 수직 확장
- 고성능 하드웨어 사용
- GPU 가속 활용 (NVENC, QSV 등)
- 메모리 및 CPU 리소스 증가

## 보안

### 인증
- JWT 기반 API 인증
- Worker 간 통신 암호화
- 접근 권한 관리

### 네트워크 보안
- RTMP over SSL/TLS
- 방화벽 규칙 설정
- VPN 또는 프라이빗 네트워크 사용

## 라이센스

이 프로젝트는 MIT 라이센스 하에 배포됩니다.
