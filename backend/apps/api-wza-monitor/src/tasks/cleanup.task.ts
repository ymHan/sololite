import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { MetricCacheService } from '../services/metric-cache.service';
import { ConnectionPoolService } from '../services/connection-pool.service';

@Injectable()
export class CleanupTask {
  private readonly logger = new Logger(CleanupTask.name);

  constructor(
    private readonly metricCacheService: MetricCacheService,
    private readonly connectionPoolService: ConnectionPoolService,
  ) {}

  /**
   * 매 5분마다 만료된 캐시 정리
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async cleanupExpiredCache(): Promise<void> {
    try {
      this.logger.debug('Starting cache cleanup task...');
      await this.metricCacheService.cleanupExpiredCache();
      this.logger.debug('Cache cleanup task completed');
    } catch (error) {
      this.logger.error('Cache cleanup task failed:', error);
    }
  }

  /**
   * 매 시간마다 연결 풀 상태 확인 및 정리
   */
  @Cron(CronExpression.EVERY_HOUR)
  async cleanupConnectionPool(): Promise<void> {
    try {
      this.logger.debug('Starting connection pool cleanup task...');
      const poolStatus = this.connectionPoolService.getPoolStatus();

      if (poolStatus.activeConnections > poolStatus.maxConnections * 0.8) {
        this.logger.warn(
          `High connection pool usage: ${poolStatus.activeConnections}/${poolStatus.maxConnections}`,
        );
      }

      this.logger.debug('Connection pool cleanup task completed');
    } catch (error) {
      this.logger.error('Connection pool cleanup task failed:', error);
    }
  }

  /**
   * 매일 자정에 전체 캐시 정리
   */
  @Cron('0 0 * * *')
  async dailyCacheCleanup(): Promise<void> {
    try {
      this.logger.log('Starting daily cache cleanup...');
      await this.metricCacheService.clearAllCache();
      this.logger.log('Daily cache cleanup completed');
    } catch (error) {
      this.logger.error('Daily cache cleanup failed:', error);
    }
  }

  /**
   * 메모리 사용량 모니터링 (매 10분)
   */
  @Cron('*/10 * * * *')
  async monitorMemoryUsage(): Promise<void> {
    try {
      const memUsage = process.memoryUsage();
      const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
      const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);

      if (heapUsedMB > 200) {
        // 200MB 이상
        this.logger.warn(`High memory usage: ${heapUsedMB}MB / ${heapTotalMB}MB`);

        // 메모리 사용량이 높으면 가비지 컬렉션 강제 실행
        if (global.gc) {
          global.gc();
          this.logger.log('Forced garbage collection executed');
        }
      } else {
        this.logger.debug(`Memory usage: ${heapUsedMB}MB / ${heapTotalMB}MB`);
      }
    } catch (error) {
      this.logger.error('Memory monitoring failed:', error);
    }
  }
}
