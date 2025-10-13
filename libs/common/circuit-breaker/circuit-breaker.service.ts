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
  private breakers = new Map<string, CircuitBreaker<any[], any>>();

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
    let breaker = this.breakers.get(serviceName);
    
    if (!breaker) {
      breaker = this.createBreaker(serviceName, options);
    }
    
    try {
      return await breaker.fire(fn);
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
   * Fallback 함수를 지원하는 실행 메서드
   * 
   * @param serviceName 서비스 이름
   * @param fn 실행할 함수
   * @param fallback Fallback 함수
   * @param options Circuit Breaker 옵션
   */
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

  /**
   * Circuit Breaker 생성
   */
  private createBreaker(
    serviceName: string,
    options?: CircuitBreakerOptions
  ): CircuitBreaker<any[], any> {
    const defaultOptions = {
      timeout: 3000,              // 3초 타임아웃
      errorThresholdPercentage: 50,  // 50% 실패 시 OPEN
      resetTimeout: 30000,        // 30초 후 HALF-OPEN
      rollingCountTimeout: 10000, // 10초 동안의 통계
      name: serviceName,
      ...options,
    };

    // Circuit Breaker 생성
    const breaker = new CircuitBreaker(
      async (asyncFn: () => Promise<any>) => {
        return await asyncFn();
      },
      defaultOptions
    );

    // 이벤트 리스너 등록
    this.setupEventListeners(breaker, serviceName);

    this.breakers.set(serviceName, breaker);
    return breaker;
  }

  /**
   * Circuit Breaker 이벤트 리스너 설정
   */
  private setupEventListeners(breaker: CircuitBreaker<any[], any>, serviceName: string): void {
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
    breaker.on('success', () => {
      this.logger.debug(`✅ Request succeeded for ${serviceName}`);
    });

    // 요청 실패
    breaker.on('failure', (error: Error) => {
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

  /**
   * 모든 Circuit Breaker 리셋
   */
  resetAll(): void {
    for (const [serviceName, breaker] of this.breakers.entries()) {
      breaker.close();
      this.logger.log(`Circuit breaker reset for ${serviceName}`);
    }
  }
}

