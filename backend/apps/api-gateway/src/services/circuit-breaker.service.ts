import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface CircuitBreakerConfig {
  threshold: number;
  timeout: number;
  resetTimeout: number;
  monitoringPeriod: number;
}

export interface CircuitBreakerState {
  service: string;
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  failureCount: number;
  lastFailureTime: Date | null;
  nextAttemptTime: Date | null;
  successCount: number;
  totalRequests: number;
  failureRate: number;
}

@Injectable()
export class CircuitBreakerService {
  private readonly logger = new Logger(CircuitBreakerService.name);
  private readonly circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private readonly defaultConfig: CircuitBreakerConfig;

  constructor(private readonly configService: ConfigService) {
    this.defaultConfig = {
      threshold: this.configService.get('CIRCUIT_BREAKER_THRESHOLD', 5),
      timeout: this.configService.get('CIRCUIT_BREAKER_TIMEOUT', 60000),
      resetTimeout: this.configService.get('CIRCUIT_BREAKER_RESET_TIMEOUT', 30000),
      monitoringPeriod: this.configService.get('CIRCUIT_BREAKER_MONITORING_PERIOD', 60000),
    };

    this.startMonitoring();
  }

  private startMonitoring() {
    setInterval(() => {
      this.monitorCircuitBreakers();
    }, this.defaultConfig.monitoringPeriod);
  }

  private monitorCircuitBreakers() {
    for (const [serviceName, state] of this.circuitBreakers.entries()) {
      this.updateCircuitBreakerState(serviceName, state);
    }
  }

  private updateCircuitBreakerState(serviceName: string, state: CircuitBreakerState) {
    const now = new Date();
    
    // Reset counters periodically
    if (state.totalRequests > 0) {
      state.failureRate = (state.failureCount / state.totalRequests) * 100;
    }

    // Check if we should transition from OPEN to HALF_OPEN
    if (state.state === 'OPEN' && state.nextAttemptTime && now >= state.nextAttemptTime) {
      state.state = 'HALF_OPEN';
      state.successCount = 0;
      this.logger.log(`Circuit breaker for ${serviceName} transitioned to HALF_OPEN`);
    }

    // Reset failure count periodically for CLOSED state
    if (state.state === 'CLOSED' && state.totalRequests >= 100) {
      state.failureCount = Math.floor(state.failureCount * 0.8); // Gradually reduce
      state.totalRequests = Math.floor(state.totalRequests * 0.8);
    }
  }

  async execute<T>(
    serviceName: string,
    operation: () => Promise<T>,
    config?: Partial<CircuitBreakerConfig>
  ): Promise<T> {
    const circuitConfig = { ...this.defaultConfig, ...config };
    const state = this.getOrCreateCircuitBreakerState(serviceName);

    // Check if circuit is OPEN
    if (state.state === 'OPEN') {
      const now = new Date();
      if (!state.nextAttemptTime || now < state.nextAttemptTime) {
        throw new Error(`Circuit breaker is OPEN for service ${serviceName}. Next attempt at ${state.nextAttemptTime}`);
      }
    }

    const startTime = Date.now();
    state.totalRequests++;

    try {
      const result = await operation();
      
      // Record success
      this.recordSuccess(serviceName, state, Date.now() - startTime);
      return result;
    } catch (error) {
      // Record failure
      this.recordFailure(serviceName, state, Date.now() - startTime);
      throw error;
    }
  }

  private getOrCreateCircuitBreakerState(serviceName: string): CircuitBreakerState {
    if (!this.circuitBreakers.has(serviceName)) {
      this.circuitBreakers.set(serviceName, {
        service: serviceName,
        state: 'CLOSED',
        failureCount: 0,
        lastFailureTime: null,
        nextAttemptTime: null,
        successCount: 0,
        totalRequests: 0,
        failureRate: 0,
      });
    }

    return this.circuitBreakers.get(serviceName)!;
  }

  private recordSuccess(serviceName: string, state: CircuitBreakerState, responseTime: number) {
    state.successCount++;

    if (state.state === 'HALF_OPEN') {
      // If we get enough successes in HALF_OPEN state, close the circuit
      if (state.successCount >= this.defaultConfig.threshold) {
        state.state = 'CLOSED';
        state.failureCount = 0;
        state.nextAttemptTime = null;
        this.logger.log(`Circuit breaker for ${serviceName} transitioned to CLOSED`);
      }
    } else if (state.state === 'CLOSED') {
      // Reset failure count on success
      state.failureCount = Math.max(0, state.failureCount - 1);
    }

    this.logger.debug(`Success recorded for ${serviceName}. Response time: ${responseTime}ms`);
  }

  private recordFailure(serviceName: string, state: CircuitBreakerState, responseTime: number) {
    state.failureCount++;
    state.lastFailureTime = new Date();

    if (state.state === 'HALF_OPEN') {
      // Any failure in HALF_OPEN state opens the circuit
      state.state = 'OPEN';
      state.nextAttemptTime = new Date(Date.now() + this.defaultConfig.resetTimeout);
      this.logger.warn(`Circuit breaker for ${serviceName} transitioned to OPEN (failure in HALF_OPEN state)`);
    } else if (state.state === 'CLOSED') {
      // Check if we should open the circuit
      const failureRate = (state.failureCount / state.totalRequests) * 100;
      
      if (state.failureCount >= this.defaultConfig.threshold || failureRate >= 50) {
        state.state = 'OPEN';
        state.nextAttemptTime = new Date(Date.now() + this.defaultConfig.resetTimeout);
        this.logger.warn(`Circuit breaker for ${serviceName} transitioned to OPEN (failure count: ${state.failureCount}, failure rate: ${failureRate.toFixed(2)}%)`);
      }
    }

    this.logger.debug(`Failure recorded for ${serviceName}. Response time: ${responseTime}ms`);
  }

  getCircuitBreakerState(serviceName: string): CircuitBreakerState | null {
    return this.circuitBreakers.get(serviceName) || null;
  }

  getAllCircuitBreakerStates(): CircuitBreakerState[] {
    return Array.from(this.circuitBreakers.values());
  }

  resetCircuitBreaker(serviceName: string) {
    const state = this.circuitBreakers.get(serviceName);
    if (state) {
      state.state = 'CLOSED';
      state.failureCount = 0;
      state.successCount = 0;
      state.totalRequests = 0;
      state.lastFailureTime = null;
      state.nextAttemptTime = null;
      state.failureRate = 0;
      
      this.logger.log(`Circuit breaker for ${serviceName} has been reset`);
    }
  }

  isCircuitOpen(serviceName: string): boolean {
    const state = this.circuitBreakers.get(serviceName);
    return state?.state === 'OPEN' || false;
  }

  isCircuitHalfOpen(serviceName: string): boolean {
    const state = this.circuitBreakers.get(serviceName);
    return state?.state === 'HALF_OPEN' || false;
  }

  getCircuitBreakerMetrics() {
    const metrics = {
      totalServices: this.circuitBreakers.size,
      openCircuits: 0,
      halfOpenCircuits: 0,
      closedCircuits: 0,
      averageFailureRate: 0,
      services: this.getAllCircuitBreakerStates(),
    };

    let totalFailureRate = 0;
    let serviceCount = 0;

    for (const state of this.circuitBreakers.values()) {
      switch (state.state) {
        case 'OPEN':
          metrics.openCircuits++;
          break;
        case 'HALF_OPEN':
          metrics.halfOpenCircuits++;
          break;
        case 'CLOSED':
          metrics.closedCircuits++;
          break;
      }

      if (state.totalRequests > 0) {
        totalFailureRate += state.failureRate;
        serviceCount++;
      }
    }

    metrics.averageFailureRate = serviceCount > 0 ? totalFailureRate / serviceCount : 0;

    return metrics;
  }

  updateCircuitBreakerConfig(serviceName: string, config: Partial<CircuitBreakerConfig>) {
    // This would typically be used to update config for a specific service
    // For now, we'll just log the update
    this.logger.log(`Circuit breaker config updated for ${serviceName}:`, config);
  }

  async healthCheck(): Promise<{
    healthy: boolean;
    openCircuits: number;
    totalServices: number;
    details: CircuitBreakerState[];
  }> {
    const states = this.getAllCircuitBreakerStates();
    const openCircuits = states.filter(state => state.state === 'OPEN').length;
    
    return {
      healthy: openCircuits === 0,
      openCircuits,
      totalServices: states.length,
      details: states,
    };
  }
}
