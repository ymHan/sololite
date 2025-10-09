# 🔌 Circuit Breaker 패턴 도입 가이드

## 📋 목차
1. [Circuit Breaker란?](#circuit-breaker란)
2. [현재 프로젝트 상태 분석](#현재-프로젝트-상태-분석)
3. [구현 방법 선택](#구현-방법-선택)
4. [단계별 구현 가이드](#단계별-구현-가이드)
5. [테스트 및 모니터링](#테스트-및-모니터링)

---

## 🔌 Circuit Breaker란?

### 실생활 비유: 두꺼비집 (전기 차단기)

```
🏠 집에서 전기 과부하 발생
    ↓
⚡ 차단기가 자동으로 내려감
    ↓
🔥 집 전체가 타는 것을 방지
    ↓
🔧 문제 해결 후 차단기 다시 올림
```

### 마이크로서비스에서의 작동 방식

```
┌────────────────────────────────────────────────────────┐
│                   Circuit Breaker States               │
├────────────────────────────────────────────────────────┤
│                                                        │
│   🟢 CLOSED (정상)                                     │
│   ─────────────                                        │
│   모든 요청 통과 → Service B                           │
│   실패 카운트: 0                                        │
│                                                        │
│                    ↓ (5회 연속 실패)                    │
│                                                        │
│   🔴 OPEN (차단)                                       │
│   ────────────                                         │
│   모든 요청 즉시 거부 (Fast Fail)                       │
│   Service B로 요청 안 보냄                             │
│   대기 시간: 30초                                       │
│                                                        │
│                    ↓ (30초 경과)                        │
│                                                        │
│   🟡 HALF-OPEN (반개방)                                │
│   ──────────────                                       │
│   테스트 요청 1개만 보냄                               │
│   성공 → CLOSED로 전환                                 │
│   실패 → OPEN으로 다시 전환                            │
│                                                        │
└────────────────────────────────────────────────────────┘
```

---

## 📊 현재 프로젝트 상태 분석

### ✅ 이미 있는 것들

**1. Health Check 시스템** ✅
```typescript
// backend/apps/api-gateway/src/services/service-registry.service.ts
async checkServiceHealth(serviceName: string): Promise<boolean> {
  const service = this.services.get(serviceName);
  try {
    const response = await fetch(`${service.url}${service.healthCheck}`);
    const isHealthy = response.ok;
    this.updateServiceStatus(serviceName, isHealthy ? 'healthy' : 'unhealthy');
    return isHealthy;
  } catch (error) {
    this.updateServiceStatus(serviceName, 'unhealthy');
    return false;
  }
}
```

**2. 기본 에러 핸들링** ✅
```typescript
// backend/apps/api-gateway/src/services/gateway.service.ts
if (service.status !== 'healthy') {
  this.logger.warn(`Service ${serviceName} is not healthy, attempting request anyway`);
  // ⚠️ 문제: 그래도 요청을 보냄!
}
```

**3. Timeout 인터셉터** ✅
```typescript
// backend/libs/shared/interceptors/timeout.interceptor.ts
export class TimeoutInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      timeout(5000),
      catchError(err => {
        if (err.name === 'TimeoutError') {
          throw new RequestTimeoutException();
        }
        throw err;
      }),
    );
  }
}
```

### ❌ 없는 것들

1. **Circuit Breaker 상태 관리** ❌
   - CLOSED / OPEN / HALF-OPEN 상태 전환 없음

2. **실패 카운트 추적** ❌
   - 연속 실패 횟수를 추적하지 않음

3. **Fast Fail** ❌
   - 서비스가 죽었어도 계속 요청 시도

4. **자동 복구 테스트** ❌
   - HALF-OPEN 상태에서 자동 복구 시도 없음

5. **Circuit Breaker 메트릭** ❌
   - 상태 전환 이력, 차단된 요청 수 등 추적 없음

---

## 🎯 구현 방법 선택

### Option 1: opossum 라이브러리 사용 (추천) ⭐

**장점**:
- ✅ 검증된 라이브러리 (Netflix Hystrix의 JS 버전)
- ✅ 설정이 간단
- ✅ 메트릭 자동 수집
- ✅ 프로메테우스 연동 가능

**단점**:
- ⚠️ 외부 의존성 추가

```bash
pnpm add opossum
pnpm add -D @types/opossum
```

### Option 2: 직접 구현

**장점**:
- ✅ 완전한 제어
- ✅ 프로젝트에 맞춤 설정
- ✅ 외부 의존성 없음

**단점**:
- ⚠️ 개발 시간 필요
- ⚠️ 버그 가능성
- ⚠️ 테스트 필요

---

## 🚀 단계별 구현 가이드

### Phase 1: opossum으로 빠른 도입 (추천)

#### Step 1: 패키지 설치

```bash
cd /home/onyxsard/workspace/sololite/backend
pnpm add opossum
pnpm add -D @types/opossum
```

#### Step 2: Circuit Breaker Service 생성

**파일**: `backend/libs/common/circuit-breaker/circuit-breaker.service.ts`

```typescript
import { Injectable, Logger } from '@nestjs/common';
import CircuitBreaker from 'opossum';

export interface CircuitBreakerOptions {
  timeout?: number;           // 타임아웃 (기본: 3000ms)
  errorThresholdPercentage?: number;  // 오류 임계값 (기본: 50%)
  resetTimeout?: number;      // 재시도 대기 시간 (기본: 30000ms)
  rollingCountTimeout?: number; // 통계 수집 시간 (기본: 10000ms)
  name?: string;
}

@Injectable()
export class CircuitBreakerService {
  private readonly logger = new Logger(CircuitBreakerService.name);
  private breakers = new Map<string, CircuitBreaker>();

  /**
   * Circuit Breaker로 함수 실행
   * 
   * @param serviceName 서비스 이름
   * @param fn 실행할 함수
   * @param options Circuit Breaker 옵션
   */
  async execute<T>(
    serviceName: string,
    fn: () => Promise<T>,
    options?: CircuitBreakerOptions
  ): Promise<T> {
    const breaker = this.getOrCreateBreaker(serviceName, options);
    
    try {
      return await breaker.fire();
    } catch (error) {
      // Circuit이 OPEN 상태일 때
      if (breaker.opened) {
        this.logger.warn(
          `Circuit breaker is OPEN for ${serviceName}. Request rejected.`
        );
      }
      throw error;
    }
  }

  /**
   * Circuit Breaker 생성 또는 가져오기
   */
  private getOrCreateBreaker(
    serviceName: string,
    options?: CircuitBreakerOptions
  ): CircuitBreaker {
    if (this.breakers.has(serviceName)) {
      return this.breakers.get(serviceName)!;
    }

    const defaultOptions = {
      timeout: 3000,              // 3초 타임아웃
      errorThresholdPercentage: 50,  // 50% 실패 시 OPEN
      resetTimeout: 30000,        // 30초 후 HALF-OPEN
      rollingCountTimeout: 10000, // 10초 동안의 통계
      name: serviceName,
      ...options,
    };

    // Circuit Breaker 생성
    const breaker = new CircuitBreaker(async () => {
      // 실제 함수는 execute에서 주입
      throw new Error('Function not provided');
    }, defaultOptions);

    // 이벤트 리스너 등록
    this.setupEventListeners(breaker, serviceName);

    this.breakers.set(serviceName, breaker);
    return breaker;
  }

  /**
   * Circuit Breaker 이벤트 리스너 설정
   */
  private setupEventListeners(breaker: CircuitBreaker, serviceName: string): void {
    // Circuit이 OPEN될 때
    breaker.on('open', () => {
      this.logger.error(`🔴 Circuit OPEN for ${serviceName}`);
    });

    // Circuit이 HALF-OPEN될 때
    breaker.on('halfOpen', () => {
      this.logger.warn(`🟡 Circuit HALF-OPEN for ${serviceName} (testing recovery)`);
    });

    // Circuit이 CLOSED될 때 (정상 복구)
    breaker.on('close', () => {
      this.logger.log(`🟢 Circuit CLOSED for ${serviceName} (recovered)`);
    });

    // 요청 성공
    breaker.on('success', (result) => {
      this.logger.debug(`✅ Request succeeded for ${serviceName}`);
    });

    // 요청 실패
    breaker.on('failure', (error) => {
      this.logger.warn(`❌ Request failed for ${serviceName}: ${error.message}`);
    });

    // 요청 거부 (Circuit OPEN 상태)
    breaker.on('reject', () => {
      this.logger.warn(`⛔ Request rejected for ${serviceName} (circuit is open)`);
    });

    // 타임아웃
    breaker.on('timeout', () => {
      this.logger.warn(`⏱️  Request timeout for ${serviceName}`);
    });
  }

  /**
   * Circuit Breaker 상태 조회
   */
  getStatus(serviceName: string): {
    state: 'OPEN' | 'HALF_OPEN' | 'CLOSED';
    stats: any;
  } | null {
    const breaker = this.breakers.get(serviceName);
    if (!breaker) {
      return null;
    }

    return {
      state: breaker.opened ? 'OPEN' : breaker.halfOpen ? 'HALF_OPEN' : 'CLOSED',
      stats: breaker.stats,
    };
  }

  /**
   * 모든 Circuit Breaker 상태 조회
   */
  getAllStatus(): Record<string, any> {
    const status: Record<string, any> = {};
    
    for (const [serviceName, breaker] of this.breakers.entries()) {
      status[serviceName] = {
        state: breaker.opened ? 'OPEN' : breaker.halfOpen ? 'HALF_OPEN' : 'CLOSED',
        stats: breaker.stats,
      };
    }

    return status;
  }

  /**
   * Circuit Breaker 강제 리셋
   */
  reset(serviceName: string): void {
    const breaker = this.breakers.get(serviceName);
    if (breaker) {
      breaker.close();
      this.logger.log(`Circuit breaker reset for ${serviceName}`);
    }
  }
}
```

#### Step 3: Gateway Service에 적용

**파일**: `backend/apps/api-gateway/src/services/gateway.service.ts`

```typescript
import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ServiceRegistryService } from './service-registry.service';
import { CircuitBreakerService } from '@libs/common/circuit-breaker/circuit-breaker.service';

@Injectable()
export class GatewayService {
  private readonly logger = new Logger(GatewayService.name);

  constructor(
    private readonly serviceRegistry: ServiceRegistryService,
    private readonly circuitBreaker: CircuitBreakerService,  // ✅ 추가
  ) {}

  async proxyRequest(
    serviceName: string,
    path: string,
    method: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    const service = this.serviceRegistry.getService(serviceName);

    if (!service) {
      throw new HttpException(`Service ${serviceName} not found`, HttpStatus.NOT_FOUND);
    }

    // ✅ Circuit Breaker로 요청 감싸기
    return this.circuitBreaker.execute(
      serviceName,
      async () => {
        const url = `${service.url}${path}`;
        this.logger.log(`Proxying ${method} request to ${url}`);

        const requestOptions: RequestInit = {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
        };

        if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
          requestOptions.body = JSON.stringify(body);
        }

        const response = await fetch(url, requestOptions);

        if (!response.ok) {
          throw new HttpException(
            `Service ${serviceName} returned ${response.status}`,
            response.status as HttpStatus,
          );
        }

        return await response.json();
      },
      {
        timeout: 5000,              // 5초 타임아웃
        errorThresholdPercentage: 50,  // 50% 실패 시 Circuit OPEN
        resetTimeout: 30000,        // 30초 후 재시도
      }
    );
  }
}
```

#### Step 4: Module에 등록

**파일**: `backend/apps/api-gateway/src/gateway.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { CircuitBreakerService } from '@libs/common/circuit-breaker/circuit-breaker.service';

@Module({
  providers: [
    GatewayService,
    ServiceRegistryService,
    CircuitBreakerService,  // ✅ 추가
  ],
  exports: [GatewayService],
})
export class GatewayModule {}
```

#### Step 5: Circuit Breaker 상태 엔드포인트 추가

**파일**: `backend/apps/api-gateway/src/controllers/circuit-breaker.controller.ts`

```typescript
import { Controller, Get, Post, Param } from '@nestjs/common';
import { CircuitBreakerService } from '@libs/common/circuit-breaker/circuit-breaker.service';

@Controller('circuit-breaker')
export class CircuitBreakerController {
  constructor(private readonly circuitBreaker: CircuitBreakerService) {}

  /**
   * 모든 Circuit Breaker 상태 조회
   */
  @Get('status')
  getAllStatus() {
    return this.circuitBreaker.getAllStatus();
  }

  /**
   * 특정 서비스의 Circuit Breaker 상태 조회
   */
  @Get('status/:serviceName')
  getStatus(@Param('serviceName') serviceName: string) {
    return this.circuitBreaker.getStatus(serviceName);
  }

  /**
   * Circuit Breaker 강제 리셋
   */
  @Post('reset/:serviceName')
  reset(@Param('serviceName') serviceName: string) {
    this.circuitBreaker.reset(serviceName);
    return { message: `Circuit breaker reset for ${serviceName}` };
  }
}
```

---

### Phase 2: 고급 기능 추가

#### 1. Fallback 함수 지원

```typescript
async executeWithFallback<T>(
  serviceName: string,
  fn: () => Promise<T>,
  fallback: () => Promise<T>,
  options?: CircuitBreakerOptions
): Promise<T> {
  try {
    return await this.execute(serviceName, fn, options);
  } catch (error) {
    this.logger.warn(`Using fallback for ${serviceName}`);
    return await fallback();
  }
}
```

**사용 예**:
```typescript
// 캐시된 데이터 반환
return this.circuitBreaker.executeWithFallback(
  'auth-service',
  async () => this.authService.getUser(userId),
  async () => this.cache.get(`user:${userId}`), // Fallback
);
```

#### 2. Redis를 사용한 분산 Circuit Breaker

```typescript
import { Injectable } from '@nestjs/common';
import { RedisService } from '@libs/common/redis/redis.service';

@Injectable()
export class DistributedCircuitBreakerService {
  constructor(private readonly redis: RedisService) {}

  async recordFailure(serviceName: string): Promise<void> {
    const key = `circuit:${serviceName}:failures`;
    await this.redis.incr(key);
    await this.redis.expire(key, 60); // 1분 동안 유효
  }

  async getFailureCount(serviceName: string): Promise<number> {
    const key = `circuit:${serviceName}:failures`;
    const count = await this.redis.get(key);
    return parseInt(count || '0', 10);
  }

  async shouldBreak(serviceName: string, threshold: number = 5): Promise<boolean> {
    const failures = await this.getFailureCount(serviceName);
    return failures >= threshold;
  }
}
```

#### 3. 프로메테우스 메트릭 추가

```typescript
import { Injectable } from '@nestjs/common';
import { Counter, Gauge, Histogram } from 'prom-client';

@Injectable()
export class CircuitBreakerMetricsService {
  private readonly requestsTotal = new Counter({
    name: 'circuit_breaker_requests_total',
    help: 'Total number of requests through circuit breaker',
    labelNames: ['service', 'state'],
  });

  private readonly circuitState = new Gauge({
    name: 'circuit_breaker_state',
    help: 'Current circuit breaker state (0=closed, 1=half-open, 2=open)',
    labelNames: ['service'],
  });

  private readonly responseTime = new Histogram({
    name: 'circuit_breaker_response_time_seconds',
    help: 'Response time through circuit breaker',
    labelNames: ['service'],
  });

  recordRequest(service: string, state: string): void {
    this.requestsTotal.inc({ service, state });
  }

  updateState(service: string, state: 'CLOSED' | 'HALF_OPEN' | 'OPEN'): void {
    const value = state === 'CLOSED' ? 0 : state === 'HALF_OPEN' ? 1 : 2;
    this.circuitState.set({ service }, value);
  }

  recordResponseTime(service: string, duration: number): void {
    this.responseTime.observe({ service }, duration);
  }
}
```

---

## 🧪 테스트 및 모니터링

### 1. 단위 테스트

**파일**: `backend/libs/common/circuit-breaker/circuit-breaker.service.spec.ts`

```typescript
describe('CircuitBreakerService', () => {
  let service: CircuitBreakerService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [CircuitBreakerService],
    }).compile();

    service = module.get<CircuitBreakerService>(CircuitBreakerService);
  });

  it('should execute function successfully', async () => {
    const result = await service.execute('test-service', async () => 'success');
    expect(result).toBe('success');
  });

  it('should open circuit after multiple failures', async () => {
    const failingFn = async () => {
      throw new Error('Service error');
    };

    // 여러 번 실패
    for (let i = 0; i < 10; i++) {
      try {
        await service.execute('test-service', failingFn, {
          errorThresholdPercentage: 50,
          rollingCountTimeout: 1000,
        });
      } catch (error) {
        // Expected
      }
    }

    const status = service.getStatus('test-service');
    expect(status?.state).toBe('OPEN');
  });
});
```

### 2. 통합 테스트

```typescript
describe('Gateway with Circuit Breaker', () => {
  it('should fail fast when circuit is open', async () => {
    // 서비스를 죽임
    await killService('auth-service');

    // 여러 요청으로 Circuit을 OPEN 상태로 만듦
    for (let i = 0; i < 10; i++) {
      try {
        await gateway.proxyRequest('auth-service', '/test', 'GET');
      } catch (error) {
        // Expected
      }
    }

    // Circuit이 OPEN 상태에서는 즉시 실패해야 함
    const start = Date.now();
    try {
      await gateway.proxyRequest('auth-service', '/test', 'GET');
    } catch (error) {
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(100); // Fast fail (100ms 이내)
    }
  });
});
```

### 3. 모니터링 대시보드

#### Grafana 대시보드 예시

```json
{
  "dashboard": {
    "title": "Circuit Breaker Dashboard",
    "panels": [
      {
        "title": "Circuit Breaker State",
        "targets": [
          {
            "expr": "circuit_breaker_state"
          }
        ]
      },
      {
        "title": "Requests by State",
        "targets": [
          {
            "expr": "rate(circuit_breaker_requests_total[5m])"
          }
        ]
      },
      {
        "title": "Response Time",
        "targets": [
          {
            "expr": "circuit_breaker_response_time_seconds"
          }
        ]
      }
    ]
  }
}
```

---

## 📊 도입 효과

### Before (Circuit Breaker 없음)

```
Service A가 죽었을 때:

Request 1 → Wait 5s → Timeout ❌
Request 2 → Wait 5s → Timeout ❌
Request 3 → Wait 5s → Timeout ❌
Request 4 → Wait 5s → Timeout ❌
...
Total: 모든 요청이 5초씩 대기 💀
```

### After (Circuit Breaker 적용)

```
Service A가 죽었을 때:

Request 1 → Wait 5s → Timeout ❌ (실패 카운트 +1)
Request 2 → Wait 5s → Timeout ❌ (실패 카운트 +2)
Request 3 → Wait 5s → Timeout ❌ (실패 카운트 +3)
Request 4 → Wait 5s → Timeout ❌ (실패 카운트 +4)
Request 5 → Wait 5s → Timeout ❌ (실패 카운트 +5)

🔴 Circuit OPEN!

Request 6 → Immediate Fail ⚡ (0ms)
Request 7 → Immediate Fail ⚡ (0ms)
Request 8 → Immediate Fail ⚡ (0ms)
...

30초 후:

🟡 Circuit HALF-OPEN (테스트)
Request N → Success ✅

🟢 Circuit CLOSED (복구됨)
```

**개선 효과**:
- ✅ **응답 시간 개선**: 5초 → 0ms (1000배 빠름)
- ✅ **리소스 절약**: 무의미한 요청 제거
- ✅ **시스템 안정성**: Cascade failure 방지
- ✅ **사용자 경험**: 빠른 에러 응답

---

## 🎯 구현 우선순위

### High Priority (즉시)
1. ✅ opossum 패키지 설치
2. ✅ CircuitBreakerService 구현
3. ✅ Gateway Service에 적용
4. ✅ 상태 조회 엔드포인트 추가

### Medium Priority (1-2주)
1. 🟡 Fallback 함수 지원
2. 🟡 프로메테우스 메트릭 추가
3. 🟡 Grafana 대시보드 구성
4. 🟡 통합 테스트 작성

### Low Priority (1개월)
1. 🟢 Redis 기반 분산 Circuit Breaker
2. 🟢 자동 Circuit Breaker 튜닝
3. 🟢 ML 기반 장애 예측

---

## 📚 참고 자료

- [opossum 공식 문서](https://github.com/nodeshift/opossum)
- [Netflix Hystrix](https://github.com/Netflix/Hystrix/wiki)
- [Martin Fowler - Circuit Breaker](https://martinfowler.com/bliki/CircuitBreaker.html)
- [Microsoft - Circuit Breaker Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)

---

**작성일**: 2025년 10월 9일  
**최종 업데이트**: 2025년 10월 9일  
**구현 예상 시간**: 2-3일

