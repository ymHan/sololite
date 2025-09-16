import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { QueueStatistics } from '@libs/entities/bullmq-service';

@Injectable()
export class QueueStatisticsService {
  private readonly logger = new Logger(QueueStatisticsService.name);

  constructor(
    @InjectRepository(QueueStatistics)
    private readonly queueStatisticsRepository: Repository<QueueStatistics>,
  ) {}

  /**
   * 일일 통계 생성 또는 업데이트
   */
  async upsertDailyStats(queueName: string, date: Date = new Date()): Promise<QueueStatistics> {
    const dateStr = date.toISOString().split('T')[0];

    const existingStats = await this.queueStatisticsRepository.findOne({
      where: { queueName, date: new Date(dateStr) },
    });

    if (existingStats) {
      return existingStats;
    }

    const newStats = this.queueStatisticsRepository.create({
      queueName,
      date: new Date(dateStr),
      totalJobs: 0,
      completedJobs: 0,
      failedJobs: 0,
      cancelledJobs: 0,
      avgProcessingTimeMs: 0,
      maxProcessingTimeMs: 0,
      minProcessingTimeMs: 0,
    });

    return this.queueStatisticsRepository.save(newStats);
  }

  /**
   * 작업 완료 통계 업데이트
   */
  async updateJobCompletion(
    queueName: string,
    processingTimeMs: number,
    status: 'completed' | 'failed' | 'cancelled',
  ): Promise<void> {
    const today = new Date();
    const stats = await this.upsertDailyStats(queueName, today);

    stats.totalJobs += 1;

    switch (status) {
      case 'completed':
        stats.completedJobs += 1;
        break;
      case 'failed':
        stats.failedJobs += 1;
        break;
      case 'cancelled':
        stats.cancelledJobs += 1;
        break;
    }

    // 처리 시간 통계 업데이트
    if (processingTimeMs > 0) {
      if (stats.maxProcessingTimeMs === 0 || processingTimeMs > stats.maxProcessingTimeMs) {
        stats.maxProcessingTimeMs = processingTimeMs;
      }
      if (stats.minProcessingTimeMs === 0 || processingTimeMs < stats.minProcessingTimeMs) {
        stats.minProcessingTimeMs = processingTimeMs;
      }

      // 평균 처리 시간 재계산
      const totalCompletedJobs = stats.completedJobs + stats.failedJobs + stats.cancelledJobs;
      if (totalCompletedJobs > 0) {
        stats.avgProcessingTimeMs = Math.round(
          (stats.avgProcessingTimeMs * (totalCompletedJobs - 1) + processingTimeMs) /
            totalCompletedJobs,
        );
      }
    }

    await this.queueStatisticsRepository.save(stats);
  }

  /**
   * 큐별 통계 조회
   */
  async getQueueStats(queueName: string, days: number = 7): Promise<QueueStatistics[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return this.queueStatisticsRepository.find({
      where: {
        queueName,
        date: Between(startDate, endDate),
      },
      order: { date: 'DESC' },
    });
  }

  /**
   * 모든 큐의 통계 조회
   */
  async getAllQueueStats(days: number = 7): Promise<QueueStatistics[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return this.queueStatisticsRepository.find({
      where: {
        date: Between(startDate, endDate),
      },
      order: { queueName: 'ASC', date: 'DESC' },
    });
  }

  /**
   * 큐 성능 요약 조회
   */
  async getQueuePerformanceSummary(
    queueName: string,
    days: number = 7,
  ): Promise<{
    queueName: string;
    totalJobs: number;
    completedJobs: number;
    failedJobs: number;
    cancelledJobs: number;
    successRate: number;
    avgProcessingTimeMs: number;
    maxProcessingTimeMs: number;
    minProcessingTimeMs: number;
  }> {
    const stats = await this.getQueueStats(queueName, days);

    const summary = stats.reduce(
      (acc, stat) => ({
        queueName: stat.queueName,
        totalJobs: acc.totalJobs + stat.totalJobs,
        completedJobs: acc.completedJobs + stat.completedJobs,
        failedJobs: acc.failedJobs + stat.failedJobs,
        cancelledJobs: acc.cancelledJobs + stat.cancelledJobs,
        avgProcessingTimeMs: Math.max(acc.avgProcessingTimeMs, stat.avgProcessingTimeMs),
        maxProcessingTimeMs: Math.max(acc.maxProcessingTimeMs, stat.maxProcessingTimeMs),
        minProcessingTimeMs:
          acc.minProcessingTimeMs === 0
            ? stat.minProcessingTimeMs
            : Math.min(acc.minProcessingTimeMs, stat.minProcessingTimeMs),
      }),
      {
        queueName,
        totalJobs: 0,
        completedJobs: 0,
        failedJobs: 0,
        cancelledJobs: 0,
        avgProcessingTimeMs: 0,
        maxProcessingTimeMs: 0,
        minProcessingTimeMs: 0,
      },
    );

    const successRate =
      summary.totalJobs > 0 ? (summary.completedJobs / summary.totalJobs) * 100 : 0;

    return {
      ...summary,
      successRate: Math.round(successRate * 100) / 100,
    };
  }

  /**
   * 오래된 통계 데이터 정리
   */
  async cleanupOldStats(daysToKeep: number = 90): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const result = await this.queueStatisticsRepository
      .createQueryBuilder()
      .delete()
      .where('date < :cutoffDate', { cutoffDate })
      .execute();

    this.logger.log(`Cleaned up ${result.affected} old statistics records`);
    return result.affected || 0;
  }
}
