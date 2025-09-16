import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

export interface PerformanceMetrics {
  timestamp: Date;
  memoryUsage: NodeJS.MemoryUsage;
  cpuUsage: number;
  activeConnections: number;
  requestCount: number;
  averageResponseTime: number;
  errorRate: number;
}

@Injectable()
export class PerformanceMonitorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PerformanceMonitorService.name);
  private metrics: PerformanceMetrics[] = [];
  private requestCount = 0;
  private totalResponseTime = 0;
  private errorCount = 0;
  private startTime = Date.now();

  onModuleInit() {
    this.logger.log('Performance monitoring started');
  }

  onModuleDestroy() {
    this.logger.log('Performance monitoring stopped');
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async collectMetrics() {
    try {
      const memoryUsage = process.memoryUsage();
      const cpuUsage = await this.getCpuUsage();

      const metrics: PerformanceMetrics = {
        timestamp: new Date(),
        memoryUsage,
        cpuUsage,
        activeConnections: this.getActiveConnections(),
        requestCount: this.requestCount,
        averageResponseTime: this.requestCount > 0 ? this.totalResponseTime / this.requestCount : 0,
        errorRate: this.requestCount > 0 ? (this.errorCount / this.requestCount) * 100 : 0,
      };

      this.metrics.push(metrics);

      // 최근 1시간 데이터만 유지
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      this.metrics = this.metrics.filter((m) => m.timestamp > oneHourAgo);

      // 메모리 사용량이 높으면 경고
      if (memoryUsage.heapUsed / memoryUsage.heapTotal > 0.8) {
        this.logger.warn('High memory usage detected', {
          heapUsed: memoryUsage.heapUsed,
          heapTotal: memoryUsage.heapTotal,
          heapUsedPercent: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100,
        });
      }

      // CPU 사용량이 높으면 경고
      if (cpuUsage > 80) {
        this.logger.warn('High CPU usage detected', { cpuUsage });
      }

      // 에러율이 높으면 경고
      if (metrics.errorRate > 5) {
        this.logger.warn('High error rate detected', { errorRate: metrics.errorRate });
      }
    } catch (error) {
      this.logger.error('Failed to collect performance metrics:', error);
    }
  }

  recordRequest(responseTime: number, isError = false) {
    this.requestCount++;
    this.totalResponseTime += responseTime;
    if (isError) {
      this.errorCount++;
    }
  }

  getMetrics(): PerformanceMetrics[] {
    return [...this.metrics];
  }

  getCurrentMetrics(): PerformanceMetrics | null {
    return this.metrics.length > 0 ? this.metrics[this.metrics.length - 1] : null;
  }

  private async getCpuUsage(): Promise<number> {
    return new Promise((resolve) => {
      const startUsage = process.cpuUsage();
      setTimeout(() => {
        const endUsage = process.cpuUsage(startUsage);
        const totalUsage = endUsage.user + endUsage.system;
        const cpuPercent = (totalUsage / 1000000) * 100; // Convert to percentage
        resolve(Math.min(cpuPercent, 100));
      }, 100);
    });
  }

  private getActiveConnections(): number {
    // 실제 구현에서는 연결 풀 상태를 확인
    return 0;
  }

  resetMetrics() {
    this.requestCount = 0;
    this.totalResponseTime = 0;
    this.errorCount = 0;
    this.startTime = Date.now();
    this.metrics = [];
  }
}
