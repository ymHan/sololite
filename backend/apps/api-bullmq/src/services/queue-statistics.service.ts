import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { QueueStatistics } from '@libs/entities/bullmq-service';

@Injectable()
export class QueueStatisticsService {
  private readonly logger = new Logger(QueueStatisticsService.name);

  constructor(
    @InjectRepository(QueueStatistics)
    private queueStatsRepository: Repository<QueueStatistics>,
  ) {}

  async findAllActive() {
    try {
      return await this.queueStatsRepository.find({
        where: { isActive: true },
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error('Failed to find active queue statistics:', error);
      return [];
    }
  }

  async findByQueueName(queueName: string) {
    try {
      return await this.queueStatsRepository.findOne({
        where: { queueName, isActive: true },
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error(`Failed to find queue statistics for ${queueName}:`, error);
      return null;
    }
  }

  async getQueueStats(queueName: string, days: number = 7) {
    try {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

      const stats = await this.queueStatsRepository.find({
        where: {
          queueName,
          createdAt: Between(startDate, endDate),
        },
        order: { createdAt: 'ASC' },
      });

      // 통계 계산
      const totalJobs = stats.reduce((sum, stat) => sum + stat.completed + stat.failed + stat.active, 0);
      const completedJobs = stats.reduce((sum, stat) => sum + stat.completed, 0);
      const failedJobs = stats.reduce((sum, stat) => sum + stat.failed, 0);
      const activeJobs = stats.reduce((sum, stat) => sum + stat.active, 0);

      const avgProcessingTime = stats.length > 0 
        ? stats.reduce((sum, stat) => sum + (stat.avgProcessingTime || 0), 0) / stats.length 
        : 0;

      return {
        queueName,
        days,
        stats: {
          totalJobs,
          completedJobs,
          failedJobs,
          activeJobs,
          successRate: totalJobs > 0 ? (completedJobs / totalJobs) * 100 : 0,
          failureRate: totalJobs > 0 ? (failedJobs / totalJobs) * 100 : 0,
          avgProcessingTime,
          dataPoints: stats.length,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to get queue stats for ${queueName}:`, error);
      return { queueName, days, stats: {} };
    }
  }

  async getAllQueueStats(days: number = 7) {
    try {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

      const stats = await this.queueStatsRepository.find({
        where: {
          createdAt: Between(startDate, endDate),
        },
        order: { createdAt: 'ASC' },
      });

      // 큐별로 그룹화
      const queueGroups = stats.reduce((acc, stat) => {
        if (!acc[stat.queueName]) {
          acc[stat.queueName] = [];
        }
        acc[stat.queueName].push(stat);
        return acc;
      }, {} as Record<string, QueueStatistics[]>);

      const queueStats = Object.entries(queueGroups).map(([queueName, queueStats]) => {
        const totalJobs = queueStats.reduce((sum, stat) => sum + stat.completed + stat.failed + stat.active, 0);
        const completedJobs = queueStats.reduce((sum, stat) => sum + stat.completed, 0);
        const failedJobs = queueStats.reduce((sum, stat) => sum + stat.failed, 0);
        const activeJobs = queueStats.reduce((sum, stat) => sum + stat.active, 0);

        return {
          queueName,
          totalJobs,
          completedJobs,
          failedJobs,
          activeJobs,
          successRate: totalJobs > 0 ? (completedJobs / totalJobs) * 100 : 0,
          failureRate: totalJobs > 0 ? (failedJobs / totalJobs) * 100 : 0,
        };
      });

      return {
        days,
        stats: {
          totalQueues: Object.keys(queueGroups).length,
          totalJobs: queueStats.reduce((sum, q) => sum + q.totalJobs, 0),
          totalCompleted: queueStats.reduce((sum, q) => sum + q.completedJobs, 0),
          totalFailed: queueStats.reduce((sum, q) => sum + q.failedJobs, 0),
          totalActive: queueStats.reduce((sum, q) => sum + q.activeJobs, 0),
          queueStats,
        },
      };
    } catch (error) {
      this.logger.error('Failed to get all queue stats:', error);
      return { days, stats: {} };
    }
  }

  async getQueuePerformanceSummary(queueName: string, days: number = 7) {
    try {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

      const stats = await this.queueStatsRepository.find({
        where: {
          queueName,
          createdAt: Between(startDate, endDate),
        },
        order: { createdAt: 'ASC' },
      });

      if (stats.length === 0) {
        return { queueName, days, performance: {} };
      }

      // 성능 지표 계산
      const totalJobs = stats.reduce((sum, stat) => sum + stat.completed + stat.failed + stat.active, 0);
      const completedJobs = stats.reduce((sum, stat) => sum + stat.completed, 0);
      const failedJobs = stats.reduce((sum, stat) => sum + stat.failed, 0);

      const avgProcessingTime = stats.reduce((sum, stat) => sum + (stat.avgProcessingTime || 0), 0) / stats.length;
      const maxProcessingTime = Math.max(...stats.map(stat => stat.maxProcessingTime || 0));
      const minProcessingTime = Math.min(...stats.filter(stat => stat.minProcessingTime > 0).map(stat => stat.minProcessingTime || 0));

      // 시간대별 처리량 계산
      const hourlyThroughput = stats.reduce((acc, stat) => {
        const hour = stat.createdAt.getHours();
        acc[hour] = (acc[hour] || 0) + stat.completed;
        return acc;
      }, {} as Record<number, number>);

      return {
        queueName,
        days,
        performance: {
          throughput: {
            total: totalJobs,
            completed: completedJobs,
            failed: failedJobs,
            successRate: totalJobs > 0 ? (completedJobs / totalJobs) * 100 : 0,
            failureRate: totalJobs > 0 ? (failedJobs / totalJobs) * 100 : 0,
          },
          processingTime: {
            average: avgProcessingTime,
            maximum: maxProcessingTime,
            minimum: minProcessingTime || 0,
          },
          hourlyThroughput,
          dataPoints: stats.length,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to get performance summary for ${queueName}:`, error);
      return { queueName, days, performance: {} };
    }
  }

  async cleanupOldStats(daysToKeep: number = 30) {
    try {
      const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
      
      const result = await this.queueStatsRepository.delete({
        createdAt: Between(new Date(0), cutoffDate),
      });

      this.logger.log(`Cleaned up ${result.affected} old queue statistics records`);
      return result.affected || 0;
    } catch (error) {
      this.logger.error('Failed to cleanup old stats:', error);
      return 0;
    }
  }

  async recordQueueStats(queueName: string, stats: {
    completed: number;
    failed: number;
    active: number;
    avgProcessingTime?: number;
    maxProcessingTime?: number;
    minProcessingTime?: number;
  }) {
    try {
      const queueStat = this.queueStatsRepository.create({
        queueName,
        completed: stats.completed,
        failed: stats.failed,
        active: stats.active,
        avgProcessingTime: stats.avgProcessingTime,
        maxProcessingTime: stats.maxProcessingTime,
        minProcessingTime: stats.minProcessingTime,
        isActive: true,
      });

      await this.queueStatsRepository.save(queueStat);
      this.logger.debug(`Recorded queue stats for ${queueName}`);
    } catch (error) {
      this.logger.error(`Failed to record queue stats for ${queueName}:`, error);
    }
  }
}
