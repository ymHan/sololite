import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  RecordingReservation,
  ReservationLog,
  ReservationStatus,
} from '@libs/entities/bullmq-service';
import { QueueService } from './queue.service';

@Injectable()
export class ReservationService {
  constructor(
    @InjectRepository(RecordingReservation)
    private readonly reservationRepository: Repository<RecordingReservation>,
    @InjectRepository(ReservationLog)
    private readonly logRepository: Repository<ReservationLog>,
    private readonly queueService: QueueService,
  ) {}

  async create(createReservationDto: {
    partnerId: string;
    channelKey: string;
    startTime: string;
    endTime: string;
    overlayRequired?: boolean;
    createdBy?: string;
    createdByType?: string;
  }): Promise<RecordingReservation> {
    const { startTime, endTime, ...rest } = createReservationDto;

    // 시간 검증
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start >= end) {
      throw new BadRequestException('시작 시간은 종료 시간보다 빨라야 합니다.');
    }

    if (start < new Date()) {
      throw new BadRequestException('과거 시간으로는 예약할 수 없습니다.');
    }

    // 예약 생성
    const reservation = this.reservationRepository.create({
      ...rest,
      startTime: start,
      endTime: end,
      status: ReservationStatus.WAITING,
    });

    const savedReservation = (await this.reservationRepository.save(
      reservation,
    )) as unknown as RecordingReservation;

    // 큐에 작업 추가
    await this.queueService.addRecordingJob(savedReservation);

    // 상태 로그 기록
    await this.logStatusChange(
      savedReservation.id,
      ReservationStatus.WAITING,
      '예약이 생성되었습니다.',
    );

    return savedReservation;
  }

  async findAll(filters: { partnerId?: string; status?: ReservationStatus; channelKey?: string }) {
    const query = this.reservationRepository
      .createQueryBuilder('reservation')
      .leftJoinAndSelect('reservation.channel', 'channel')
      .leftJoinAndSelect('reservation.logs', 'logs')
      .where('reservation.deletedAt IS NULL');

    if (filters.partnerId) {
      query.andWhere('reservation.partnerId = :partnerId', { partnerId: filters.partnerId });
    }

    if (filters.status) {
      query.andWhere('reservation.status = :status', { status: filters.status });
    }

    if (filters.channelKey) {
      query.andWhere('reservation.channelKey = :channelKey', { channelKey: filters.channelKey });
    }

    return query.orderBy('reservation.startTime', 'ASC').getMany();
  }

  async findById(id: string) {
    const reservation = await this.reservationRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['channel', 'logs'],
    });

    if (!reservation) {
      throw new NotFoundException('예약을 찾을 수 없습니다.');
    }

    return reservation;
  }

  async update(
    id: string,
    updateData: {
      status?: ReservationStatus;
      jobId?: string;
      cancelReason?: string;
      updatedBy?: string;
    },
  ) {
    const reservation = await this.findById(id);

    // 상태 변경 시 큐 작업 업데이트
    if (updateData.status && updateData.status !== reservation.status) {
      await this.queueService.updateJobStatus(reservation.jobId, updateData.status);
    }

    Object.assign(reservation, updateData);
    const updatedReservation = await this.reservationRepository.save(reservation);

    // 상태 변경 로그 기록
    if (updateData.status && updateData.status !== reservation.status) {
      await this.logStatusChange(id, updateData.status, '예약 상태가 변경되었습니다.');
    }

    return updatedReservation;
  }

  async cancel(id: string, reason?: string, updatedBy?: string) {
    const reservation = await this.findById(id);

    if (reservation.status === ReservationStatus.CANCELLED) {
      throw new BadRequestException('이미 취소된 예약입니다.');
    }

    if ([ReservationStatus.COMPLETED, ReservationStatus.FAILED].includes(reservation.status)) {
      throw new BadRequestException('완료되거나 실패한 예약은 취소할 수 없습니다.');
    }

    // 큐에서 작업 제거
    if (reservation.jobId) {
      await this.queueService.removeJob(reservation.jobId);
    }

    // 예약 취소
    const updatedReservation = await this.update(id, {
      status: ReservationStatus.CANCELLED,
      cancelReason: reason,
      updatedBy,
    });

    return updatedReservation;
  }

  async getLogs(id: string) {
    await this.findById(id); // 예약 존재 확인

    return this.logRepository.find({
      where: { reservationId: id, deletedAt: null },
      order: { createdAt: 'DESC' },
    });
  }

  async getQueueStatus() {
    const stats = await this.reservationRepository
      .createQueryBuilder('reservation')
      .select('reservation.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('reservation.deletedAt IS NULL')
      .groupBy('reservation.status')
      .getRawMany();

    const queueStats = await this.queueService.getQueueStats();

    return {
      reservations: stats,
      queue: queueStats,
      timestamp: new Date().toISOString(),
    };
  }

  private async logStatusChange(reservationId: string, status: ReservationStatus, message: string) {
    const log = this.logRepository.create({
      reservationId,
      status,
      message,
      metadata: {
        timestamp: new Date().toISOString(),
      },
    });

    await this.logRepository.save(log);
  }
}
