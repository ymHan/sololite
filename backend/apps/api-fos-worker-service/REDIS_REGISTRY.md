# Redis 워커 레지스트리

## 개요

이 워커 노드는 Redis를 사용한 중앙화된 레지스트리 시스템을 통해 컨트롤러에 등록됩니다. TTL 기반 heartbeat를 통해 워커의 온라인 상태를 실시간으로 관리하며, 컨트롤러의 수평 확장 및 재시작에 대비한 안정성을 제공합니다.

## 아키텍처

```
워커 노드 → Redis 레지스트리 ← 컨트롤러들
    ↓              ↓              ↓
Heartbeat    TTL 기반 관리    실시간 조회
(15초마다)   (30초 만료)    (소스 오브 트루스)
```

## 주요 기능

### 1. 자동 워커 등록
- 서비스 시작 시 자동으로 Redis에 워커 정보 등록
- 고유 ID 생성 (hostname + timestamp)
- 워커 능력(capabilities) 정보 포함

### 2. TTL 기반 Heartbeat
- 15초마다 heartbeat 업데이트
- 30초 TTL로 오프라인 워커 자동 감지
- Redis 연결 문제 시 자동 재연결

### 3. 중복 등록 방지
- 동일 ID 워커 감지 시 기존 등록 해제 후 재등록
- 장애 복구 및 재시작 시 안전한 처리

### 4. 실시간 상태 관리
- 워커 상태 (online/offline/busy/maintenance)
- 시스템 리소스 정보 (CPU, 메모리, GPU 등)
- 파이프라인 상태 및 성능 메트릭

## Redis 키 구조

### 1. 워커 정보
```
fos:worker:{worker_id} → JSON 워커 정보 (TTL: 30초)
```

### 2. 워커 목록
```
fos:worker:list → Set of worker IDs
```

### 3. 워커 상태
```
fos:worker:status → Hash of worker status
fos:worker:metadata → Hash of worker metadata
```

### 4. 예시 데이터
```json
// fos:worker:worker_hostname_1234567890
{
  "id": "worker_hostname_1234567890",
  "name": "FOS Worker hostname",
  "endpoint": "http://192.168.1.100:3000",
  "hostname": "hostname",
  "ipAddress": "192.168.1.100",
  "port": 3000,
  "version": "1.0.0",
  "capabilities": [
    "rtmp_ingest",
    "gstreamer_pipeline",
    "overlay_processing",
    "dahua_camera_control"
  ],
  "status": "online",
  "lastHeartbeat": "2024-01-15T10:30:00.000Z",
  "registeredAt": "2024-01-15T10:00:00.000Z",
  "metadata": {
    "platform": "linux",
    "arch": "x64",
    "nodeVersion": "v18.17.0",
    "memory": {
      "rss": 123456789,
      "heapTotal": 987654321,
      "heapUsed": 456789123,
      "external": 12345678
    },
    "uptime": 3600,
    "pid": 12345,
    "maxPipelines": 4,
    "nvidiaGpuAvailable": true,
    "nvidiaGpuType": "x86"
  }
}
```

## 설정

### 1. 환경 변수
```bash
# Redis 서버
export REDIS_HOST=localhost
export REDIS_PORT=6379
export REDIS_PASSWORD=your_password
export REDIS_DB=0

# 워커 레지스트리
export REDIS_HEARTBEAT_TTL=30
export REDIS_HEARTBEAT_INTERVAL=15000
export REDIS_RETRY_DELAY=5000
export REDIS_MAX_RETRIES=3

# 워커 정보
export WORKER_ID=worker_001
export WORKER_NAME="FOS Worker Node 1"
export WORKER_ENDPOINT=http://192.168.1.100:3000
export WORKER_PORT=3000
export WORKER_VERSION=1.0.0
```

### 2. Redis 설정 파일
```typescript
// config/redis.config.ts
export const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  
  workerRegistry: {
    keyPrefix: 'fos:worker:',
    heartbeatTtl: parseInt(process.env.REDIS_HEARTBEAT_TTL || '30'),
    heartbeatInterval: parseInt(process.env.REDIS_HEARTBEAT_INTERVAL || '15000'),
    registrationRetryDelay: parseInt(process.env.REDIS_RETRY_DELAY || '5000'),
    maxRegistrationRetries: parseInt(process.env.REDIS_MAX_RETRIES || '3'),
  },
};
```

## 사용법

### 1. 워커 상태 조회
```typescript
// 시스템 상태 조회
const resources = gstreamerService.getSystemResources();
console.log('Redis Registry:', resources.redisRegistry);

// 출력 예시:
{
  redisRegistry: {
    isRegistered: true,
    heartbeatTtl: 30,
    lastHeartbeat: 'active'
  }
}
```

### 2. 워커 상태 업데이트
```typescript
// 워커 상태를 busy로 변경
await gstreamerService.updateWorkerStatus('busy', {
  currentJobs: 2,
  maxJobs: 3,
  cpuUsage: 75.5,
  memoryUsage: 85.2
});

// 워커 상태를 maintenance로 변경
await gstreamerService.updateWorkerStatus('maintenance', {
  reason: 'Scheduled maintenance',
  estimatedDuration: 3600,
  maintenanceType: 'software_update'
});
```

### 3. 이벤트 리스너
```typescript
// 워커 등록 이벤트
gstreamerService.on('workerRegistered', (workerInfo) => {
  console.log('Worker registered:', workerInfo.id);
});

// 워커 상태 변경 이벤트
gstreamerService.on('workerStatusChanged', (data) => {
  console.log(`Worker ${data.workerId} status changed to: ${data.status}`);
});
```

## 컨트롤러 연동

### 1. 컨트롤러에서 워커 조회
```typescript
// Redis에서 모든 온라인 워커 조회
const onlineWorkers = await redisService.getOnlineWorkers();

// 특정 기능을 지원하는 워커 조회
const overlayWorkers = await redisService.getWorkersByCapability('overlay_processing');

// 워커 통계 조회
const workerStats = await redisService.getWorkerStats();
```

### 2. 워커 선택 로직
```typescript
// 부하 기반 워커 선택
function pickWorkerByLoad(job: OverlayJob): WorkerNode | null {
  const availableWorkers = onlineWorkers.filter(w => 
    w.capabilities.includes('overlay_processing') && 
    w.status === 'online'
  );
  
  if (availableWorkers.length === 0) return null;
  
  // 현재 작업 수가 가장 적은 워커 선택
  return availableWorkers.reduce((min, worker) => {
    const currentJobs = worker.metadata?.currentJobs || 0;
    const minJobs = min.metadata?.currentJobs || 0;
    return currentJobs < minJobs ? worker : min;
  });
}
```

## 모니터링 및 알림

### 1. Redis 연결 상태 모니터링
```typescript
// Redis 연결 상태 확인
const redisStatus = gstreamerService.getRedisStatus();
console.log('Redis connection:', redisStatus.connected);
console.log('Worker registered:', redisStatus.workerRegistered);
console.log('Last heartbeat:', redisStatus.lastHeartbeat);
```

### 2. 워커 헬스 체크
```typescript
// 주기적인 워커 상태 체크
setInterval(async () => {
  const stats = await redisService.getWorkerStats();
  
  if (stats.online === 0) {
    console.error('No online workers detected!');
    // 알림 발송
  }
  
  if (stats.offline > stats.total * 0.5) {
    console.warn('More than 50% of workers are offline');
    // 경고 알림
  }
}, 60000); // 1분마다 체크
```

### 3. Prometheus 메트릭
```typescript
// Redis 레지스트리 메트릭
getPrometheusMetrics(): string {
  let metrics = '';
  
  metrics += `# HELP fos_worker_redis_registered Worker registered in Redis\n`;
  metrics += `# TYPE fos_worker_redis_registered gauge\n`;
  metrics += `fos_worker_redis_registered ${this.isRegisteredInRedis ? 1 : 0}\n`;
  
  metrics += `# HELP fos_worker_redis_heartbeat_ttl Worker heartbeat TTL\n`;
  metrics += `# TYPE fos_worker_redis_heartbeat_ttl gauge\n`;
  metrics += `fos_worker_redis_heartbeat_ttl ${this.heartbeatTtl}\n`;
  
  return metrics;
}
```

## 장애 복구

### 1. Redis 연결 실패 시
```typescript
// 자동 재연결 시도
private async handleRedisConnectionError(): Promise<void> {
  this.logger.warn('Redis connection error, attempting to reconnect...');
  
  try {
    // Redis 재연결
    await this.redis.connect();
    
    // 워커 재등록
    const workerInfo = this.prepareWorkerInfo();
    await this.registerWorkerInRedis(workerInfo);
    
    this.logger.log('Redis reconnection successful');
    
  } catch (error) {
    this.logger.error('Redis reconnection failed:', error.message);
    
    // 지연 후 재시도
    setTimeout(() => {
      this.handleRedisConnectionError();
    }, 5000);
  }
}
```

### 2. 워커 재시작 시
```typescript
// 서비스 시작 시 중복 등록 확인
private async registerWorkerInRedis(workerInfo: any): Promise<void> {
  // 기존 등록 확인
  const existingWorker = await this.getWorker(workerInfo.id);
  if (existingWorker) {
    this.logger.warn(`Worker ${workerInfo.id} already exists, updating registration`);
    await this.unregisterWorkerFromRedis();
  }
  
  // 새로 등록
  await this.redis.setex(workerKey, this.heartbeatTtl, workerData);
}
```

## 성능 최적화

### 1. Redis 키 설계
```typescript
// 효율적인 키 구조
const keys = {
  workerInfo: `${this.redisKeyPrefix}${workerId}`,
  workerList: `${this.redisKeyPrefix}list`,
  workerStatus: `${this.redisKeyPrefix}status`,
  workerMetadata: `${this.redisKeyPrefix}metadata`,
};
```

### 2. 배치 작업
```typescript
// 여러 워커 상태를 한 번에 업데이트
async updateMultipleWorkerStatuses(updates: Array<{id: string, status: string}>): Promise<void> {
  const pipeline = this.redis.pipeline();
  
  updates.forEach(({id, status}) => {
    pipeline.hset(`${this.redisKeyPrefix}status`, id, status);
  });
  
  await pipeline.exec();
}
```

### 3. 캐싱 전략
```typescript
// 자주 조회되는 워커 목록 캐싱
private workerListCache: WorkerNode[] = [];
private cacheExpiry: number = 5000; // 5초

async getCachedWorkerList(): Promise<WorkerNode[]> {
  const now = Date.now();
  
  if (this.workerListCache.length > 0 && 
      (now - this.lastCacheUpdate) < this.cacheExpiry) {
    return this.workerListCache;
  }
  
  this.workerListCache = await this.getAllWorkers();
  this.lastCacheUpdate = now;
  
  return this.workerListCache;
}
```

## 보안 고려사항

### 1. Redis 인증
```typescript
// 강력한 비밀번호 사용
export const redisConfig = {
  password: process.env.REDIS_PASSWORD, // 필수
  // ...
};
```

### 2. 네트워크 보안
```typescript
// Redis 서버 접근 제한
// - 방화벽 설정
// - VPN 또는 전용 네트워크 사용
// - Redis bind 주소 제한
```

### 3. 데이터 암호화
```typescript
// 민감한 워커 정보 암호화
private encryptWorkerData(data: any): string {
  // 실제 구현에서는 적절한 암호화 사용
  return JSON.stringify(data);
}
```

## 참고 자료

- [Redis 공식 문서](https://redis.io/documentation)
- [ioredis 라이브러리](https://github.com/luin/ioredis)
- [Redis 클러스터 가이드](https://redis.io/topics/cluster-tutorial)
- [Redis Sentinel 가이드](https://redis.io/topics/sentinel)
