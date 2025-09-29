import { Controller, Get, Query, Param, Post } from '@nestjs/common';
import { HealthService } from '../services/health.service';
import { BullMQService } from '../services/bullmq.service';

/**
 * 🏥 헬스체크 컨트롤러
 * 
 * BullMQ 서비스의 상태를 모니터링하는 헬스체크 기능을 제공합니다.
 * 다양한 컴포넌트의 상태를 확인하고 시스템 메트릭을 수집합니다.
 * 
 * 주요 기능:
 * - 전체 서비스 헬스체크
 * - 개별 큐/작업/채널/예약 상태 확인
 * - 시스템 메트릭 수집
 * - 연결 테스트 및 병목 지점 식별
 * 
 * API 엔드포인트:
 * - GET /health - 전체 헬스체크
 * - GET /health/services - 서비스별 상태
 * - GET /health/queue/:queueName - 큐 상태
 * - GET /health/job/:jobId - 작업 상태
 * - GET /health/channel/:channelId - 채널 상태
 * - GET /health/reservation/:reservationId - 예약 상태
 */
@Controller('health')
export class HealthController {
  constructor(
    private readonly healthService: HealthService,
    private readonly bullMQService: BullMQService,
  ) {}

  /**
   * 전체 서비스 헬스체크
   */
  @Get()
  async getHealth() {
    return this.healthService.getHealth();
  }

  /**
   * 개별 서비스들 헬스체크
   */
  @Get('services')
  async getServicesHealth() {
    return this.healthService.getServicesHealth();
  }

  @Get('queue/:queueName')
  async getQueueHealth(@Param('queueName') queueName: string) {
    try {
      return await this.bullMQService.getQueueStatus(queueName);
    } catch (error) {
      return { status: 'unhealthy', error: (error as Error).message };
    }
  }

  @Get('job/:jobId')
  async getJobHealth(@Param('jobId') jobId: string) {
    try {
      return await this.bullMQService.getJobStatus(jobId);
    } catch (error) {
      return { status: 'unhealthy', error: (error as Error).message };
    }
  }

  @Get('channel/:channelId')
  async getChannelHealth(@Param('channelId') channelId: string) {
    try {
      return await this.bullMQService.getChannelStatus(channelId);
    } catch (error) {
      return { status: 'unhealthy', error: (error as Error).message };
    }
  }

  @Get('reservation/:reservationId')
  async getReservationHealth(@Param('reservationId') reservationId: string) {
    try {
      return await this.bullMQService.getReservationStatus(reservationId);
    } catch (error) {
      return { status: 'unhealthy', error: (error as Error).message };
    }
  }

  @Post('test/queue/:queueName')
  async testQueue(@Param('queueName') queueName: string) {
    try {
      return await this.bullMQService.testQueue(queueName);
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  @Post('test/job/:jobId')
  async testJob(@Param('jobId') jobId: string) {
    try {
      return await this.bullMQService.testJob(jobId);
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  @Post('test/channel/:channelId')
  async testChannel(@Param('channelId') channelId: string) {
    try {
      return await this.bullMQService.testChannel(channelId);
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  @Post('test/reservation/:reservationId')
  async testReservation(@Param('reservationId') reservationId: string) {
    try {
      return await this.bullMQService.testReservation(reservationId);
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  @Get('metrics')
  async getSystemMetrics() {
    try {
      return await this.bullMQService.getSystemMetrics();
    } catch (error) {
      return { error: (error as Error).message };
    }
  }

  @Get('history')
  async getHealthHistory(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    try {
      return await this.bullMQService.getHealthHistory(startDate, endDate);
    } catch (error) {
      return { error: (error as Error).message };
    }
  }
}
