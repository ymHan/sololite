import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name);

  constructor(@InjectQueue('rate-limit') private _rateLimitQueue: Queue) {}

  /**
   * 레이트 리밋 확인
   */
  async checkRateLimit(partnerId: string, action: string): Promise<void> {
    try {
      const key = `rate_limit:${partnerId}:${action}`;
      const now = Date.now();
      const windowMs = 60000; // 1분 윈도우
      const maxRequests = this.getMaxRequests(action);

      // 현재 윈도우의 요청 수 확인
      const requests = await this.getCurrentRequests(key, now, windowMs);

      if (requests >= maxRequests) {
        this.logger.warn(
          `Rate limit exceeded for partner ${partnerId}, action ${action}: ${requests}/${maxRequests}`,
        );
        throw new HttpException(
          `Rate limit exceeded. Maximum ${maxRequests} requests per minute allowed.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      // 요청 기록
      await this.recordRequest(key, now, windowMs);

      this.logger.debug(
        `Rate limit check passed for partner ${partnerId}, action ${action}: ${requests + 1}/${maxRequests}`,
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Failed to check rate limit for partner ${partnerId}:`, error);
      // 레이트 리밋 확인 실패 시 허용 (fail-open)
    }
  }

  /**
   * 액션별 최대 요청 수 반환
   */
  private getMaxRequests(action: string): number {
    const limits = {
      stream_url: 100, // 스트림 URL 요청: 분당 100회
      ingest_url: 50, // 인제스트 URL 요청: 분당 50회
      playback_url: 200, // 재생 URL 요청: 분당 200회
      default: 100, // 기본: 분당 100회
    };

    return limits[action] || limits.default;
  }

  /**
   * 현재 윈도우의 요청 수 조회
   */
  private async getCurrentRequests(key: string, now: number, windowMs: number): Promise<number> {
    try {
      // Redis를 사용한 슬라이딩 윈도우 카운터 구현
      // 실제 구현에서는 Redis의 ZCOUNT 명령어 사용
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const windowStart = now - windowMs;

      // 임시 구현: 실제로는 Redis에서 조회
      return 0;
    } catch (error) {
      this.logger.error(`Failed to get current requests for key ${key}:`, error);
      return 0;
    }
  }

  /**
   * 요청 기록
   */
  private async recordRequest(key: string, timestamp: number, _windowMs: number): Promise<void> {
    try {
      // Redis를 사용한 슬라이딩 윈도우 카운터 구현
      // 실제 구현에서는 Redis의 ZADD 명령어 사용
      this.logger.debug(`Recording request for key ${key} at ${timestamp}`);
    } catch (error) {
      this.logger.error(`Failed to record request for key ${key}:`, error);
    }
  }

  /**
   * 파트너별 레이트 리밋 상태 조회
   */
  async getRateLimitStatus(
    partnerId: string,
    action: string,
  ): Promise<{
    current: number;
    limit: number;
    resetAt: Date;
  }> {
    try {
      const key = `rate_limit:${partnerId}:${action}`;
      const now = Date.now();
      const windowMs = 60000;
      const maxRequests = this.getMaxRequests(action);

      const current = await this.getCurrentRequests(key, now, windowMs);
      const resetAt = new Date(now + windowMs);

      return {
        current,
        limit: maxRequests,
        resetAt,
      };
    } catch (error) {
      this.logger.error(`Failed to get rate limit status for partner ${partnerId}:`, error);
      return {
        current: 0,
        limit: 100,
        resetAt: new Date(Date.now() + 60000),
      };
    }
  }

  /**
   * 레이트 리밋 리셋 (관리자용)
   */
  async resetRateLimit(partnerId: string, action?: string): Promise<void> {
    try {
      if (action) {
        const key = `rate_limit:${partnerId}:${action}`;
        await this.clearRateLimit(key);
        this.logger.log(`Rate limit reset for partner ${partnerId}, action ${action}`);
      } else {
        // 모든 액션의 레이트 리밋 리셋
        const actions = ['stream_url', 'ingest_url', 'playback_url'];
        for (const act of actions) {
          const key = `rate_limit:${partnerId}:${act}`;
          await this.clearRateLimit(key);
        }
        this.logger.log(`All rate limits reset for partner ${partnerId}`);
      }
    } catch (error) {
      this.logger.error(`Failed to reset rate limit for partner ${partnerId}:`, error);
      throw error;
    }
  }

  /**
   * 레이트 리밋 데이터 삭제
   */
  private async clearRateLimit(key: string): Promise<void> {
    try {
      // Redis에서 해당 키의 데이터 삭제
      this.logger.debug(`Clearing rate limit data for key: ${key}`);
    } catch (error) {
      this.logger.error(`Failed to clear rate limit for key ${key}:`, error);
    }
  }
}
