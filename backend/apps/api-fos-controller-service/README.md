# FOS Controller Service

## 개요

FOS Controller Service는 overlay 서비스를 담당하는 fos-worker와 4대의 미디어 서버 간의 영상 배분을 판단하는 핵심 서비스입니다.

## 주요 기능

### 1. 미디어 서버 로드 밸런싱
- **4대 미디어 서버 관리**: RTMP 서버와 Wowza Media Server를 포함한 4대 서버의 상태 모니터링
- **다양한 배분 전략 지원**:
  - Round Robin: 순차적 배분
  - Least Connections: 연결 수가 가장 적은 서버에 배분
  - Weighted: 서버 가중치 기반 배분
  - Load-based: CPU/메모리 사용률 기반 배분

### 2. FOS Worker 관리
- **Worker 등록/해제**: 동적으로 FOS Worker 추가/제거
- **작업 분배**: 오버레이 작업을 적절한 Worker에 할당
- **상태 모니터링**: Worker의 CPU, 메모리, 작업 상태 실시간 추적

### 3. 스트림 관리
- **스트림 배분**: 카메라 스트림을 적절한 미디어 서버에 배분
- **오버레이 처리**: 텍스트, 이미지, 워터마크 등 오버레이 작업 관리
- **통합 처리**: 스트림과 오버레이를 함께 처리하는 통합 API

### 4. 시스템 최적화
- **자동 최적화**: 서버 부하 분석 및 자동 최적화 제안
- **헬스 체크**: 정기적인 서버 및 Worker 상태 점검
- **성능 모니터링**: 실시간 성능 지표 수집 및 분석

## 아키텍처

```
┌─────────────────┐    ┌──────────────────────┐    ┌─────────────────┐
│   Client App    │───▶│  FOS Controller      │───▶│  Media Servers  │
│                 │    │  Service             │    │                 │
└─────────────────┘    └──────────────────────┘    │  ├─ RTMP Server  │
                                                   │  ├─ RTMP Server  │
                                                   │  ├─ Wowza Server │
                                                   │  └─ Wowza Server │
                                                   └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │  FOS Workers    │
                       │                 │
                       │  ├─ Worker 1    │
                       │  ├─ Worker 2    │
                       │  └─ Worker N    │
                       └─────────────────┘
```

## API 엔드포인트

### FOS Controller
- `POST /fos-controller/streams` - 스트림 요청 처리
- `POST /fos-controller/overlay-jobs` - 오버레이 작업 할당
- `POST /fos-controller/streams-with-overlay` - 통합 처리
- `GET /fos-controller/system/status` - 시스템 상태 조회
- `POST /fos-controller/system/optimize` - 시스템 최적화

### Media Distribution
- `POST /media-distribution/streams` - 스트림 배분
- `GET /media-distribution/status` - 배분 상태 조회
- `PUT /media-distribution/config/load-balancing` - 로드 밸런싱 설정
- `GET /media-distribution/analytics` - 분석 정보

### FOS Worker
- `POST /fos-worker/register` - Worker 등록
- `POST /fos-worker/jobs/assign` - 작업 할당
- `GET /fos-worker/workers` - Worker 목록
- `GET /fos-worker/analytics` - Worker 분석

## 환경 설정

### 필수 환경 변수
```bash
# 서비스 설정
SERVICE_NAME=api-fos-controller-service
PORT=3005
NODE_ENV=development

# 미디어 서버 설정
MEDIA_SERVER_COUNT=4
MEDIA_SERVER_ENDPOINTS=http://localhost:4001,http://localhost:4002,http://localhost:4003,http://localhost:4004

# FOS Worker 설정
FOS_WORKER_ENDPOINT=http://localhost:3006

# 로드 밸런싱 설정
LOAD_BALANCING_STRATEGY=round-robin
HEALTH_CHECK_INTERVAL=30000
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

### 3. 개발 모드 실행
```bash
npm run serve
```

### 4. 프로덕션 빌드
```bash
npm run build
npm run serve:production
```

## 배분 전략

### Round Robin
- 가장 기본적인 배분 방식
- 순차적으로 각 서버에 스트림 할당
- 서버 부하를 고려하지 않음

### Least Connections
- 현재 연결 수가 가장 적은 서버에 배분
- 서버 부하를 고려한 균등 분배
- 실시간 부하 상황 반영

### Weighted
- 서버별 가중치를 설정하여 배분
- 성능이 좋은 서버에 더 많은 부하 할당
- 서버 성능에 따른 차등 배분

### Load-based
- CPU 및 메모리 사용률을 고려한 배분
- 가장 효율적인 서버 선택
- 복잡한 부하 계산 필요

## 모니터링 및 로깅

### 헬스 체크
- 미디어 서버: 30초마다 상태 점검
- FOS Worker: 30초마다 상태 점검
- 자동 장애 감지 및 복구

### 로깅
- 구조화된 로그 출력
- 요청/응답 로깅
- 에러 추적 및 디버깅

### 메트릭
- 서버별 연결 수
- CPU/메모리 사용률
- 작업 처리량
- 응답 시간

## 확장성

### 수평 확장
- 여러 FOS Controller 인스턴스 실행
- 로드 밸런서를 통한 트래픽 분산
- 상태 공유를 위한 Redis/DB 연동

### 수직 확장
- 더 많은 미디어 서버 추가
- FOS Worker 수 증가
- 고성능 하드웨어 사용

## 보안

### 인증
- JWT 기반 인증
- API 키 인증
- 역할 기반 접근 제어

### 권한 관리
- 서비스별 권한 설정
- API 엔드포인트별 접근 제어
- 감사 로그 기록

## 트러블슈팅

### 일반적인 문제
1. **미디어 서버 연결 실패**: 서버 상태 및 네트워크 연결 확인
2. **FOS Worker 할당 실패**: Worker 상태 및 용량 확인
3. **성능 저하**: 로드 밸런싱 전략 및 서버 리소스 확인

### 로그 확인
```bash
# 서비스 로그 확인
tail -f logs/fos-controller.log

# 에러 로그 확인
grep "ERROR" logs/fos-controller.log
```

## 라이센스

이 프로젝트는 MIT 라이센스 하에 배포됩니다.

