import { Controller, Get, Post, Param, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CircuitBreakerService } from '@libs/common/circuit-breaker/circuit-breaker.service';

@ApiTags('Circuit Breaker - 서킷 브레이커')
@Controller('circuit-breaker')
export class CircuitBreakerController {
  constructor(private readonly circuitBreaker: CircuitBreakerService) {}

  /**
   * 모든 Circuit Breaker 상태 조회
   *
   * @returns 모든 서비스의 Circuit Breaker 상태
   *
   * @example
   * GET /circuit-breaker/status
   * Response:
   * {
   *   "auth": {
   *     "state": "CLOSED",
   *     "stats": { "failures": 0, "successes": 100 }
   *   },
   *   "bullmq": {
   *     "state": "OPEN",
   *     "stats": { "failures": 10, "successes": 0 }
   *   }
   * }
   */
  @Get('status')
  getAllStatus() {
    return {
      timestamp: new Date().toISOString(),
      services: this.circuitBreaker.getAllStatus(),
    };
  }

  /**
   * 특정 서비스의 Circuit Breaker 상태 조회
   *
   * @param serviceName 조회할 서비스 이름
   * @returns 해당 서비스의 Circuit Breaker 상태
   *
   * @example
   * GET /circuit-breaker/status/auth
   * Response:
   * {
   *   "service": "auth",
   *   "state": "CLOSED",
   *   "stats": { "failures": 0, "successes": 100 }
   * }
   */
  @Get('status/:serviceName')
  getStatus(@Param('serviceName') serviceName: string) {
    const status = this.circuitBreaker.getStatus(serviceName);

    if (!status) {
      throw new HttpException(
        `Circuit breaker not found for service: ${serviceName}`,
        HttpStatus.NOT_FOUND,
      );
    }

    return {
      service: serviceName,
      timestamp: new Date().toISOString(),
      ...status,
    };
  }

  /**
   * Circuit Breaker 강제 리셋 (특정 서비스)
   *
   * @param serviceName 리셋할 서비스 이름
   * @returns 리셋 결과
   *
   * @example
   * POST /circuit-breaker/reset/auth
   * Response:
   * {
   *   "message": "Circuit breaker reset for auth",
   *   "service": "auth"
   * }
   */
  @Post('reset/:serviceName')
  reset(@Param('serviceName') serviceName: string) {
    this.circuitBreaker.reset(serviceName);

    return {
      message: `Circuit breaker reset for ${serviceName}`,
      service: serviceName,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 모든 Circuit Breaker 강제 리셋
   *
   * @returns 리셋 결과
   *
   * @example
   * POST /circuit-breaker/reset
   * Response:
   * {
   *   "message": "All circuit breakers reset",
   *   "timestamp": "2025-10-09T10:00:00.000Z"
   * }
   */
  @Post('reset')
  resetAll() {
    this.circuitBreaker.resetAll();

    return {
      message: 'All circuit breakers reset',
      timestamp: new Date().toISOString(),
    };
  }
}
