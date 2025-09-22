import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { 
  Channel, 
  RecordingReservation, 
  ReservationLog, 
  QueueSettings, 
  QueueStatistics, 
  JobMetadata,
  ReservationStatus,
  JobType 
} from '@libs/entities/bullmq-service';
import { SagaOrchestrator } from '@libs/saga';
import { Logger } from '@nestjs/common';

@Injectable()
export class BullMQService {
  private readonly logger = new Logger(BullMQService.name);

  constructor(
    // Write repositories
    @InjectRepository(Channel, 'write')
    private readonly channelWriteRepo: Repository<Channel>,
    @InjectRepository(RecordingReservation, 'write')
    private readonly reservationWriteRepo: Repository<RecordingReservation>,
    @InjectRepository(ReservationLog, 'write')
    private readonly logWriteRepo: Repository<ReservationLog>,
    @InjectRepository(QueueSettings, 'write')
    private readonly queueSettingsWriteRepo: Repository<QueueSettings>,
    @InjectRepository(QueueStatistics, 'write')
    private readonly statisticsWriteRepo: Repository<QueueStatistics>,
    @InjectRepository(JobMetadata, 'write')
    private readonly jobMetadataWriteRepo: Repository<JobMetadata>,

    // Read repositories
    @InjectRepository(Channel, 'read')
    private readonly channelReadRepo: Repository<Channel>,
    @InjectRepository(RecordingReservation, 'read')
    private readonly reservationReadRepo: Repository<RecordingReservation>,
    @InjectRepository(ReservationLog, 'read')
    private readonly logReadRepo: Repository<ReservationLog>,
    @InjectRepository(QueueSettings, 'read')
    private readonly queueSettingsReadRepo: Repository<QueueSettings>,
    @InjectRepository(QueueStatistics, 'read')
    private readonly statisticsReadRepo: Repository<QueueStatistics>,
    @InjectRepository(JobMetadata, 'read')
    private readonly jobMetadataReadRepo: Repository<JobMetadata>,

    private readonly sagaOrchestrator: SagaOrchestrator,
  ) {}

  // =====================================================================
  // Channel Management
  // =====================================================================

  async createChannel(data: {
    partnerId: string;
    channelKey: string;
    name: string;
  }): Promise<Channel> {
    try {
      // 채널 키 중복 확인
      const existingChannel = await this.channelReadRepo.findOne({
        where: { channelKey: data.channelKey, deletedAt: null }
      });

      if (existingChannel) {
        throw new BadRequestException(`Channel with key '${data.channelKey}' already exists`);
      }

      const channel = this.channelWriteRepo.create({
        partnerId: data.partnerId,
        channelKey: data.channelKey,
        name: data.name,
        isActive: true,
      });

      return await this.channelWriteRepo.save(channel);
    } catch (error) {
      this.logger.error('Failed to create channel:', error);
      throw error;
    }
  }

  async listChannels(filters: {
    partnerId?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ channels: Channel[]; total: number }> {
    try {
      const queryBuilder = this.channelReadRepo
        .createQueryBuilder('channel')
        .where('channel.deletedAt IS NULL');

      if (filters.partnerId) {
        queryBuilder.andWhere('channel.partnerId = :partnerId', { partnerId: filters.partnerId });
      }

      if (filters.isActive !== undefined) {
        queryBuilder.andWhere('channel.isActive = :isActive', { isActive: filters.isActive });
      }

      const total = await queryBuilder.getCount();

      if (filters.page && filters.limit) {
        queryBuilder
          .skip((filters.page - 1) * filters.limit)
          .take(filters.limit);
      }

      queryBuilder.orderBy('channel.createdAt', 'DESC');

      const channels = await queryBuilder.getMany();

      return { channels, total };
    } catch (error) {
      this.logger.error('Failed to list channels:', error);
      throw error;
    }
  }

  // =====================================================================
  // Reservation Management
  // =====================================================================

  async createReservation(data: {
    partnerId: string;
    channelKey: string;
    startTime: Date;
    endTime: Date;
    overlayRequired?: boolean;
    createdBy?: string;
    createdByType?: string;
  }): Promise<RecordingReservation> {
    try {
      // 채널 존재 확인
      const channel = await this.channelReadRepo.findOne({
        where: { channelKey: data.channelKey, deletedAt: null }
      });

      if (!channel) {
        throw new NotFoundException(`Channel with key '${data.channelKey}' not found`);
      }

      // 시간 중복 확인
      const overlappingReservation = await this.reservationReadRepo
        .createQueryBuilder('reservation')
        .where('reservation.channelKey = :channelKey', { channelKey: data.channelKey })
        .andWhere('reservation.deletedAt IS NULL')
        .andWhere('reservation.status NOT IN (:...statuses)', { 
          statuses: [ReservationStatus.CANCELLED, ReservationStatus.FAILED] 
        })
        .andWhere(
          '(reservation.startTime < :endTime AND reservation.endTime > :startTime)',
          { startTime: data.startTime, endTime: data.endTime }
        )
        .getOne();

      if (overlappingReservation) {
        throw new BadRequestException('Time slot is already reserved');
      }

      const reservation = this.reservationWriteRepo.create({
        partnerId: data.partnerId,
        channelKey: data.channelKey,
        startTime: data.startTime,
        endTime: data.endTime,
        overlayRequired: data.overlayRequired || false,
        createdBy: data.createdBy,
        createdByType: data.createdByType,
        status: ReservationStatus.WAITING,
      });

      const savedReservation = await this.reservationWriteRepo.save(reservation);

      // 초기 로그 생성
      await this.addReservationLog({
        reservationId: savedReservation.id,
        status: ReservationStatus.WAITING,
        message: 'Reservation created',
        metadata: { createdBy: data.createdBy, createdByType: data.createdByType }
      });

      return savedReservation;
    } catch (error) {
      this.logger.error('Failed to create reservation:', error);
      throw error;
    }
  }

  async listReservations(filters: {
    partnerId?: string;
    channelKey?: string;
    status?: ReservationStatus;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ reservations: RecordingReservation[]; total: number }> {
    try {
      const queryBuilder = this.reservationReadRepo
        .createQueryBuilder('reservation')
        .leftJoinAndSelect('reservation.channel', 'channel')
        .where('reservation.deletedAt IS NULL');

      if (filters.partnerId) {
        queryBuilder.andWhere('reservation.partnerId = :partnerId', { partnerId: filters.partnerId });
      }

      if (filters.channelKey) {
        queryBuilder.andWhere('reservation.channelKey = :channelKey', { channelKey: filters.channelKey });
      }

      if (filters.status) {
        queryBuilder.andWhere('reservation.status = :status', { status: filters.status });
      }

      if (filters.startDate) {
        queryBuilder.andWhere('reservation.startTime >= :startDate', { startDate: filters.startDate });
      }

      if (filters.endDate) {
        queryBuilder.andWhere('reservation.endTime <= :endDate', { endDate: filters.endDate });
      }

      const total = await queryBuilder.getCount();

      if (filters.page && filters.limit) {
        queryBuilder
          .skip((filters.page - 1) * filters.limit)
          .take(filters.limit);
      }

      queryBuilder.orderBy('reservation.startTime', 'ASC');

      const reservations = await queryBuilder.getMany();

      return { reservations, total };
    } catch (error) {
      this.logger.error('Failed to list reservations:', error);
      throw error;
    }
  }

  async updateReservationStatus(
    reservationId: string, 
    status: ReservationStatus, 
    updatedBy?: string
  ): Promise<RecordingReservation> {
    try {
      const reservation = await this.reservationReadRepo.findOne({
        where: { id: reservationId, deletedAt: null }
      });

      if (!reservation) {
        throw new NotFoundException(`Reservation with ID '${reservationId}' not found`);
      }

      const oldStatus = reservation.status;
      reservation.status = status;
      reservation.updatedBy = updatedBy;

      const updatedReservation = await this.reservationWriteRepo.save(reservation);

      // 상태 변경 로그 생성
      await this.addReservationLog({
        reservationId: reservationId,
        status: status,
        message: `Status changed from ${oldStatus} to ${status}`,
        metadata: { updatedBy, oldStatus, newStatus: status }
      });

      return updatedReservation;
    } catch (error) {
      this.logger.error('Failed to update reservation status:', error);
      throw error;
    }
  }

  async cancelReservation(
    reservationId: string, 
    reason: string, 
    cancelledBy?: string
  ): Promise<RecordingReservation> {
    try {
      const reservation = await this.reservationReadRepo.findOne({
        where: { id: reservationId, deletedAt: null }
      });

      if (!reservation) {
        throw new NotFoundException(`Reservation with ID '${reservationId}' not found`);
      }

      if (reservation.status === ReservationStatus.CANCELLED) {
        throw new BadRequestException('Reservation is already cancelled');
      }

      reservation.status = ReservationStatus.CANCELLED;
      reservation.cancelReason = reason;
      reservation.updatedBy = cancelledBy;

      const cancelledReservation = await this.reservationWriteRepo.save(reservation);

      // 취소 로그 생성
      await this.addReservationLog({
        reservationId: reservationId,
        status: ReservationStatus.CANCELLED,
        message: `Reservation cancelled: ${reason}`,
        metadata: { cancelledBy, reason }
      });

      return cancelledReservation;
    } catch (error) {
      this.logger.error('Failed to cancel reservation:', error);
      throw error;
    }
  }

  // =====================================================================
  // Reservation Log Management
  // =====================================================================

  async addReservationLog(data: {
    reservationId: string;
    status: ReservationStatus;
    message?: string;
    errorCode?: string;
    metadata?: Record<string, any>;
  }): Promise<ReservationLog> {
    try {
      const log = this.logWriteRepo.create({
        reservationId: data.reservationId,
        status: data.status,
        message: data.message,
        errorCode: data.errorCode,
        metadata: data.metadata,
      });

      return await this.logWriteRepo.save(log);
    } catch (error) {
      this.logger.error('Failed to add reservation log:', error);
      throw error;
    }
  }

  async listReservationLogs(
    reservationId: string,
    page?: number,
    limit?: number
  ): Promise<{ logs: ReservationLog[]; total: number }> {
    try {
      const queryBuilder = this.logReadRepo
        .createQueryBuilder('log')
        .where('log.reservationId = :reservationId', { reservationId })
        .andWhere('log.deletedAt IS NULL');

      const total = await queryBuilder.getCount();

      if (page && limit) {
        queryBuilder
          .skip((page - 1) * limit)
          .take(limit);
      }

      queryBuilder.orderBy('log.createdAt', 'DESC');

      const logs = await queryBuilder.getMany();

      return { logs, total };
    } catch (error) {
      this.logger.error('Failed to list reservation logs:', error);
      throw error;
    }
  }

  // =====================================================================
  // Queue Management
  // =====================================================================

  async getQueueSettings(queueName: string): Promise<QueueSettings> {
    try {
      const settings = await this.queueSettingsReadRepo.findOne({
        where: { queueName, deletedAt: null }
      });

      if (!settings) {
        throw new NotFoundException(`Queue settings for '${queueName}' not found`);
      }

      return settings;
    } catch (error) {
      this.logger.error('Failed to get queue settings:', error);
      throw error;
    }
  }

  async updateQueueSettings(
    queueName: string, 
    updates: Partial<QueueSettings>
  ): Promise<QueueSettings> {
    try {
      const settings = await this.queueSettingsReadRepo.findOne({
        where: { queueName, deletedAt: null }
      });

      if (!settings) {
        throw new NotFoundException(`Queue settings for '${queueName}' not found`);
      }

      Object.assign(settings, updates);
      return await this.queueSettingsWriteRepo.save(settings);
    } catch (error) {
      this.logger.error('Failed to update queue settings:', error);
      throw error;
    }
  }

  // =====================================================================
  // Job Metadata Management
  // =====================================================================

  async createJobMetadata(data: {
    jobId: string;
    reservationId: string;
    queueName: string;
    jobType?: JobType;
    priority?: number;
    delayMs?: number;
    jobData?: Record<string, any>;
  }): Promise<JobMetadata> {
    try {
      const jobMetadata = this.jobMetadataWriteRepo.create({
        jobId: data.jobId,
        reservationId: data.reservationId,
        queueName: data.queueName,
        jobType: data.jobType || JobType.RECORDING,
        priority: data.priority || 0,
        delayMs: data.delayMs || 0,
        jobData: data.jobData || {},
        progress: 0,
      });

      return await this.jobMetadataWriteRepo.save(jobMetadata);
    } catch (error) {
      this.logger.error('Failed to create job metadata:', error);
      throw error;
    }
  }

  async updateJobProgress(
    jobId: string, 
    progress: number, 
    resultData?: Record<string, any>,
    errorData?: Record<string, any>
  ): Promise<JobMetadata> {
    try {
      const jobMetadata = await this.jobMetadataReadRepo.findOne({
        where: { jobId, deletedAt: null }
      });

      if (!jobMetadata) {
        throw new NotFoundException(`Job metadata for '${jobId}' not found`);
      }

      jobMetadata.progress = progress;
      
      if (resultData) {
        jobMetadata.resultData = resultData;
      }
      
      if (errorData) {
        jobMetadata.errorData = errorData;
      }

      if (progress === 100) {
        jobMetadata.completedAt = new Date();
      } else if (progress > 0 && !jobMetadata.startedAt) {
        jobMetadata.startedAt = new Date();
      }

      return await this.jobMetadataWriteRepo.save(jobMetadata);
    } catch (error) {
      this.logger.error('Failed to update job progress:', error);
      throw error;
    }
  }

  // =====================================================================
  // Statistics
  // =====================================================================

  async getQueueStatistics(
    queueName: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<QueueStatistics[]> {
    try {
      const queryBuilder = this.statisticsReadRepo
        .createQueryBuilder('stats')
        .where('stats.queueName = :queueName', { queueName });

      if (startDate) {
        queryBuilder.andWhere('stats.date >= :startDate', { startDate });
      }

      if (endDate) {
        queryBuilder.andWhere('stats.date <= :endDate', { endDate });
      }

      queryBuilder.orderBy('stats.date', 'DESC');

      return await queryBuilder.getMany();
    } catch (error) {
      this.logger.error('Failed to get queue statistics:', error);
      throw error;
    }
  }
}
