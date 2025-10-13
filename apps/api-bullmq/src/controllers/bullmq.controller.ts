import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { BullMQService } from '../services/bullmq.service';
import { QueueManagerService } from '../services/queue-manager.service';
import { ReservationStatus, JobType } from '@libs/entities/bullmq-service';
import { Logger } from '@nestjs/common';

/**
 * 🔧 BullMQ REST API 컨트롤러
 * 
 * 주요 기능:
 * - 채널 관리: 파트너사의 녹화 채널 생성/조회/관리
 * - 예약 관리: 녹화 예약 생성/조회/상태 변경/취소
 * - 작업 관리: 큐 작업 메타데이터 생성/조회/진행률 업데이트
 * - 큐 관리: 큐 설정 및 통계 조회
 * - 로그 관리: 예약 로그 생성/조회
 * 
 * API 엔드포인트:
 * - POST /bullmq/channels - 채널 생성
 * - GET /bullmq/channels - 채널 목록 조회
 * - POST /bullmq/reservations - 예약 생성
 * - GET /bullmq/reservations - 예약 목록 조회
 * - PUT /bullmq/reservations/:id/status - 예약 상태 변경
 * - DELETE /bullmq/reservations/:id - 예약 취소
 */
@Controller('bullmq')
export class BullMQController {
  private readonly logger = new Logger(BullMQController.name);

  constructor(
    private readonly bullMQService: BullMQService,
    private readonly queueManagerService: QueueManagerService,
  ) {}

  // =====================================================================
  // 📺 채널 관리 (Channel Management)
  // =====================================================================

  /**
   * 새 채널 생성
   * @param data 채널 정보 (파트너ID, 채널키, 채널명)
   * @returns 생성된 채널 정보
   */
  @Post('channels')
  @HttpCode(HttpStatus.CREATED)
  async createChannel(@Body() data: { partnerId: string; channelKey: string; name: string }) {
    try {
      this.logger.log(`Creating channel: ${data.channelKey}`);
      const channel = await this.bullMQService.createChannel(data);

      return {
        success: true,
        message: 'Channel created successfully',
        data: channel,
      };
    } catch (error) {
      this.logger.error('Failed to create channel:', error);
      return {
        success: false,
        message: error.message || 'Failed to create channel',
        data: null,
      };
    }
  }

  @Get('channels')
  async listChannels(
    @Query() query: { partnerId?: string; isActive?: string; page?: string; limit?: string },
  ) {
    try {
      const filters = {
        partnerId: query.partnerId,
        isActive: query.isActive === 'true' ? true : query.isActive === 'false' ? false : undefined,
        page: query.page ? parseInt(query.page) : undefined,
        limit: query.limit ? parseInt(query.limit) : undefined,
      };

      const result = await this.bullMQService.listChannels(filters);

      return {
        success: true,
        message: 'Channels retrieved successfully',
        data: result.channels,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list channels:', error);
      return {
        success: false,
        message: error.message || 'Failed to list channels',
        data: [],
        total: 0,
      };
    }
  }

  // =====================================================================
  // 📅 예약 관리
  // =====================================================================

  /**
   * 새로운 녹화 예약 생성
   * @param data 예약 정보 (파트너ID, 채널키, 시작/종료시간)
   * @returns 생성된 예약 정보
   */
  @Post('reservations')
  @HttpCode(HttpStatus.CREATED)
  async createReservation(
    @Body()
    data: {
      partnerId: string;
      channelKey: string;
      startTime: string;
      endTime: string;
      overlayRequired?: boolean;
      createdBy?: string;
      createdByType?: string;
    },
  ) {
    try {
      this.logger.log(`Creating reservation for channel: ${data.channelKey}`);

      const reservation = await this.bullMQService.createReservation({
        partnerId: data.partnerId,
        channelKey: data.channelKey,
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
      });

      return {
        success: true,
        message: 'Reservation created successfully',
        data: reservation,
      };
    } catch (error) {
      this.logger.error('Failed to create reservation:', error);
      return {
        success: false,
        message: error.message || 'Failed to create reservation',
        data: null,
      };
    }
  }

  @Get('reservations')
  async listReservations(
    @Query()
    query: {
      partnerId?: string;
      channelKey?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
      page?: string;
      limit?: string;
    },
  ) {
    try {
      const filters = {
        partnerId: query.partnerId,
        channelKey: query.channelKey,
        status: query.status as ReservationStatus,
        startDate: query.startDate ? new Date(query.startDate) : undefined,
        endDate: query.endDate ? new Date(query.endDate) : undefined,
        page: query.page ? parseInt(query.page) : undefined,
        limit: query.limit ? parseInt(query.limit) : undefined,
      };

      const result = await this.bullMQService.listReservations(filters);

      return {
        success: true,
        message: 'Reservations retrieved successfully',
        data: result.reservations,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list reservations:', error);
      return {
        success: false,
        message: error.message || 'Failed to list reservations',
        data: [],
        total: 0,
      };
    }
  }

  @Put('reservations/:id/status')
  async updateReservationStatus(
    @Param('id') reservationId: string,
    @Body()
    data: {
      status: ReservationStatus;
      updatedBy?: string;
    },
  ) {
    try {
      this.logger.log(`Updating reservation status: ${reservationId} -> ${data.status}`);

      const reservation = await this.bullMQService.updateReservationStatus(
        reservationId,
        data.status,
        data.updatedBy || 'system',
      );

      return {
        success: true,
        message: 'Reservation status updated successfully',
        data: reservation,
      };
    } catch (error) {
      this.logger.error('Failed to update reservation status:', error);
      return {
        success: false,
        message: error.message || 'Failed to update reservation status',
        data: null,
      };
    }
  }

  @Put('reservations/:id/cancel')
  async cancelReservation(
    @Param('id') reservationId: string,
    @Body()
    data: {
      reason: string;
      cancelledBy?: string;
    },
  ) {
    try {
      this.logger.log(`Cancelling reservation: ${reservationId}`);

      const reservation = await this.bullMQService.cancelReservation(reservationId, {
        reason: data.reason,
        cancelledBy: data.cancelledBy || 'system',
      });

      return {
        success: true,
        message: 'Reservation cancelled successfully',
        data: reservation,
      };
    } catch (error) {
      this.logger.error('Failed to cancel reservation:', error);
      return {
        success: false,
        message: error.message || 'Failed to cancel reservation',
        data: null,
      };
    }
  }

  // =====================================================================
  // 📝 예약 로그 관리
  // =====================================================================

  @Get('reservations/:id/logs')
  async listReservationLogs(
    @Param('id') reservationId: string,
    @Query()
    query: {
      page?: string;
      limit?: string;
    },
  ) {
    try {
      const page = query.page ? parseInt(query.page) : 1;
      const limit = query.limit ? parseInt(query.limit) : 10;

      const result = await this.bullMQService.listReservationLogs(reservationId, page, limit);

      return {
        success: true,
        message: 'Reservation logs retrieved successfully',
        data: result.logs,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list reservation logs:', error);
      return {
        success: false,
        message: error.message || 'Failed to list reservation logs',
        data: [],
        total: 0,
      };
    }
  }

  @Post('reservations/:id/logs')
  @HttpCode(HttpStatus.CREATED)
  async addReservationLog(
    @Param('id') reservationId: string,
    @Body()
    data: {
      status: ReservationStatus;
      message?: string;
      errorCode?: string;
      metadata?: Record<string, any>;
    },
  ) {
    try {
      this.logger.log(`Adding log for reservation: ${reservationId}`);

      const log = await this.bullMQService.addReservationLog({
        reservationId,
        status: data.status,
        message: data.message || '',
      });

      return {
        success: true,
        message: 'Reservation log added successfully',
        data: log,
      };
    } catch (error) {
      this.logger.error('Failed to add reservation log:', error);
      return {
        success: false,
        message: error.message || 'Failed to add reservation log',
        data: null,
      };
    }
  }

  // =====================================================================
  // 📊 큐 관리
  // =====================================================================

  @Get('queues/:queueName/settings')
  async getQueueSettings(@Param('queueName') queueName: string) {
    try {
      const settings = await this.bullMQService.getQueueSettings(queueName);

      return {
        success: true,
        message: 'Queue settings retrieved successfully',
        data: settings,
      };
    } catch (error) {
      this.logger.error('Failed to get queue settings:', error);
      return {
        success: false,
        message: error.message || 'Failed to get queue settings',
        data: null,
      };
    }
  }

  @Put('queues/:queueName/settings')
  async updateQueueSettings(
    @Param('queueName') queueName: string,
    @Body()
    updates: {
      maxConcurrency?: number;
      retryAttempts?: number;
      retryDelayMs?: number;
      removeOnComplete?: number;
      removeOnFail?: number;
      isActive?: boolean;
    },
  ) {
    try {
      this.logger.log(`Updating queue settings: ${queueName}`);

      const settings = await this.bullMQService.updateQueueSettings(queueName, updates);

      return {
        success: true,
        message: 'Queue settings updated successfully',
        data: settings,
      };
    } catch (error) {
      this.logger.error('Failed to update queue settings:', error);
      return {
        success: false,
        message: error.message || 'Failed to update queue settings',
        data: null,
      };
    }
  }

  // =====================================================================
  // ⚙️ 작업 메타데이터 관리
  // =====================================================================

  @Post('jobs/metadata')
  @HttpCode(HttpStatus.CREATED)
  async createJobMetadata(
    @Body()
    data: {
      jobId: string;
      reservationId: string;
      queueName: string;
      jobType?: JobType;
      priority?: number;
      delayMs?: number;
      jobData?: Record<string, any>;
    },
  ) {
    try {
      this.logger.log(`Creating job metadata: ${data.jobId}`);

      const jobMetadata = await this.bullMQService.createJobMetadata({
        jobId: data.jobId,
        reservationId: data.reservationId,
        queueName: data.queueName,
        jobType: data.jobType || JobType.RECORDING,
        priority: data.priority,
        delayMs: data.delayMs,
        jobData: data.jobData,
      });

      return {
        success: true,
        message: 'Job metadata created successfully',
        data: jobMetadata,
      };
    } catch (error) {
      this.logger.error('Failed to create job metadata:', error);
      return {
        success: false,
        message: error.message || 'Failed to create job metadata',
        data: null,
      };
    }
  }

  @Put('jobs/:jobId/progress')
  async updateJobProgress(
    @Param('jobId') jobId: string,
    @Body()
    data: {
      progress: number;
      resultData?: Record<string, any>;
      errorData?: Record<string, any>;
    },
  ) {
    try {
      this.logger.log(`Updating job progress: ${jobId} -> ${data.progress}%`);

      const jobMetadata = await this.bullMQService.updateJobProgress(
        jobId,
        data.progress,
        data.resultData,
        data.errorData,
      );

      return {
        success: true,
        message: 'Job progress updated successfully',
        data: jobMetadata,
      };
    } catch (error) {
      this.logger.error('Failed to update job progress:', error);
      return {
        success: false,
        message: error.message || 'Failed to update job progress',
        data: null,
      };
    }
  }

  // =====================================================================
  // 📈 통계
  // =====================================================================

  @Get('queues/:queueName/statistics')
  async getQueueStatistics(
    @Param('queueName') queueName: string,
    @Query()
    query: {
      startDate?: string;
      endDate?: string;
    },
  ) {
    try {
      const startDate = query.startDate ? new Date(query.startDate) : undefined;
      const endDate = query.endDate ? new Date(query.endDate) : undefined;

      const statistics = await this.bullMQService.getQueueStatistics(queueName, { startDate, endDate });

      return {
        success: true,
        message: 'Queue statistics retrieved successfully',
        data: statistics,
      };
    } catch (error) {
      this.logger.error('Failed to get queue statistics:', error);
      return {
        success: false,
        message: error.message || 'Failed to get queue statistics',
        data: [],
      };
    }
  }

  // =====================================================================
  // 🔄 큐 관리 (BullMQ)
  // =====================================================================

  @Get('queues/list')
  async getAllQueues() {
    try {
      const stats = await this.queueManagerService.getAllQueueStats();

      return {
        success: true,
        message: 'Queue statistics retrieved successfully',
        data: stats,
      };
    } catch (error) {
      this.logger.error('Failed to get queue statistics:', error);
      return {
        success: false,
        message: error.message || 'Failed to get queue statistics',
        data: {},
      };
    }
  }

  @Get('queues/:queueName/stats')
  async getQueueStats(@Param('queueName') queueName: string) {
    try {
      const stats = await this.queueManagerService.getQueueStats(queueName);

      return {
        success: true,
        message: 'Queue statistics retrieved successfully',
        data: stats,
      };
    } catch (error) {
      this.logger.error('Failed to get queue statistics:', error);
      return {
        success: false,
        message: error.message || 'Failed to get queue statistics',
        data: null,
      };
    }
  }

  @Post('queues/:queueName/jobs')
  @HttpCode(HttpStatus.CREATED)
  async addJob(
    @Param('queueName') queueName: string,
    @Body()
    data: {
      reservationId: string;
      channelKey?: string;
      startTime?: string;
      endTime?: string;
      processingType?: string;
      cleanupType?: string;
      priority?: number;
      delay?: number;
    },
  ) {
    try {
      this.logger.log(`Adding job to queue: ${queueName}`);

      let job;

      switch (queueName) {
        case 'recording':
          if (!data.channelKey || !data.startTime || !data.endTime) {
            throw new Error('Missing required fields for recording job');
          }
          job = await this.queueManagerService.addRecordingJob({
            reservationId: data.reservationId,
            channelKey: data.channelKey,
            startTime: new Date(data.startTime),
            endTime: new Date(data.endTime),
            priority: data.priority,
            delay: data.delay,
          });
          break;

        case 'processing':
          if (!data.processingType) {
            throw new Error('Missing processingType for processing job');
          }
          job = await this.queueManagerService.addProcessingJob({
            reservationId: data.reservationId,
            processingType: data.processingType,
            priority: data.priority,
            delay: data.delay,
          });
          break;

        case 'cleanup':
          if (!data.cleanupType) {
            throw new Error('Missing cleanupType for cleanup job');
          }
          job = await this.queueManagerService.addCleanupJob({
            reservationId: data.reservationId,
            cleanupType: data.cleanupType,
            priority: data.priority,
            delay: data.delay,
          });
          break;

        default:
          throw new Error(`Unknown queue: ${queueName}`);
      }

      return {
        success: true,
        message: 'Job added successfully',
        data: {
          jobId: job.id,
          queueName: queueName,
          status: 'waiting',
        },
      };
    } catch (error) {
      this.logger.error('Failed to add job:', error);
      return {
        success: false,
        message: error.message || 'Failed to add job',
        data: null,
      };
    }
  }

  @Get('queues/:queueName/jobs')
  async getJobs(
    @Param('queueName') queueName: string,
    @Query()
    query: {
      status?: string;
      limit?: string;
    },
  ) {
    try {
      const stats = await this.queueManagerService.getQueueStats(queueName);

      let jobs: any[] = [];
      const status = query.status;
      const limit = query.limit ? parseInt(query.limit) : 10;

      if (status) {
        jobs = stats.jobs[status] || [];
      } else {
        jobs = [
          ...(stats.jobs.waiting || []),
          ...(stats.jobs.active || []),
          ...(stats.jobs.completed || []),
          ...(stats.jobs.failed || []),
          ...(stats.jobs.delayed || []),
        ];
      }

      jobs = jobs.slice(0, limit);

      return {
        success: true,
        message: 'Jobs retrieved successfully',
        data: {
          queueName,
          jobs,
          counts: stats.counts,
        },
      };
    } catch (error) {
      this.logger.error('Failed to get jobs:', error);
      return {
        success: false,
        message: error.message || 'Failed to get jobs',
        data: { jobs: [], counts: {} },
      };
    }
  }

  @Delete('queues/:queueName/jobs/:jobId')
  async removeJob(@Param('queueName') queueName: string, @Param('jobId') jobId: string) {
    try {
      this.logger.log(`Removing job ${jobId} from queue ${queueName}`);

      await this.queueManagerService.removeJob(queueName, jobId);

      return {
        success: true,
        message: 'Job removed successfully',
        data: { jobId, queueName },
      };
    } catch (error) {
      this.logger.error('Failed to remove job:', error);
      return {
        success: false,
        message: error.message || 'Failed to remove job',
        data: null,
      };
    }
  }

  @Post('queues/:queueName/pause')
  async pauseQueue(@Param('queueName') queueName: string) {
    try {
      this.logger.log(`Pausing queue: ${queueName}`);

      await this.queueManagerService.pauseQueue(queueName);

      return {
        success: true,
        message: 'Queue paused successfully',
        data: { queueName, status: 'paused' },
      };
    } catch (error) {
      this.logger.error('Failed to pause queue:', error);
      return {
        success: false,
        message: error.message || 'Failed to pause queue',
        data: null,
      };
    }
  }

  @Post('queues/:queueName/resume')
  async resumeQueue(@Param('queueName') queueName: string) {
    try {
      this.logger.log(`Resuming queue: ${queueName}`);

      await this.queueManagerService.resumeQueue(queueName);

      return {
        success: true,
        message: 'Queue resumed successfully',
        data: { queueName, status: 'resumed' },
      };
    } catch (error) {
      this.logger.error('Failed to resume queue:', error);
      return {
        success: false,
        message: error.message || 'Failed to resume queue',
        data: null,
      };
    }
  }

  // =====================================================================
  // 🏥 헬스체크
  // =====================================================================

  @Get('health')
  async healthCheck() {
    return {
      success: true,
      message: 'BullMQ Service is healthy',
      timestamp: new Date().toISOString(),
      service: 'bullmq-service',
    };
  }
}
