# API 키 검증 시스템 가이드

## 개요

SoloLite 백엔드의 API 키 검증 시스템은 강력하고 유연한 인증 및 권한 관리 기능을 제공합니다.

## 주요 특징

- **다중 소유자 타입 지원**: user, partner, system, service
- **스코프 기반 권한 관리**: 세밀한 접근 제어
- **만료 시간 설정**: 시간 제한 API 키
- **사용량 추적**: API 키 사용 통계
- **레이트 리미팅**: 시간당 요청 제한
- **보안**: SHA-256 해시를 사용한 키 검증

## API 키 형식

```
sk_live_xxxxxxxxxxxx.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

- **접두사**: `sk_live_` (프로덕션) 또는 `sk_test_` (테스트)
- **Key ID**: 12자리 랜덤 문자열
- **Key Secret**: 48자리 랜덤 문자열 (점으로 구분)

## 사용법

### 1. 가드 적용

```typescript
import { ApiKeyGuard } from '@libs/shared';
import { RequireApiKey, RequirePartnerApiKey } from '@libs/shared';

@Controller('cameras')
@UseGuards(ApiKeyGuard)
export class CameraController {
  
  // 필수 API 키 (모든 소유자 타입 허용)
  @Get()
  @RequireApiKey(['camera:read'])
  async getCameras() {
    // 구현
  }

  // 파트너 전용 API 키
  @Post()
  @RequirePartnerApiKey(['camera:write'])
  async createCamera() {
    // 구현
  }

  // 선택적 API 키 (있으면 검증, 없으면 통과)
  @Get('public')
  @OptionalApiKey(['camera:read'])
  async getPublicCameras() {
    // 구현
  }
}
```

### 2. 요청에서 API 키 정보 접근

```typescript
@Get(':id')
@RequireApiKey(['camera:read'])
async getCamera(@Req() request: ApiKeyRequest) {
  // API 키 정보에 접근
  const ownerType = request.ownerType;
  const ownerId = request.ownerId;
  const partner = request.partner;
  const scopes = request.scopes;
  
  // 구현
}
```

### 3. HTTP 헤더에 API 키 포함

```bash
# 방법 1: x-api-key 헤더
curl -H "x-api-key: sk_live_xxxxxxxxxxxx.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
     https://api.sololite.com/cameras

# 방법 2: Authorization 헤더
curl -H "Authorization: Bearer sk_live_xxxxxxxxxxxx.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
     https://api.sololite.com/cameras
```

## API 키 관리

### 1. 스크립트를 사용한 API 키 생성

```bash
# 파트너용 API 키 생성
./scripts/create-api-key.sh partner 123e4567-e89b-12d3-a456-426614174000 "My Partner Key" "camera:read,camera:write"

# 시스템용 API 키 생성
./scripts/create-api-key.sh system null "System Key" "*"

# 사용자용 API 키 생성
./scripts/create-api-key.sh user 456e7890-e89b-12d3-a456-426614174000 "User Key" "camera:read"
```

### 2. API 엔드포인트를 통한 관리

```bash
# API 키 생성
curl -X POST https://api.sololite.com/api-keys \
  -H "Content-Type: application/json" \
  -H "x-api-key: <admin-api-key>" \
  -d '{
    "ownerType": "partner",
    "ownerId": "123e4567-e89b-12d3-a456-426614174000",
    "name": "My Partner Key",
    "scopes": ["camera:read", "camera:write"],
    "expiresAt": "2024-12-31T23:59:59Z"
  }'

# API 키 목록 조회
curl -H "x-api-key: <admin-api-key>" \
     https://api.sololite.com/api-keys

# API 키 비활성화
curl -X DELETE https://api.sololite.com/api-keys/<key-id>/revoke \
  -H "x-api-key: <admin-api-key>"
```

## 스코프 시스템

### 기본 스코프

- `*`: 모든 권한
- `camera:read`: 카메라 읽기
- `camera:write`: 카메라 쓰기
- `camera:delete`: 카메라 삭제
- `partner:read`: 파트너 정보 읽기
- `partner:write`: 파트너 정보 쓰기
- `api_key:create`: API 키 생성
- `api_key:read`: API 키 조회
- `api_key:update`: API 키 수정
- `api_key:delete`: API 키 삭제
- `api_key:revoke`: API 키 비활성화

### 스코프 검증

```typescript
// 여러 스코프 중 하나라도 있으면 통과
@RequireApiKey(['camera:read', 'camera:write'])
async getOrCreateCamera() {
  // camera:read 또는 camera:write 권한이 있으면 접근 가능
}

// 모든 스코프가 있어야 통과 (커스텀 검증)
@RequireApiKey(['camera:read'])
async getCamera(@Req() request: ApiKeyRequest) {
  if (!request.scopes.includes('camera:write')) {
    throw new ForbiddenException('Write permission required');
  }
  // 구현
}
```

## 보안 고려사항

### 1. API 키 저장

- Key Secret은 SHA-256으로 해시화하여 저장
- 원본 Key Secret은 생성 시에만 반환
- 데이터베이스에는 해시된 값만 저장

### 2. 네트워크 보안

- HTTPS 사용 필수
- API 키는 헤더에만 포함 (URL 파라미터 사용 금지)
- 로그에 API 키 값 기록 금지

### 3. 모니터링

- 사용량 추적 및 이상 패턴 감지
- 실패한 인증 시도 로깅
- 정기적인 API 키 로테이션 권장

## 오류 처리

### 일반적인 오류 응답

```json
{
  "statusCode": 401,
  "message": "API key is required",
  "error": "Unauthorized"
}
```

### 오류 유형

- `API key is required`: API 키가 제공되지 않음
- `Invalid API key format`: API 키 형식이 잘못됨
- `API key not found`: 존재하지 않는 API 키
- `Invalid API key`: 잘못된 API 키
- `API key expired`: 만료된 API 키
- `API key is inactive`: 비활성화된 API 키
- `Insufficient permissions`: 권한 부족
- `API key owner type not allowed`: 허용되지 않는 소유자 타입

## 레거시 파트너 API 키 지원

기존 파트너 API 키 시스템과의 호환성을 위해 별도 검증 메서드를 제공합니다:

```typescript
// 파트너 API 키 검증 (64자 고정 길이)
const partner = await apiKeyService.validatePartnerApiKey('64자API키');
if (partner) {
  // 파트너 정보 사용
}
```

## 모범 사례

1. **최소 권한 원칙**: 필요한 최소한의 스코프만 부여
2. **정기적인 로테이션**: API 키 주기적 갱신
3. **만료 시간 설정**: 장기간 사용하는 API 키는 만료 시간 설정
4. **사용량 모니터링**: 비정상적인 사용 패턴 감지
5. **환경별 분리**: 개발/테스트/프로덕션 환경별 API 키 분리

## 문제 해결

### 자주 발생하는 문제

1. **API 키가 인식되지 않음**
   - 헤더 이름 확인 (`x-api-key` 또는 `Authorization`)
   - API 키 형식 확인
   - 공백이나 특수문자 확인

2. **권한 오류**
   - 필요한 스코프 확인
   - 소유자 타입 확인
   - API 키 활성 상태 확인

3. **만료 오류**
   - API 키 만료 시간 확인
   - 시스템 시간 동기화 확인

### 디버깅

```bash
# API 키 검증 테스트
curl -X POST https://api.sololite.com/api-keys/validate \
  -H "Content-Type: application/json" \
  -d '{"apiKey": "your-api-key", "scopes": ["camera:read"]}'
```
