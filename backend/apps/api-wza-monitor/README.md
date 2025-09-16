# API Wza Monitor Service

Wowza 노드 모니터링 및 최적 노드 선택 서비스입니다.

## 기능

- **메트릭 수집**: 10초마다 Wowza 노드들의 시스템 리소스 및 스트림 정보 수집
- **라우터 점수 계산**: CPU, 메모리, 네트워크, 디스크 I/O 기반 종합 점수 산출
- **최적 노드 선택**: gRPC를 통한 실시간 최적 노드 제공
- **고급 노드 관리**: 드레인 모드, 유지보수, 세션/대역폭 제한 지원

## 실행

```bash
# 개발 모드
nx serve api-wza-monitor

# 프로덕션 빌드
nx build api-wza-monitor

# 테스트
nx test api-wza-monitor
```

## 환경 변수

- `DATABASE_URL`: PostgreSQL 연결 URL
- `REDIS_HOST`: Redis 호스트
- `REDIS_PORT`: Redis 포트
- `REDIS_PASSWORD`: Redis 비밀번호
- `WOWZA_API_USER`: Wowza API 사용자명
- `WOWZA_API_PASS`: Wowza API 비밀번호
- `PORT`: HTTP 서버 포트 (기본: 3005)
- `GRPC_BIND`: gRPC 서버 바인딩 (기본: 0.0.0.0:50058)

## API

### gRPC

- **GetBestNode**: 최적 노드 선택
  - 요청: `partner_id`, `app`, `protocol`, `max_age_sec`
  - 응답: 노드 정보, 라우터 점수, 포트 정보 등
