# GStreamer Worker Service Security Documentation

## 개요

이 문서는 GStreamer Worker Service의 보안 기능과 설정에 대해 설명합니다.

## 보안 아키텍처

### 1. 내부 서명/HMAC 검증

컨트롤러에서 워커로의 모든 API 호출은 HMAC 서명을 통해 검증됩니다.

#### HMAC 서명 생성 (컨트롤러 측)

```typescript
import * as crypto from 'crypto';

const createHmacSignature = (payload: any, secret: string, algorithm: string = 'sha256') => {
  const timestamp = Date.now();
  const nonce = crypto.randomBytes(16).toString('hex');
  
  const message = `${timestamp}:${nonce}:${JSON.stringify(payload)}`;
  const signature = crypto
    .createHmac(algorithm, secret)
    .update(message)
    .digest('hex');
    
  return {
    signature,
    timestamp,
    nonce,
    payload
  };
};
```

#### HMAC 서명 검증 (워커 측)

```typescript
// 오버레이 작업 제출 시 보안 검증
const result = await gstreamerService.submitOverlayJobWithSecurity(
  jobData,
  signedRequest,
  clientIp
);
```

#### 보안 특징

- **타임스탬프 검증**: 5분 이내의 요청만 허용
- **Nonce 중복 사용 방지**: 재생 공격 방지
- **타이밍 안전 비교**: 타이밍 공격 방지
- **알고리즘**: SHA-256 또는 SHA-512 지원

### 2. 네트워크 보안 및 VLAN 격리

#### VLAN 구성

- **VLAN 30**: 워커 노드, MediaMTX, Wowza 서버
- **VLAN 20**: 컨트롤러, 관리 CMS

#### 방화벽 규칙

```yaml
# RTMP 포트 (1935) - VLAN 30만 허용
- port: 1935
  allowed_vlans: [30]
  description: "RTMP streaming"

# 워커 API 포트 (3000) - VLAN 20만 허용  
- port: 3000
  allowed_vlans: [20]
  description: "Worker API access"
```

#### 네트워크 검증

```typescript
// 클라이언트 IP의 VLAN 확인
const networkSecurity = gstreamerService.validateNetworkSecurity(clientIp);

if (!networkSecurity.isAllowed) {
  throw new ForbiddenException('Network access denied');
}

// VLAN 기반 접근 제어
if (networkSecurity.clientVlan !== securityConfig.vlanConfig.controller) {
  throw new ForbiddenException('Invalid VLAN access');
}
```

### 3. 프로세스 수명 관리

#### 프로세스 종료 프로세스

1. **SIGTERM 전송**: 정상 종료 시도
2. **타임아웃 대기**: 설정된 시간만큼 대기
3. **SIGKILL 전송**: 강제 종료
4. **좀비 프로세스 감지**: 정리 스케줄링

#### 설정 가능한 타임아웃

```typescript
processTimeout: {
  sigterm: 5000,  // SIGTERM 대기 시간 (5초)
  sigkill: 3000,  // SIGKILL 강제 종료 시간 (3초)
}
```

#### 좀비 프로세스 방지

```typescript
// 프로세스 종료 실패 시 좀비로 표시
private markProcessAsZombie(id: string, process: ChildProcess): void {
  this.zombieProcesses.add(id);
  
  // 1분 후 자동 정리 스케줄링
  setTimeout(() => {
    this.cleanupZombieProcess(id);
  }, 60000);
}
```

## 보안 설정

### 환경 변수

```bash
# HMAC 보안
SECURITY_HMAC_SECRET=your-super-secret-key
SECURITY_HMAC_ALGORITHM=sha256

# 네트워크 보안
SECURITY_ALLOWED_NETWORKS=10.0.0.0/8,172.16.0.0/12,192.168.0.0/16
SECURITY_VLAN_WORKER=30
SECURITY_VLAN_CONTROLLER=20

# 방화벽 규칙
SECURITY_FIREWALL_RTMP_PORT=1935
SECURITY_FIREWALL_WORKER_API_PORT=3000
SECURITY_FIREWALL_ALLOWED_IPS=192.168.1.100,10.0.0.100

# 프로세스 관리
SECURITY_PROCESS_TIMEOUT_SIGTERM=5000
SECURITY_PROCESS_TIMEOUT_SIGKILL=3000
```

### 설정 파일

`config/security.config.example` 파일을 참조하여 실제 환경에 맞게 설정하세요.

## 보안 모니터링

### 보안 상태 조회

```typescript
// 보안 상태 확인
const securityStatus = gstreamerService.getSecurityStatus();

console.log('HMAC 설정:', securityStatus.hmacConfig);
console.log('네트워크 보안:', securityStatus.networkSecurity);
console.log('프로세스 관리:', securityStatus.processManagement);
console.log('보안 메트릭:', securityStatus.securityMetrics);
```

### 보안 이벤트 로깅

모든 보안 관련 이벤트는 자동으로 로깅되며, 다음과 같은 정보를 포함합니다:

- 타임스탬프
- 이벤트 유형
- 상세 정보
- 클라이언트 IP
- 보안 레벨

## 보안 모범 사례

### 1. HMAC 시크릿 관리

- 프로덕션에서는 반드시 기본값 변경
- 정기적인 시크릿 키 로테이션
- 환경별 다른 시크릿 키 사용

### 2. 네트워크 격리

- VLAN 태그를 통한 논리적 격리
- 방화벽 규칙의 엄격한 적용
- 정기적인 네트워크 보안 감사

### 3. 프로세스 관리

- 적절한 타임아웃 값 설정
- 좀비 프로세스 모니터링
- 정기적인 프로세스 정리

### 4. 로깅 및 모니터링

- 모든 보안 이벤트 로깅
- 실시간 보안 상태 모니터링
- 보안 인시던트 대응 계획 수립

## 보안 테스트

### HMAC 서명 테스트

```bash
# 서명 생성 테스트
curl -X POST http://localhost:3000/api/security/test-hmac \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```

### 네트워크 보안 테스트

```bash
# 허용되지 않은 IP에서 접근 시도
curl -X GET http://192.168.99.99:3000/api/security/status
# 예상 결과: 403 Forbidden
```

### 프로세스 수명 테스트

```bash
# 파이프라인 생성 후 강제 종료
curl -X POST http://localhost:3000/api/pipelines \
  -H "Content-Type: application/json" \
  -d '{"name": "test", "preset": "cpu-x264"}'

# 파이프라인 ID로 종료
curl -X DELETE http://localhost:3000/api/pipelines/{pipelineId}
```

## 문제 해결

### 일반적인 보안 문제

1. **HMAC 서명 실패**
   - 시크릿 키 확인
   - 타임스탬프 동기화 확인
   - Nonce 중복 사용 확인

2. **네트워크 접근 거부**
   - VLAN 설정 확인
   - 방화벽 규칙 확인
   - 허용된 네트워크 범위 확인

3. **프로세스 종료 실패**
   - 타임아웃 값 조정
   - 시스템 리소스 확인
   - 좀비 프로세스 정리

### 로그 분석

```bash
# 보안 이벤트 로그 확인
grep "SECURITY EVENT" /var/log/gstreamer-service.log

# HMAC 검증 실패 로그
grep "HMAC signature validation failed" /var/log/gstreamer-service.log

# 네트워크 보안 실패 로그
grep "Network security validation failed" /var/log/gstreamer-service.log
```

## 결론

이 보안 구현은 다음과 같은 보안 위협에 대응합니다:

- **인증 위조**: HMAC 서명 검증
- **네트워크 침입**: VLAN 격리 및 방화벽 규칙
- **프로세스 악용**: 향상된 프로세스 수명 관리
- **재생 공격**: Nonce 및 타임스탬프 검증

정기적인 보안 감사와 모니터링을 통해 지속적인 보안 수준을 유지하세요.
