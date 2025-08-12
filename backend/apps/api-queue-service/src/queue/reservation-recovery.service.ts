// apps/api-queue-service/src/queue/reservation-recovery.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue, Job } from 'bullmq';

import { RecordingReservationEntity, ReservationStatus } from '@entities/queue-service/index';
import { RecordingJobs } from '@type/index';

const SCAN_LIMIT = 200; // 한 번에 최대 스캔 건수
const SCAN_AHEAD_MS = 60_000; // 앞으로 60초 안에 시작해야 하는 예약도 선반영
const MIN_REENQUEUE_GAP_MS = 5000; // endTime이 너무 임박하면(5s 이하) 재큐잉 안 함(취소/실패 처리 고려)

@Injectable()
export class ReservationRecoveryService {
  private readonly logger = new Logger(ReservationRecoveryService.name);

  constructor(
    @InjectRepository(RecordingReservationEntity)
    private readonly reservationRepo: Repository<RecordingReservationEntity>,
    @InjectQueue('recording')
    private readonly recordingQueue: Queue,
  ) {}

  // 앱 시작 직후 1회 빠르게 복구
  async onModuleInit() {
    try {
      await this.scanAndRecover('startup');
    } catch (e) {
      this.logger.error(`startup recovery error: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // ✅ 30초마다 주기적으로 복구
  @Cron(CronExpression.EVERY_30_SECONDS)
  async periodicScan() {
    await this.scanAndRecover('cron');
  }

  private async scanAndRecover(reason: 'startup' | 'cron') {
    const now = Date.now();
    const ahead = now + SCAN_AHEAD_MS;

    // 대상 후보 조회:
    // - status in waiting/queued
    // - start_time <= now + ahead
    // - end_time > now + MIN_REENQUEUE_GAP_MS
    // - job_id is null or 실제 큐에 job 없음
    // 주의: job 존재 여부는 DB만으로 확정 불가하므로 1차 후보 → 2차 필터에서 큐 상태 확인
    const candidates = await this.reservationRepo.find({
      where: {
        status: In([ReservationStatus.WAITING, ReservationStatus.QUEUED]),
      },
      order: { startTime: 'ASC' },
      take: SCAN_LIMIT,
    });

    const filtered = candidates.filter((r) => {
      const st = new Date(r.startTime).getTime();
      const et = new Date(r.endTime).getTime();
      if (st > ahead) return false; // 너무 이른 건 제외(다음 스캔에서 처리)
      if (et <= now + MIN_REENQUEUE_GAP_MS) return false; // 거의 끝나가는 예약은 스킵
      return true;
    });

    if (filtered.length === 0) {
      if (reason === 'startup') this.logger.log('recovery: no candidates at startup');
      return;
    }

    // 2차: 큐에서 job 유무 확인
    const toRecover: RecordingReservationEntity[] = [];
    for (const r of filtered) {
      if (!r.jobId) {
        toRecover.push(r); // 애초에 job 미부여
        continue;
      }
      try {
        const job = await this.recordingQueue.getJob(r.jobId);
        if (!job) {
          toRecover.push(r);
          continue;
        }
        // 상태가 'delayed'|'waiting'|'active'면 정상으로 간주
        const state = await job.getState().catch(() => 'unknown');
        if (state === 'delayed' || state === 'waiting' || state === 'active') {
          // 정상: skip
        } else {
          // completed/failed/stalled/unknown → 재큐잉 고려(정책에 따라 조정)
          toRecover.push(r);
        }
      } catch {
        toRecover.push(r);
      }
    }

    if (toRecover.length === 0) return;

    let recovered = 0;
    for (const r of toRecover) {
      try {
        const startTs = new Date(r.startTime).getTime();
        const delay = Math.max(startTs - Date.now(), 0);

        // endTime이 이미 지난 경우는 skip
        if (new Date(r.endTime).getTime() <= Date.now() + MIN_REENQUEUE_GAP_MS) {
          continue;
        }

        const payload: RecordingJobs.StartRecordingJobData = {
          reservationId: r.id,
          channelKey: r.channelKey,
          startTime: r.startTime,
          endTime: r.endTime,
          overlayRequired: r.overlayRequired ?? false,
        };

        const job: Job = await this.recordingQueue.add('startRecording', payload, {
          delay,
          removeOnComplete: true,
          removeOnFail: false,
          // 정책에 맞춰 튜닝
          attempts: 3,
          backoff: { type: 'fixed', delay: 10_000 },
        });

        // DB 갱신: job_id + status=queued (대기열에 재등록)
        await this.reservationRepo.update(
          { id: r.id },
          { jobId: String(job.id), status: ReservationStatus.QUEUED, updatedBy: 'system' },
        );

        recovered++;
      } catch (e) {
        this.logger.warn(
          `re-enqueue failed resId=${r.id} (${r.channelKey} ${r.startTime.toISOString()}) : ${
            e instanceof Error ? e.message : String(e)
          }`,
        );
      }
    }

    if (recovered > 0) {
      this.logger.log(
        `recovery(${reason}): recovered ${recovered}/${toRecover.length} reservations`,
      );
    }
  }
}
