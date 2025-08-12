// apps/api-queue-service/src/queue/recording.processor.ts
import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Logger } from '@nestjs/common';

import { RecordingReservationEntity, ReservationStatus } from '@entities/queue-service/index';
import { RecordingJobs } from '@type/index';

type StartRecordingResult = { ok: true; startedAt: string } | { ok: false; reason: string };

@Processor('recording')
export class RecordingProcessor extends WorkerHost {
  private readonly logger = new Logger(RecordingProcessor.name);

  constructor(
    @InjectRepository(RecordingReservationEntity)
    private readonly reservationRepo: Repository<RecordingReservationEntity>,
  ) {
    super();
  }

  /**
   * BullMQ 잡 처리 엔트리 (WorkerHost)
   * - job.name 에 따라 분기
   */
  async process(job: Job<RecordingJobs.StartRecordingJobData>): Promise<StartRecordingResult> {
    switch (job.name) {
      case 'startRecording':
        return this.handleStartRecording(job);
      default:
        // this.logger.warn(`Unknown job: ${job.name}`);
        return { ok: false, reason: 'unknown_job' } as const;
    }
  }

  private async handleStartRecording(job: Job<RecordingJobs.StartRecordingJobData>) {
    const { reservationId, channelKey, endTime, overlayRequired } = job.data;

    this.logger.debug(
      `startRecording handling... resId=${reservationId} channel=${channelKey} overlay=${overlayRequired}`,
    );

    // 종료시각이 이미 지났다면 실패 처리
    if (new Date(endTime).getTime() <= Date.now()) {
      throw new Error('Reservation endTime already passed. Skipping start.');
    }

    // TODO: FOS/Wowza 호출 등 실제 시작 트리거

    return { ok: true, startedAt: new Date().toISOString() } as const;
  }

  // === Worker 이벤트 핸들러 ===

  @OnWorkerEvent('active')
  async onActive(job: Job<RecordingJobs.StartRecordingJobData>) {
    try {
      const r = await this.reservationRepo.findOne({ where: { id: job.data.reservationId } });
      if (!r) return;

      if ([ReservationStatus.WAITING, ReservationStatus.QUEUED].includes(r.status)) {
        r.status = ReservationStatus.PROCESSING;
        if (!r.jobId) r.jobId = String(job.id);
        r.updatedBy = 'system';
        await this.reservationRepo.save(r);
        this.logger.log(`Reservation ${r.id} → processing (job ${job.id})`);
      }
    } catch (err) {
      this.logger.error(`onActive: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  @OnWorkerEvent('completed')
  async onCompleted(job: Job<RecordingJobs.StartRecordingJobData>, result: unknown) {
    try {
      const r = await this.reservationRepo.findOne({ where: { id: job.data.reservationId } });
      if (!r) return;

      if (r.status === ReservationStatus.PROCESSING) {
        r.status = ReservationStatus.COMPLETED;
        r.updatedBy = 'system';
        await this.reservationRepo.save(r);
        this.logger.log(
          `Reservation ${r.id} → completed (job ${job.id}) result=${JSON.stringify(result)}`,
        );
      }
    } catch (err) {
      this.logger.error(`onCompleted: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<RecordingJobs.StartRecordingJobData>, error: Error) {
    try {
      const r = await this.reservationRepo.findOne({ where: { id: job.data.reservationId } });
      if (!r) return;

      if (
        [
          ReservationStatus.PROCESSING,
          ReservationStatus.QUEUED,
          ReservationStatus.WAITING,
        ].includes(r.status)
      ) {
        r.status = ReservationStatus.FAILED;
        r.updatedBy = 'system';
        await this.reservationRepo.save(r);
        this.logger.warn(`Reservation ${r.id} → failed (job ${job.id}) err=${error.message}`);
      }
    } catch (err) {
      this.logger.error(`onFailed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}
