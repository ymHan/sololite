import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { JobMetadata } from '@libs/entities/bullmq-service';

@Injectable()
export class JobMetadataService {
  private readonly logger = new Logger(JobMetadataService.name);

  constructor(
    @InjectRepository(JobMetadata)
    private jobMetadataRepository: Repository<JobMetadata>,
  ) {}

  async findAllActive() {
    try {
      return await this.jobMetadataRepository.find({
        where: { isActive: true },
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error('Failed to find active job metadata:', error);
      return [];
    }
  }

  async findByJobId(jobId: string) {
    try {
      return await this.jobMetadataRepository.findOne({
        where: { jobId, isActive: true },
      });
    } catch (error) {
      this.logger.error(`Failed to find job metadata for ${jobId}:`, error);
      return null;
    }
  }

  async findByReservationId(reservationId: string) {
    try {
      return await this.jobMetadataRepository.findOne({
        where: { reservationId, isActive: true },
      });
    } catch (error) {
      this.logger.error(`Failed to find job metadata for reservation ${reservationId}:`, error);
      return null;
    }
  }

  async findByQueueName(queueName: string, limit: number = 100) {
    try {
      return await this.jobMetadataRepository.find({
        where: { queueName, isActive: true },
        order: { createdAt: 'DESC' },
        take: limit,
      });
    } catch (error) {
      this.logger.error(`Failed to find job metadata for queue ${queueName}:`, error);
      return [];
    }
  }

  async updateProgress(jobId: string, progress: number) {
    try {
      const jobMetadata = await this.findByJobId(jobId);
      if (!jobMetadata) {
        this.logger.warn(`Job metadata not found for job ${jobId}`);
        return { jobId, progress };
      }

      jobMetadata.progress = progress;
      jobMetadata.updatedAt = new Date();
      
      await this.jobMetadataRepository.save(jobMetadata);
      
      this.logger.debug(`Updated progress for job ${jobId}: ${progress}%`);
      return { jobId, progress };
    } catch (error) {
      this.logger.error(`Failed to update progress for job ${jobId}:`, error);
      return { jobId, progress };
    }
  }

  async getJobStatistics(queueName?: string) {
    try {
      const whereCondition = queueName ? { queueName, isActive: true } : { isActive: true };
      
      const [total, completed, failed, active] = await Promise.all([
        this.jobMetadataRepository.count({ where: whereCondition }),
        this.jobMetadataRepository.count({ where: { ...whereCondition, status: 'completed' } }),
        this.jobMetadataRepository.count({ where: { ...whereCondition, status: 'failed' } }),
        this.jobMetadataRepository.count({ where: { ...whereCondition, status: 'active' } }),
      ]);

      return {
        total,
        completed,
        failed,
        active,
        pending: total - completed - failed - active,
      };
    } catch (error) {
      this.logger.error('Failed to get job statistics:', error);
      return { total: 0, completed: 0, failed: 0, active: 0, pending: 0 };
    }
  }

  async createJobMetadata(data: {
    jobId: string;
    queueName: string;
    reservationId?: string;
    status: 'pending' | 'active' | 'completed' | 'failed';
    progress?: number;
    data?: any;
    result?: any;
    error?: string;
  }) {
    try {
      const jobMetadata = this.jobMetadataRepository.create({
        jobId: data.jobId,
        queueName: data.queueName,
        reservationId: data.reservationId,
        status: data.status,
        progress: data.progress || 0,
        data: data.data,
        result: data.result,
        error: data.error,
        isActive: true,
      });

      await this.jobMetadataRepository.save(jobMetadata);
      this.logger.debug(`Created job metadata for job ${data.jobId}`);
      return jobMetadata;
    } catch (error) {
      this.logger.error(`Failed to create job metadata for job ${data.jobId}:`, error);
      throw error;
    }
  }

  async updateJobStatus(jobId: string, status: 'pending' | 'active' | 'completed' | 'failed', result?: any, error?: string) {
    try {
      const jobMetadata = await this.findByJobId(jobId);
      if (!jobMetadata) {
        this.logger.warn(`Job metadata not found for job ${jobId}`);
        return null;
      }

      jobMetadata.status = status;
      jobMetadata.result = result;
      jobMetadata.error = error;
      jobMetadata.updatedAt = new Date();

      if (status === 'completed') {
        jobMetadata.progress = 100;
      }

      await this.jobMetadataRepository.save(jobMetadata);
      
      this.logger.debug(`Updated status for job ${jobId}: ${status}`);
      return jobMetadata;
    } catch (error) {
      this.logger.error(`Failed to update status for job ${jobId}:`, error);
      throw error;
    }
  }

  async getJobsByStatus(status: 'pending' | 'active' | 'completed' | 'failed', queueName?: string, limit: number = 100) {
    try {
      const whereCondition = queueName 
        ? { status, queueName, isActive: true }
        : { status, isActive: true };

      return await this.jobMetadataRepository.find({
        where: whereCondition,
        order: { createdAt: 'DESC' },
        take: limit,
      });
    } catch (error) {
      this.logger.error(`Failed to get jobs by status ${status}:`, error);
      return [];
    }
  }

  async getJobsByDateRange(startDate: Date, endDate: Date, queueName?: string) {
    try {
      const whereCondition = queueName
        ? { 
            queueName, 
            isActive: true,
            createdAt: Between(startDate, endDate)
          }
        : { 
            isActive: true,
            createdAt: Between(startDate, endDate)
          };

      return await this.jobMetadataRepository.find({
        where: whereCondition,
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error('Failed to get jobs by date range:', error);
      return [];
    }
  }

  async deleteJobMetadata(jobId: string) {
    try {
      const result = await this.jobMetadataRepository.update(
        { jobId },
        { isActive: false, deletedAt: new Date() }
      );

      this.logger.debug(`Deleted job metadata for job ${jobId}`);
      return result.affected || 0;
    } catch (error) {
      this.logger.error(`Failed to delete job metadata for job ${jobId}:`, error);
      return 0;
    }
  }

  async cleanupOldJobs(daysToKeep: number = 30) {
    try {
      const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
      
      const result = await this.jobMetadataRepository.update(
        { createdAt: Between(new Date(0), cutoffDate) },
        { isActive: false, deletedAt: new Date() }
      );

      this.logger.log(`Cleaned up ${result.affected} old job metadata records`);
      return result.affected || 0;
    } catch (error) {
      this.logger.error('Failed to cleanup old jobs:', error);
      return 0;
    }
  }
}
