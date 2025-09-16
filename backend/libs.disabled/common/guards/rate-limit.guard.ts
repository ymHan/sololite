import { Injectable, ExecutionContext, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RateLimitService } from '../auth/rate-limit.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { RATE_LIMIT_KEY } from '../decorators/rate-limit.decorator';
import { getCorrelationId } from '../logger/request-context';

export interface RateLimitOptions {
  ttl: number; // Time to live in seconds
  limit: number; // Maximum number of requests
  keyGenerator?: (request: any) => string; // Custom key generator
  skipSuccessfulRequests?: boolean; // Skip counting successful requests
  skipFailedRequests?: boolean; // Skip counting failed requests
}

@Injectable()
export class RateLimitGuard {
  private readonly logger = new Logger(RateLimitGuard.name);

  constructor(
    private reflector: Reflector,
    private rateLimitService: RateLimitService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // @Public() 데코레이터가 있는 경우 Rate Limiting을 건너뜀
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // Rate Limiting 옵션 가져오기
    const rateLimitOptions = this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!rateLimitOptions) {
      return true; // Rate Limiting이 설정되지 않은 경우 통과
    }

    const request = context.switchToHttp().getRequest();
    const correlationId = getCorrelationId();

    try {
      // Rate Limiting 키 생성
      const key = this.generateKey(request, rateLimitOptions);
      
      // Rate Limiting 검사
      const result = await this.rateLimitService.checkRateLimit(
        key,
        rateLimitOptions.limit,
        rateLimitOptions.ttl,
      );

      if (!result.allowed) {
        this.logger.warn(`Rate limit exceeded for key: ${key}`, {
          correlationId,
          key,
          limit: rateLimitOptions.limit,
          ttl: rateLimitOptions.ttl,
          remaining: result.remaining,
          resetTime: result.resetTime,
        });

        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: '요청 한도를 초과했습니다',
            error: 'Too Many Requests',
            correlationId,
            retryAfter: result.resetTime,
            limit: rateLimitOptions.limit,
            remaining: result.remaining,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      // Rate Limiting 헤더 추가
      const response = context.switchToHttp().getResponse();
      response.setHeader('X-RateLimit-Limit', rateLimitOptions.limit);
      response.setHeader('X-RateLimit-Remaining', result.remaining);
      response.setHeader('X-RateLimit-Reset', result.resetTime);

      this.logger.debug(`Rate limit check passed for key: ${key}`, {
        correlationId,
        key,
        remaining: result.remaining,
      });

      return true;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      this.logger.error(`Rate limit check failed: ${error.message}`, error.stack, {
        correlationId,
        key: this.generateKey(request, rateLimitOptions),
      });
      
      // Rate Limiting 검사 실패 시에도 요청을 허용 (서비스 가용성 우선)
      return true;
    }
  }

  private generateKey(request: any, options: RateLimitOptions): string {
    if (options.keyGenerator) {
      return options.keyGenerator(request);
    }

    // 기본 키 생성: IP + User-Agent + API Key (있는 경우)
    const ip = this.getClientIp(request);
    const userAgent = request.headers['user-agent'] || 'unknown';
    const apiKey = request.headers['x-api-key'] || request.headers['authorization'] || '';
    
    return `rate_limit:${ip}:${userAgent}:${apiKey}`.replace(/[^a-zA-Z0-9:]/g, '');
  }

  private getClientIp(request: any): string {
    return (
      request.headers['x-forwarded-for']?.split(',')[0] ||
      request.headers['x-real-ip'] ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      request.ip ||
      'unknown'
    );
  }
}
