# 📹 API Camera Control Service

카메라의 실시간 제어 및 명령 관리를 담당하는 마이크로서비스입니다.

## 🎯 주요 기능

### 📹 제어 명령 관리
- **PTZ 제어**: 팬/틸트 동작, 홈 위치 이동, 프리셔트 활성화
- **줌 제어**: 줌 인/아웃, 줌 정지, 줌 리셋
- **포커스 제어**: 포커스 조정, 오토 포커스, 매뉴얼 포커스
- **실시간 명령 처리**: 우선순위 기반 명령 큐 처리

### 🎛️ 카메라 프리셋 관리
- **프리셋 생성/수정/삭제**: 카메라 위치 저장 및 관리
- **프리셋 활성화**: 저장된 위치로 즉시 이동
- **프리셋 통계**: 사용 빈도 및 활용도 분석
- **스냅샷 연동**: 프리셋 저장 시 이미지 캡처

### 📎 세션 관리
- **실시간 세션**: 활동 상태 모니터링
- **세션 품질 추적**: 연결 품질 점수 계산
- **자동 정리**: 만료된 세션 관리
- **명령 추적**: 세션별 명령 실행 이력

### 📊 모니터링 및 분석
- **명령 통계**: 성공률, 응답시간 분석
- **디바이스 효율성**: 기기별 제어 효율성 측정
- **오류 패턴 탐지**: 명령 실패 패턴 분석
- **헬스 체크**: 시스템 상태 모니터링

## 🚀 API 엔드포인트

### 기본 서비스 정보
- `GET /camera-control/health` - 서비스 헬스 체크
- `GET /camera-control/stats` - 서비스 통계 정보

### 제어 명령 관리
- `POST /camera-control/command` - 새로운 제어 명령 생성
- `GET /camera-control/commands` - 명령 목록 조회
- `POST /camera-control/commands/:commandId/execute` - 명령 실행

### PTZ 제어
- `POST /camera-control/ptz/move` - PTZ 이동
- `POST /camera-control/ptz/stop` - PTZ 정지
- `POST /camera-control/ptz/home` - 홈 위치로 이동

### 줌 제어
- `POST /camera-control/zoom/control` - 줌 조절
- `POST /camera-control/zoom/stop` - 줌 정지

### 포커스 제어
- `POST /camera-control/focus/control` - 포커스 조절

### 프리셋 관리
- `POST /camera-control/presets` - 프리셋 생성

- `GET /camera-control/presets/:deviceId` - 디바이스 프리셋 목록
- `POST /camera-control/presets/:deviceId/:presetNumber/activate` - 프리셋 활성화

### 세션 관리
- `POST /camera-control/sessions` - 세션 생성
- `PUT /camera-control/sessions/:sessionId/status` - 세션 상태 업데이트

## 🗃️ 데이터베이스 스키마

### 핵심 테이블
- `control_commands` - 제어 명령 히스토리 (일 단위 파티셔닝)
- `camera_presets` - 카메라 프리셋 저장
- `camera_sessions` - 실시간 세션 관리
- `camera_control_events` - 제어 이벤트 로그 (일 단위 파티셔닝)

### 주요 뷰
- `camera_control_service_health` - 서비스 헬스 대시보드
- `device_control_efficiency` - 기기별 제어 효율성
- `preset_utilization_analytics` - 프리셋 활용도 분석
- `command_error_patterns` - 명령 오류 패턴

## ⚙️ 환경 설정

```bash
# .env.local에 추가된 설정들
CAMERA_CONTROL_PORT=3090
CAMERA_CONTROL_DB_NAME=camera_control_service
CAMERA_CONTROL_MAX_RETRIES=3
CAMERA_CONTROL_COMMAND_TIMEOUT_MS=5000
CAMERA_CONTROL_SESSION_TIMEOUT_SECONDS=3600
CAMERA_CONTROL_RATE_LIMIT_PER_MINUTE=1000
```

## 🛠️ 설치 및 실행

### 1. 데이터베이스 설정
```bash
# 카메라 제어 서비스용 데이터베이스 생성
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_WRITE_HOST" -p "$DB_WRITE_PORT" -U "$DB_USERNAME" -d camera_control_service -f backend/sql/camera_control_service_complete.sql
```

### 2. 서비스 실행
```bash
# 개발 환경에서 실행
cd backend
npx nx serve api-camera-control

# 또는 직접 실행
node dist/apps/api-camera-control/main.js
```

### 3. 서비스 확인
```bash
# 헬스 체크
curl http://localhost:3090/api/v1/camera-control/health

# 통계 확인
curl http://localhost:3090/api/v1/camera-control/stats
```

## 📋 예제 사용법

### PTZ 제어 예제
```bash
# 카메라를 위로 이동
curl -X POST http://localhost:3090/api/v1/camera-control/ptz/move \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "camera-device-uuid",
    "action": "move_up",
    "speed": 20,
    "duration": 2000
  }'

# 저장된 프리션트 활성화
curl -X POST http://localhost:3090/api/v1/camera-control/presets/camera-device-uuid/1/activate
```

### 프리셋 생성 예제
```bash
# 새 프리셋 생성
curl -X POST http://localhost:3090/api/v1/camera-control/presets \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "camera-device-uuid",
    "presetNumber": 1,
    "presetName": "정문 감시",
    "description": "건물 정문 모니터링용 프리셋",
    "createSnapshot": true,
    "tags": ["정문", "감시", "주요위치"]
  }'
```

## 🔧 다른 서비스와의 차이점

### 기존 `api-camera` 서비스와 비교
- **`api-camera`**: 카메라 등록, 모델 관리, 장치 CRUD
- **`api-camera-control`**: 실시간 제어, 명령 관리, 프리셋 제어

서로 상호 보완적인 역할을 하며, 카메라 생명주기의 서로 다른 단계를 담당합니다.

## 🎯 향후 확장 계획

- **일괄 제어**: 여러 카메라 동시 제어
- **일정 관리**: 시간 기반 자동 카메라 동작
- **AI 연동**: 객체 추적 시 카메라 자동 위치 조정
- **애니메이션**: 부드러운 카메라 이동 경로 생성

---

이제 완전한 카메라 제어 마이크로서비스가 준비되었습니다! 🚀
