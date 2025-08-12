// apps/api-queue-service/src/queue/queue.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, QueryFailedError } from 'typeorm'; // ⬅️ QueryFailedError 추가
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import {
  PartnerEntity,
  ChannelEntity,
  RecordingReservationEntity,
  ReservationLogEntity,
  ReservationStatus,
} from '@entities/queue-service/index';

import { RecordingJobs } from '@type/index';
import { ListReservationsDto } from '../dto/list-reservations.dto';

const PG_UNIQUE_VIOLATION = '23505';
const PG_EXCLUSION_VIOLATION = '23P01';
const PG_FOREIGN_KEY_VIOLATION = '23503';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(
    @InjectRepository(PartnerEntity)
    private readonly partnerRepo: Repository<PartnerEntity>,
    @InjectRepository(ChannelEntity)
    private readonly channelRepo: Repository<ChannelEntity>,
    @InjectRepository(RecordingReservationEntity)
    private readonly reservationRepo: Repository<RecordingReservationEntity>,
    @InjectRepository(ReservationLogEntity)
    private readonly reservationLogRepo: Repository<ReservationLogEntity>,
    @InjectQueue('recording')
    private readonly recordingQueue: Queue,
  ) {}

  /**
   * 예약 생성 및 큐 등록
   * - 1차: 애플리케이션 레벨 겹침 검사
   * - 2차: INSERT 시 DB 제약 위반(UNIQUE/EXCLUDE) → 409 매핑
   */
  async createReservation(data: {
    partnerId: string;
    channelKey: string;
    startTime: Date;
    endTime: Date;
    overlayRequired?: boolean;
    createdBy?: string;
    createdByType?: string;
  }) {
    // 기본 유효성
    if (!(data.startTime instanceof Date) || isNaN(+data.startTime)) {
      throw new BadRequestException('startTime must be a valid date.');
    }
    if (!(data.endTime instanceof Date) || isNaN(+data.endTime)) {
      throw new BadRequestException('endTime must be a valid date.');
    }
    if (data.endTime <= data.startTime) {
      throw new BadRequestException('endTime must be later than startTime.');
    }

    // 파트너/채널 존재 확인
    const [partner, channel] = await Promise.all([
      this.partnerRepo.findOne({ where: { id: data.partnerId } }),
      this.channelRepo.findOne({ where: { channelKey: data.channelKey } }),
    ]);
    if (!partner) throw new NotFoundException('Partner not found');
    if (!channel) throw new NotFoundException('Channel not found');

    // 사전 겹침 검사 (빠른 실패)
    const overlapExists = await this.reservationRepo.query(
      `
      SELECT 1
      FROM recording_reservations
      WHERE channel_key = $1
        AND tstzrange(start_time, end_time) && tstzrange($2::timestamptz, $3::timestamptz)
        AND status IN ('waiting','queued','processing')
      LIMIT 1
      `,
      [data.channelKey, data.startTime.toISOString(), data.endTime.toISOString()],
    );
    if (overlapExists.length > 0) {
      throw new ConflictException('Overlapping reservation exists for this channel/time window.');
    }

    // INSERT (레이스 대비: DB 제약 위반을 의미 있게 매핑)
    const reservation = this.reservationRepo.create({
      partnerId: data.partnerId,
      channelKey: data.channelKey,
      startTime: data.startTime,
      endTime: data.endTime,
      overlayRequired: data.overlayRequired ?? false,
      status: ReservationStatus.WAITING,
      createdBy: data.createdBy,
      createdByType: data.createdByType ?? 'api',
    });

    try {
      const saved = await this.reservationRepo.save(reservation);

      // BullMQ 작업 등록
      const payload: RecordingJobs.StartRecordingJobData = {
        reservationId: saved.id,
        channelKey: data.channelKey,
        startTime: data.startTime,
        endTime: data.endTime,
        overlayRequired: data.overlayRequired ?? false,
      };

      const job = await this.recordingQueue.add('startRecording', payload, {
        delay: Math.max(data.startTime.getTime() - Date.now(), 0),
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3, // 재시도 설정
        backoff: { type: 'fixed', delay: 10_000 },
      });

      await this.reservationRepo.update(
        { id: saved.id },
        { jobId: String(job.id), status: ReservationStatus.QUEUED, updatedBy: 'system' },
      );

      this.logger.log(`Reservation created: ${saved.id}`);
      return saved;
    } catch (err) {
      if (err instanceof QueryFailedError) {
        // TypeORM의 PG 에러에 안전하게 접근
        const pgErr = err as QueryFailedError & { code?: string; detail?: string };

        if (pgErr.code === PG_UNIQUE_VIOLATION || pgErr.code === PG_EXCLUSION_VIOLATION) {
          this.logger.warn(`Reservation conflict: ${pgErr.detail ?? err.message}`);
          throw new ConflictException('Reservation conflicts with an existing one.');
        }
        if (pgErr.code === PG_FOREIGN_KEY_VIOLATION) {
          throw new BadRequestException('Invalid partner/channel reference.');
        }
      }
      throw err;
    }
  }

  // (나머지 메서드는 기존 그대로)
  async updateReservationStatus(id: string, status: ReservationStatus, updatedBy?: string) {
    const reservation = await this.reservationRepo.findOne({ where: { id } });
    if (!reservation) throw new NotFoundException('Reservation not found');

    reservation.status = status;
    reservation.updatedBy = updatedBy;
    await this.reservationRepo.save(reservation);

    await this.reservationLogRepo.save(
      this.reservationLogRepo.create({
        reservationId: id,
        status,
        message: `Status manually updated to ${status}`,
        metadata: { updatedBy, updatedAt: new Date() },
      }),
    );

    return reservation;
  }

  async getReservations(partnerId?: string) {
    const where: FindOptionsWhere<RecordingReservationEntity> | undefined = partnerId
      ? { partnerId }
      : undefined;

    return this.reservationRepo.find({ where, order: { startTime: 'DESC' } });
  }

  async getReservationById(id: string) {
    return this.reservationRepo.findOne({ where: { id } });
  }

  async getReservationsFiltered(q: ListReservationsDto) {
    const where: FindOptionsWhere<RecordingReservationEntity> = {};

    if (q.partnerId) {
      Object.assign(where, { partnerId: q.partnerId });
    }

    if (q.status) {
      Object.assign(where, { status: q.status as ReservationStatus });
    }

    const page = q.page ?? 1;
    const limit = q.limit ?? 50;

    return this.reservationRepo.find({
      where,
      order: { startTime: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }
}
