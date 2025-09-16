import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from './cache.service';

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalRequests: number;
  averageResponseTime: number;
}

@Injectable()
export class CacheOptimizationService {
  private readonly logger = new Logger(CacheOptimizationService.name);
  private stats: Map<string, CacheStats> = new Map();
  private readonly maxCacheSize = 10000; // 최대 캐시 항목 수
  private readonly defaultTTL = 300; // 기본 TTL (5분)

  constructor(private readonly cacheService: CacheService) {}

  /**
   * 캐시 키 생성 최적화
   */
  generateOptimizedCacheKey(prefix: string, params: Record<string, any>): string {
    // 파라미터를 정렬하여 일관된 키 생성
    const sortedParams = Object.keys(params)
      .sort()
      .reduce(
        (result, key) => {
          result[key] = params[key];
          return result;
        },
        {} as Record<string, any>,
      );

    const paramString = JSON.stringify(sortedParams);
    const hash = this.simpleHash(paramString);

    return `${prefix}:${hash}`;
  }

  /**
   * 캐시 통계 업데이트
   */
  updateCacheStats(key: string, hit: boolean, responseTime: number) {
    const stats = this.stats.get(key) || {
      hits: 0,
      misses: 0,
      hitRate: 0,
      totalRequests: 0,
      averageResponseTime: 0,
    };

    stats.totalRequests++;
    if (hit) {
      stats.hits++;
    } else {
      stats.misses++;
    }
    stats.hitRate = stats.hits / stats.totalRequests;
    stats.averageResponseTime =
      (stats.averageResponseTime * (stats.totalRequests - 1) + responseTime) / stats.totalRequests;

    this.stats.set(key, stats);
  }

  /**
   * 동적 TTL 계산
   */
  calculateDynamicTTL(key: string, baseTTL: number = this.defaultTTL): number {
    const stats = this.stats.get(key);
    if (!stats) {
      return baseTTL;
    }

    // 히트율이 높으면 TTL 증가, 낮으면 감소
    let multiplier = 1;
    if (stats.hitRate > 0.8) {
      multiplier = 1.5; // 50% 증가
    } else if (stats.hitRate < 0.3) {
      multiplier = 0.5; // 50% 감소
    }

    return Math.max(60, Math.min(3600, baseTTL * multiplier)); // 1분 ~ 1시간
  }

  /**
   * 캐시 압축
   */
  compressCacheData(data: any): string {
    try {
      return JSON.stringify(data);
    } catch (error) {
      this.logger.warn('Failed to compress cache data:', error);
      return JSON.stringify({ error: 'Compression failed' });
    }
  }

  /**
   * 캐시 압축 해제
   */
  decompressCacheData<T>(compressedData: string): T | null {
    try {
      return JSON.parse(compressedData);
    } catch (error) {
      this.logger.warn('Failed to decompress cache data:', error);
      return null;
    }
  }

  /**
   * 캐시 정리 (LRU 기반)
   */
  async cleanupCache() {
    try {
      const entries = Array.from(this.stats.entries());

      // 히트율이 낮은 항목들 정리
      const lowHitRateEntries = entries
        .filter(([_, stats]) => stats.hitRate < 0.1 && stats.totalRequests > 10)
        .sort((a, b) => a[1].hitRate - b[1].hitRate);

      for (const [key] of lowHitRateEntries.slice(0, 100)) {
        // 상위 100개만 정리
        await this.cacheService.del(key);
        this.stats.delete(key);
      }

      this.logger.log(`Cache cleanup completed: ${lowHitRateEntries.length} entries removed`);
    } catch (error) {
      this.logger.error('Cache cleanup failed:', error);
    }
  }

  /**
   * 캐시 통계 조회
   */
  getCacheStats(): Record<string, CacheStats> {
    return Object.fromEntries(this.stats);
  }

  /**
   * 전체 캐시 통계
   */
  getOverallStats(): CacheStats {
    const allStats = Array.from(this.stats.values());

    if (allStats.length === 0) {
      return {
        hits: 0,
        misses: 0,
        hitRate: 0,
        totalRequests: 0,
        averageResponseTime: 0,
      };
    }

    const totalHits = allStats.reduce((sum, stats) => sum + stats.hits, 0);
    const totalMisses = allStats.reduce((sum, stats) => sum + stats.misses, 0);
    const totalRequests = allStats.reduce((sum, stats) => sum + stats.totalRequests, 0);
    const totalResponseTime = allStats.reduce(
      (sum, stats) => sum + stats.averageResponseTime * stats.totalRequests,
      0,
    );

    return {
      hits: totalHits,
      misses: totalMisses,
      hitRate: totalRequests > 0 ? totalHits / totalRequests : 0,
      totalRequests,
      averageResponseTime: totalRequests > 0 ? totalResponseTime / totalRequests : 0,
    };
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // 32bit integer로 변환
    }
    return Math.abs(hash).toString(36);
  }
}
