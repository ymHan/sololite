import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  totalHits: number;
}

@Injectable()
export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name);
  private readonly memoryStore = new Map<string, { count: number; resetTime: number }>();

  constructor(private configService: ConfigService) {}

  /**
   * Rate Limiting을 검사합니다.
   */
  async checkRateLimit(
    key: string,
    limit: number,
    ttl: number,
  ): Promise<RateLimitResult> {
    try {
      const now = Math.floor(Date.now() / 1000);
      const resetTime = now + ttl;
      
      // 메모리 스토어에서 현재 상태 조회
      const current = this.memoryStore.get(key);
      
      if (!current || current.resetTime <= now) {
        // 새로운 윈도우 시작
        this.memoryStore.set(key, {
          count: 1,
          resetTime,
        });
        
        this.logger.debug(`New rate limit window for key: ${key}`, {
          key,
          limit,
          ttl,
          remaining: limit - 1,
        });
        
        return {
          allowed: true,
          remaining: limit - 1,
          resetTime,
          totalHits: 1,
        };
      }
      
      // 기존 윈도우에서 카운트 증가
      if (current.count >= limit) {
        // 제한 초과
        this.logger.warn(`Rate limit exceeded for key: ${key}`, {
          key,
          limit,
          currentCount: current.count,
          remaining: 0,
        });
        
        return {
          allowed: false,
          remaining: 0,
          resetTime: current.resetTime,
          totalHits: current.count,
        };
      }
      
      // 카운트 증가
      current.count++;
      this.memoryStore.set(key, current);
      
      this.logger.debug(`Rate limit check passed for key: ${key}`, {
        key,
        limit,
        currentCount: current.count,
        remaining: limit - current.count,
      });
      
      return {
        allowed: true,
        remaining: limit - current.count,
        resetTime: current.resetTime,
        totalHits: current.count,
      };
    } catch (error) {
      this.logger.error(`Rate limit check failed for key: ${key}`, error.stack, {
        key,
        limit,
        ttl,
      });
      
      // 에러 발생 시 요청을 허용 (서비스 가용성 우선)
      return {
        allowed: true,
        remaining: limit - 1,
        resetTime: Math.floor(Date.now() / 1000) + ttl,
        totalHits: 1,
      };
    }
  }

  /**
   * 특정 키의 Rate Limiting 상태를 조회합니다.
   */
  async getRateLimitStatus(key: string): Promise<RateLimitResult | null> {
    const current = this.memoryStore.get(key);
    
    if (!current) {
      return null;
    }
    
    const now = Math.floor(Date.now() / 1000);
    
    if (current.resetTime <= now) {
      // 윈도우가 만료된 경우
      this.memoryStore.delete(key);
      return null;
    }
    
    return {
      allowed: true,
      remaining: 0, // 실제 남은 수는 limit 정보가 필요하므로 0으로 설정
      resetTime: current.resetTime,
      totalHits: current.count,
    };
  }

  /**
   * 특정 키의 Rate Limiting을 리셋합니다.
   */
  async resetRateLimit(key: string): Promise<boolean> {
    try {
      this.memoryStore.delete(key);
      this.logger.log(`Rate limit reset for key: ${key}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to reset rate limit for key: ${key}`, error.stack);
      return false;
    }
  }

  /**
   * 만료된 Rate Limiting 항목들을 정리합니다.
   */
  async cleanupExpiredEntries(): Promise<number> {
    const now = Math.floor(Date.now() / 1000);
    let cleanedCount = 0;
    
    for (const [key, value] of this.memoryStore.entries()) {
      if (value.resetTime <= now) {
        this.memoryStore.delete(key);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      this.logger.debug(`Cleaned up ${cleanedCount} expired rate limit entries`);
    }
    
    return cleanedCount;
  }

  /**
   * 모든 Rate Limiting 상태를 조회합니다.
   */
  async getAllRateLimitStatus(): Promise<Map<string, RateLimitResult>> {
    const result = new Map<string, RateLimitResult>();
    const now = Math.floor(Date.now() / 1000);
    
    for (const [key, value] of this.memoryStore.entries()) {
      if (value.resetTime > now) {
        result.set(key, {
          allowed: true,
          remaining: 0,
          resetTime: value.resetTime,
          totalHits: value.count,
        });
      }
    }
    
    return result;
  }

  /**
   * Rate Limiting 통계를 조회합니다.
   */
  async getRateLimitStats(): Promise<{
    totalKeys: number;
    activeKeys: number;
    expiredKeys: number;
  }> {
    const now = Math.floor(Date.now() / 1000);
    let activeKeys = 0;
    let expiredKeys = 0;
    
    for (const [, value] of this.memoryStore.entries()) {
      if (value.resetTime > now) {
        activeKeys++;
      } else {
        expiredKeys++;
      }
    }
    
    return {
      totalKeys: this.memoryStore.size,
      activeKeys,
      expiredKeys,
    };
  }
}
