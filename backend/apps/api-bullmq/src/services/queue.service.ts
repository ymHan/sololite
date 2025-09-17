import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue, Job } from 'bullmq';
import { RecordingReservation, ReservationStatus } from '@libs/entities/bullmq-service';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(@InjectQueue('recording') private readonly recordingQueue: Queue) {}

  async addRecordingJob(reservation: RecordingReservation) {
    try {
      // 작업 데이터 준비
      const jobData = {
        reservationId: reservation.id,
        partnerId: reservation.partnerId,
        channelKey: reservation.channelKey,
        startTime: reservation.startTime,
        endTime: reservation.endTime,
        overlayRequired: reservation.overlayRequired,
      };

      // 작업 옵션 설정
      const jobOptions = {
        delay: this.calculateDelay(reservation.startTime),
        attempts: 3,
        backoff: {
          type: 'exponential' as const,
          delay: 2000,
        },
        removeOnComplete: 10,
        removeOnFail: 5,
      };

      // 큐에 작업 추가
      const job = await this.recordingQueue.add('process-recording', jobData, jobOptions);

      this.logger.log(`Recording job added: ${job.id} for reservation: ${reservation.id}`);

      return job;
    } catch (error) {
      this.logger.error(`Failed to add recording job: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateJobStatus(jobId: string, status: ReservationStatus) {
    try {
      const job = await this.recordingQueue.getJob(jobId);

      if (!job) {
        this.logger.warn(`Job not found: ${jobId}`);
        return null;
      }

      // 상태에 따른 작업 처리
      switch (status) {
        case ReservationStatus.CANCELLED:
          await job.remove();
          this.logger.log(`Job cancelled and removed: ${jobId}`);
          break;
        case ReservationStatus.FAILED:
          await job.moveToFailed(new Error('Manual failure'), job.token);
          this.logger.log(`Job marked as failed: ${jobId}`);
          break;
        default:
          this.logger.log(`Job status updated: ${jobId} -> ${status}`);
      }

      return job;
    } catch (error) {
      this.logger.error(`Failed to update job status: ${error.message}`, error.stack);
      throw error;
    }
  }

  async removeJob(jobId: string) {
    try {
      const job = await this.recordingQueue.getJob(jobId);

      if (job) {
        await job.remove();
        this.logger.log(`Job removed: ${jobId}`);
      } else {
        this.logger.warn(`Job not found for removal: ${jobId}`);
      }
    } catch (error) {
      this.logger.error(`Failed to remove job: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getQueueStats() {
    try {
      const [waiting, active, completed, failed, delayed] = await Promise.all([
        this.recordingQueue.getWaiting(),
        this.recordingQueue.getActive(),
        this.recordingQueue.getCompleted(),
        this.recordingQueue.getFailed(),
        this.recordingQueue.getDelayed(),
      ]);

      return {
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length,
        delayed: delayed.length,
        total: waiting.length + active.length + completed.length + failed.length + delayed.length,
      };
    } catch (error) {
      this.logger.error(`Failed to get queue stats: ${error.message}`, error.stack);
      return {
        waiting: 0,
        active: 0,
        completed: 0,
        failed: 0,
        delayed: 0,
        total: 0,
      };
    }
  }

  async getJobById(jobId: string) {
    try {
      return await this.recordingQueue.getJob(jobId);
    } catch (error) {
      this.logger.error(`Failed to get job: ${error.message}`, error.stack);
      return null;
    }
  }

  async pauseQueue() {
    try {
      await this.recordingQueue.pause();
      this.logger.log('Recording queue paused');
    } catch (error) {
      this.logger.error(`Failed to pause queue: ${error.message}`, error.stack);
      throw error;
    }
  }

  async resumeQueue() {
    try {
      await this.recordingQueue.resume();
      this.logger.log('Recording queue resumed');
    } catch (error) {
      this.logger.error(`Failed to resume queue: ${error.message}`, error.stack);
      throw error;
    }
  }

  async clearQueue() {
    try {
      await this.recordingQueue.obliterate();
      this.logger.log('Recording queue cleared');
    } catch (error) {
      this.logger.error(`Failed to clear queue: ${error.message}`, error.stack);
      throw error;
    }
  }

  private calculateDelay(startTime: Date): number {
    const now = new Date();
    const delay = startTime.getTime() - now.getTime();
    return Math.max(0, delay);
  }

  // 큐 이벤트 리스너 설정
  setupEventListeners() {
    this.recordingQueue.on('completed' as any, (job: Job) => {
      this.logger.log(`Job completed: ${job.id}`);
    });

    this.recordingQueue.on('failed' as any, (job: Job, err: Error) => {
      this.logger.error(`Job failed: ${job.id}, Error: ${err.message}`);
    });

    this.recordingQueue.on('stalled' as any, (jobId: string) => {
      this.logger.warn(`Job stalled: ${jobId}`);
    });

    this.recordingQueue.on('progress' as any, (job: Job, progress: number) => {
      this.logger.log(`Job progress: ${job.id} - ${progress}%`);
    });
  }

  async cleanQueue(status: string, count: number) {
    try {
      await this.recordingQueue.clean(1000, count, status as any);
      this.logger.log(`Cleaned ${count} ${status} jobs`);
    } catch (error) {
      this.logger.error(`Failed to clean queue: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getJobsByStatus(status: string, start: number, end: number) {
    try {
      const jobs = await this.recordingQueue.getJobs([status as any], start, end);
      return jobs;
    } catch (error) {
      this.logger.error(`Failed to get jobs by status: ${error.message}`, error.stack);
      throw error;
    }
  }
}
