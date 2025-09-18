import { Injectable } from '@nestjs/common';

@Injectable()
export class QueueStatisticsService {
  async findAllActive() {
    return [];
  }

  async findByQueueName(queueName: string) {
    return null;
  }

  async getQueueStats(queueName: string, days?: number) {
    return { queueName, days, stats: {} };
  }

  async getAllQueueStats(days?: number) {
    return { days, stats: {} };
  }

  async getQueuePerformanceSummary(queueName: string, days?: number) {
    return { queueName, days, performance: {} };
  }

  async cleanupOldStats(daysToKeep?: number) {
    return 0;
  }
}
