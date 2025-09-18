import { Injectable } from '@nestjs/common';

@Injectable()
export class JobMetadataService {
  async findAllActive() {
    return [];
  }

  async findByJobId(jobId: string) {
    return null;
  }

  async findByReservationId(reservationId: string) {
    return null;
  }

  async findByQueueName(queueName: string, limit?: number) {
    return [];
  }

  async updateProgress(jobId: string, progress: number) {
    return { jobId, progress };
  }

  async getJobStatistics(queueName?: string) {
    return { total: 0, completed: 0, failed: 0 };
  }
}
