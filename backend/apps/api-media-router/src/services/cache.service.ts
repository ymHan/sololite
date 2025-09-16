import { Injectable, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import { Cache } from 'cache-manager';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(@Inject(CACHE_MANAGER) private _cacheManager: Cache) {}

  /**
   * 캐시에서 값 조회
   */
  async get<T>(key: string): Promise<T | undefined> {
    try {
      const value = await this._cacheManager.get<T>(key);
      if (value) {
        this.logger.debug(`Cache hit for key: ${key}`);
      }
      return value;
    } catch (error) {
      this.logger.error(`Failed to get cache for key ${key}:`, error);
      return undefined;
    }
  }

  /**
   * 캐시에 값 저장
   */
  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    try {
      await this._cacheManager.set(key, value, ttl);
      this.logger.debug(`Cache set for key: ${key}, TTL: ${ttl}s`);
    } catch (error) {
      this.logger.error(`Failed to set cache for key ${key}:`, error);
    }
  }

  /**
   * 캐시에서 값 삭제
   */
  async del(key: string): Promise<void> {
    try {
      await this._cacheManager.del(key);
      this.logger.debug(`Cache deleted for key: ${key}`);
    } catch (error) {
      this.logger.error(`Failed to delete cache for key ${key}:`, error);
    }
  }

  /**
   * 캐시 무효화 (패턴 매칭)
   */
  async invalidatePattern(pattern: string): Promise<void> {
    try {
      // Redis의 경우 KEYS 명령어 사용 (주의: 프로덕션에서는 SCAN 사용 권장)
      this.logger.debug(`Cache invalidation requested for pattern: ${pattern}`);
      // 실제 구현은 Redis 클라이언트에 따라 다름
    } catch (error) {
      this.logger.error(`Failed to invalidate cache pattern ${pattern}:`, error);
    }
  }

  /**
   * 캐시 통계 조회
   */
  async getStats(): Promise<{
    hits: number;
    misses: number;
    keys: number;
  }> {
    try {
      // 실제 구현에서는 Redis INFO 명령어 사용
      return {
        hits: 0,
        misses: 0,
        keys: 0,
      };
    } catch (error) {
      this.logger.error('Failed to get cache stats:', error);
      return { hits: 0, misses: 0, keys: 0 };
    }
  }
}
