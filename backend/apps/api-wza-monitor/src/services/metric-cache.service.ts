import { Injectable, Logger } from '@nestjs/common';

interface CachedMetric {
  data: any;
  timestamp: number;
  ttl: number;
}

@Injectable()
export class MetricCacheService {
  private readonly logger = new Logger(MetricCacheService.name);
  private readonly cache = new Map<string, CachedMetric>();
  private readonly defaultTtl = 60000; // 1분
  private readonly maxCacheSize = 1000;

  /**
   * 메트릭 데이터를 캐시에 저장
   */
  setMetric(nodeId: string, metricType: string, data: any, ttl?: number): void {
    const key = `${nodeId}:${metricType}`;
    const cacheTtl = ttl || this.defaultTtl;

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: cacheTtl,
    });

    // 캐시 크기 제한
    if (this.cache.size > this.maxCacheSize) {
      this.cleanupOldestEntries();
    }

    this.logger.debug(`Cached metric: ${key}`);
  }

  /**
   * 캐시에서 메트릭 데이터 조회
   */
  getMetric(nodeId: string, metricType: string): any | null {
    const key = `${nodeId}:${metricType}`;
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // TTL 확인
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  /**
   * 특정 노드의 모든 메트릭 캐시 삭제
   */
  clearNodeMetrics(nodeId: string): void {
    const keysToDelete: string[] = [];

    for (const key of this.cache.keys()) {
      if (key.startsWith(`${nodeId}:`)) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => this.cache.delete(key));
    this.logger.debug(`Cleared metrics cache for node: ${nodeId}`);
  }

  /**
   * 만료된 캐시 항목 정리
   */
  cleanupExpiredCache(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => this.cache.delete(key));

    if (keysToDelete.length > 0) {
      this.logger.debug(`Cleaned up ${keysToDelete.length} expired cache entries`);
    }
  }

  /**
   * 가장 오래된 캐시 항목 정리 (크기 제한용)
   */
  private cleanupOldestEntries(): void {
    const entries = Array.from(this.cache.entries());
    entries.sort((a, b) => a[1].timestamp - b[1].timestamp);

    const toDelete = entries.slice(0, Math.floor(this.maxCacheSize * 0.1));
    toDelete.forEach(([key]) => this.cache.delete(key));

    this.logger.debug(`Cleaned up ${toDelete.length} oldest cache entries`);
  }

  /**
   * 캐시 통계 조회
   */
  getCacheStats(): { size: number; maxSize: number; hitRate: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxCacheSize,
      hitRate: 0, // TODO: 히트율 계산 로직 구현
    };
  }

  /**
   * 전체 캐시 초기화
   */
  clearAllCache(): void {
    this.cache.clear();
    this.logger.debug('Cleared all metrics cache');
  }
}
