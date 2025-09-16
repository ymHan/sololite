import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { ReservationService } from '../services/reservation.service';
import { ReservationStatus } from '@libs/entities/bullmq-service';

interface RecordingJobData {
  reservationId: string;
  partnerId: string;
  channelKey: string;
  startTime: Date;
  endTime: Date;
  overlayRequired: boolean;
}

@Injectable()
@Processor('recording')
export class RecordingProcessor extends WorkerHost {
  private readonly logger = new Logger(RecordingProcessor.name);

  constructor(private readonly reservationService: ReservationService) {
    super();
  }

  async process(job: Job<RecordingJobData>): Promise<{
    success: boolean;
    reservationId: string;
    completedAt: string;
    duration?: number;
  }> {
    const { reservationId } = job.data;

    this.logger.log(`Processing recording job: ${job.id} for reservation: ${reservationId}`);

    try {
      // 작업 시작 - 상태를 PROCESSING으로 변경
      await this.reservationService.update(reservationId, {
        status: ReservationStatus.PROCESSING,
        jobId: job.id,
      });

      // 실제 녹화 작업 시뮬레이션
      await this.performRecording(job.data);

      // 작업 완료 - 상태를 COMPLETED로 변경
      await this.reservationService.update(reservationId, {
        status: ReservationStatus.COMPLETED,
      });

      this.logger.log(`Recording completed: ${job.id} for reservation: ${reservationId}`);

      return {
        success: true,
        reservationId,
        completedAt: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Recording failed: ${job.id}, Error: ${error.message}`, error.stack);

      // 작업 실패 - 상태를 FAILED로 변경
      await this.reservationService.update(reservationId, {
        status: ReservationStatus.FAILED,
      });

      throw error;
    }
  }

  private async performRecording(jobData: RecordingJobData): Promise<void> {
    const { channelKey, startTime, endTime, overlayRequired } = jobData;

    this.logger.log(`Starting recording for channel: ${channelKey}`);
    this.logger.log(`Recording time: ${startTime} - ${endTime}`);
    this.logger.log(`Overlay required: ${overlayRequired}`);

    // 실제 녹화 시간 계산
    const recordingDuration = endTime.getTime() - startTime.getTime();
    const simulatedDuration = Math.min(recordingDuration, 10000); // 최대 10초로 시뮬레이션

    // 녹화 진행률 업데이트
    for (let progress = 0; progress <= 100; progress += 10) {
      await new Promise((resolve) => {
        // eslint-disable-next-line no-undef
        setTimeout(resolve, simulatedDuration / 10);
      });

      // BullMQ 작업 진행률 업데이트
      await this.updateProgress(progress);
    }

    this.logger.log(`Recording completed for channel: ${channelKey}`);
  }

  private async updateProgress(progress: number): Promise<void> {
    // 실제 구현에서는 BullMQ의 updateProgress 메서드를 사용
    this.logger.log(`Recording progress: ${progress}%`);
  }

  // 작업 이벤트 핸들러들
  onCompleted(job: Job<RecordingJobData>) {
    this.logger.log(`Recording job completed: ${job.id}`);
  }

  onFailed(job: Job<RecordingJobData>, err: Error) {
    this.logger.error(`Recording job failed: ${job.id}, Error: ${err.message}`);
  }

  onStalled(job: Job<RecordingJobData>) {
    this.logger.warn(`Recording job stalled: ${job.id}`);
  }
}
