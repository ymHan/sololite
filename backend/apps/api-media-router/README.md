# API Media Router Service

미디어 라우팅 및 URL 생성 서비스입니다.

## 기능

- **최적 노드 선택**: gRPC를 통한 실시간 최적 노드 조회
- **URL 생성**: RTMP 인제스트, HLS/DASH 재생 URL 생성
- **파트너 인증**: API 키/JWT 기반 파트너 인증 및 ACL 확인
- **캐시 처리**: Redis 기반 응답 캐싱
- **레이트 리밋**: 파트너별 요청 제한
- **서명 처리**: URL 보안을 위한 서명 생성/검증

## 실행

```bash
# 개발 모드
nx serve api-media-router

# 프로덕션 빌드
nx build api-media-router

# 테스트
nx test api-media-router
```

## 환경 변수

- `REDIS_HOST`: Redis 호스트
- `REDIS_PORT`: Redis 포트
- `REDIS_PASSWORD`: Redis 비밀번호
- `WZA_MONITOR_GRPC_URL`: Wza Monitor gRPC 서비스 URL (데이터베이스 작업용)
- `PORT`: HTTP 서버 포트 (기본: 3004)
- `GRPC_BIND`: gRPC 서버 바인딩 (기본: 0.0.0.0:50057)
- `SIGNATURE_SECRET_KEY`: URL 서명용 비밀키
- `CORS_ORIGIN`: CORS 허용 오리진

**참고**: 이 서비스는 직접적인 데이터베이스 연결을 사용하지 않습니다. 모든 데이터 작업은 `wza_service`와의 gRPC 통신을 통해 수행됩니다.

## API

### HTTP REST

- `POST /api/v1/media-router/stream-url` - 통합 스트림 URL 생성
- `POST /api/v1/media-router/ingest-url` - 인제스트 URL 생성
- `POST /api/v1/media-router/playback-url` - 재생 URL 생성
- `GET /api/v1/media-router/rtmp-ingest` - RTMP 인제스트 URL (간편)
- `GET /api/v1/media-router/hls-playback` - HLS 재생 URL (간편)
- `GET /api/v1/media-router/health` - 서비스 상태 확인

### gRPC

- **GetStreamUrl**: 통합 스트림 URL 생성
- **GetIngestUrl**: 인제스트 URL 생성
- **GetPlaybackUrl**: 재생 URL 생성
