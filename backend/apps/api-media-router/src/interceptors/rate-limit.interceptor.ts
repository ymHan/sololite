import { Injectable, NestInterceptor, ExecutionContext, CallHandler, HttpException, HttpStatus } from '@nestjs/common';
import { Observable } from 'rxjs';
import { RateLimitService } from '../services/rate-limit.service';
import { Logger } from '@nestjs/common';

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RateLimitInterceptor.name);

  constructor(private readonly rateLimitService: RateLimitService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const partnerId = request.partnerId;

    if (!partnerId) {
      this.logger.warn('No partner ID found for rate limiting');
      return next.handle();
    }

    try {
      // 요청 경로에서 액션 타입 추출
      const action = this.extractActionFromPath(request.url);
      
      // 레이트 리밋 확인
      await this.rateLimitService.checkRateLimit(partnerId, action);
      
      this.logger.debug(`Rate limit check passed for partner ${partnerId}, action ${action}`);
      return next.handle();
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === HttpStatus.TOO_MANY_REQUESTS) {
        throw error;
      }
      
      this.logger.error(`Rate limit check failed for partner ${partnerId}:`, error);
      // 레이트 리밋 확인 실패 시 요청 허용 (fail-open)
      return next.handle();
    }
  }

  /**
   * 요청 경로에서 액션 타입 추출
   */
  private extractActionFromPath(path: string): string {
    try {
      if (path.includes('stream-url')) return 'stream_url';
      if (path.includes('ingest-url')) return 'ingest_url';
      if (path.includes('playback-url')) return 'playback_url';
      if (path.includes('rtmp-ingest')) return 'ingest_url';
      if (path.includes('hls-playback')) return 'playback_url';
      
      return 'default';
    } catch (error) {
      this.logger.error('Failed to extract action from path:', error);
      return 'default';
    }
  }
}
