import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpStatus,
  HttpCode,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { 
  JwtAuthGuard,
  ApiKeyGuard,
  ResponseUtil,
  RateLimit,
  RateLimitOptions,
  CurrentUser,
  UserPayload,
  normOffset,
  normLimit
} from '@libs/common';
import { QueueSettingsService } from '../services/queue-settings.service';
import { JobMetadataService } from '../services/job-metadata.service';
import { QueueStatisticsService } from '../services/queue-statistics.service';

@ApiTags('Queue Management')
@Controller('api/v1/queue-management')
@UseGuards(ApiKeyGuard)
@ApiBearerAuth('JWT-auth')
export class QueueManagementController {
  constructor(
    private readonly queueSettingsService: QueueSettingsService,
    private readonly jobMetadataService: JobMetadataService,
    private readonly queueStatisticsService: QueueStatisticsService,
  ) {}

  // =====================================================================
  // Queue Settings Management
  // =====================================================================

  @Get('settings')
  @ApiOperation({ summary: '모든 큐 설정 조회' })
  @ApiResponse({ status: 200, description: '큐 설정 목록 조회 성공' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getAllQueueSettings() {
    const settings = await this.queueSettingsService.findAllActive();
    return ResponseUtil.success(settings, '큐 설정 목록을 성공적으로 조회했습니다.');
  }

  @Get('settings/:queueName')
  @ApiOperation({ summary: '특정 큐 설정 조회' })
  @ApiResponse({ status: 200, description: '큐 설정 조회 성공' })
  @ApiParam({ name: 'queueName', description: '큐 이름' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getQueueSettings(@Param('queueName') queueName: string) {
    const settings = await this.queueSettingsService.findByQueueName(queueName);
    return ResponseUtil.success(settings, '큐 설정을 성공적으로 조회했습니다.');
  }

  @Put('settings/:queueName')
  @ApiOperation({ summary: '큐 설정 업데이트' })
  @ApiResponse({ status: 200, description: '큐 설정 업데이트 성공' })
  @ApiParam({ name: 'queueName', description: '큐 이름' })
  @RateLimit(RateLimitOptions.STRICT)
  async updateQueueSettings(
    @Param('queueName') queueName: string,
    @Body() settingsData: any,
  ) {
    const settings = await this.queueSettingsService.upsert(queueName, settingsData);
    return ResponseUtil.success(settings, '큐 설정을 성공적으로 업데이트했습니다.');
  }

  @Delete('settings/:queueName')
  @ApiOperation({ summary: '큐 설정 삭제' })
  @ApiResponse({ status: 200, description: '큐 설정 삭제 성공' })
  @ApiParam({ name: 'queueName', description: '큐 이름' })
  @RateLimit(RateLimitOptions.STRICT)
  async deleteQueueSettings(@Param('queueName') queueName: string) {
    await this.queueSettingsService.delete(queueName);
    return ResponseUtil.success(null, '큐 설정을 성공적으로 삭제했습니다.');
  }

  // =====================================================================
  // Job Metadata Management
  // =====================================================================

  @Get('jobs/:jobId')
  @ApiOperation({ summary: '작업 메타데이터 조회' })
  @ApiResponse({ status: 200, description: '작업 메타데이터 조회 성공' })
  @ApiParam({ name: 'jobId', description: '작업 ID' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getJobMetadata(@Param('jobId') jobId: string) {
    const metadata = await this.jobMetadataService.findByJobId(jobId);
    return ResponseUtil.success(metadata, '작업 메타데이터를 성공적으로 조회했습니다.');
  }

  @Get('jobs/reservation/:reservationId')
  @ApiOperation({ summary: '예약별 작업 메타데이터 조회' })
  @ApiResponse({ status: 200, description: '작업 메타데이터 조회 성공' })
  @ApiParam({ name: 'reservationId', description: '예약 ID' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getJobMetadataByReservation(@Param('reservationId') reservationId: string) {
    const metadata = await this.jobMetadataService.findByReservationId(reservationId);
    return ResponseUtil.success(metadata, '예약별 작업 메타데이터를 성공적으로 조회했습니다.');
  }

  @Get('jobs/queue/:queueName')
  @ApiOperation({ summary: '큐별 작업 목록 조회' })
  @ApiResponse({ status: 200, description: '작업 목록 조회 성공' })
  @ApiParam({ name: 'queueName', description: '큐 이름' })
  @ApiQuery({ name: 'limit', required: false, description: '조회 개수 제한' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getJobsByQueue(
    @Param('queueName') queueName: string,
    @Query('limit') limit?: number,
  ) {
    const jobs = await this.jobMetadataService.findByQueueName(queueName, limit || 100);
    return ResponseUtil.success(jobs, '큐별 작업 목록을 성공적으로 조회했습니다.');
  }

  @Put('jobs/:jobId/progress')
  @ApiOperation({ summary: '작업 진행률 업데이트' })
  @ApiResponse({ status: 200, description: '작업 진행률 업데이트 성공' })
  @ApiParam({ name: 'jobId', description: '작업 ID' })
  @RateLimit(RateLimitOptions.STANDARD)
  async updateJobProgress(
    @Param('jobId') jobId: string,
    @Body() body: { progress: number },
  ) {
    const metadata = await this.jobMetadataService.updateProgress(jobId, body.progress);
    return ResponseUtil.success(metadata, '작업 진행률을 성공적으로 업데이트했습니다.');
  }

  @Get('jobs/statistics')
  @ApiOperation({ summary: '작업 통계 조회' })
  @ApiResponse({ status: 200, description: '작업 통계 조회 성공' })
  @ApiQuery({ name: 'queueName', required: false, description: '큐 이름 (선택사항)' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getJobStatistics(@Query('queueName') queueName?: string) {
    const statistics = await this.jobMetadataService.getJobStatistics(queueName);
    return ResponseUtil.success(statistics, '작업 통계를 성공적으로 조회했습니다.');
  }

  // =====================================================================
  // Queue Statistics Management
  // =====================================================================

  @Get('statistics/:queueName')
  @ApiOperation({ summary: '큐별 통계 조회' })
  @ApiResponse({ status: 200, description: '큐 통계 조회 성공' })
  @ApiParam({ name: 'queueName', description: '큐 이름' })
  @ApiQuery({ name: 'days', required: false, description: '조회 기간 (일)' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getQueueStatistics(
    @Param('queueName') queueName: string,
    @Query('days') days?: number,
  ) {
    const statistics = await this.queueStatisticsService.getQueueStats(queueName, days || 7);
    return ResponseUtil.success(statistics, '큐 통계를 성공적으로 조회했습니다.');
  }

  @Get('statistics')
  @ApiOperation({ summary: '모든 큐 통계 조회' })
  @ApiResponse({ status: 200, description: '전체 큐 통계 조회 성공' })
  @ApiQuery({ name: 'days', required: false, description: '조회 기간 (일)' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getAllQueueStatistics(@Query('days') days?: number) {
    const statistics = await this.queueStatisticsService.getAllQueueStats(days || 7);
    return ResponseUtil.success(statistics, '전체 큐 통계를 성공적으로 조회했습니다.');
  }

  @Get('statistics/:queueName/performance')
  @ApiOperation({ summary: '큐 성능 요약 조회' })
  @ApiResponse({ status: 200, description: '큐 성능 요약 조회 성공' })
  @ApiParam({ name: 'queueName', description: '큐 이름' })
  @ApiQuery({ name: 'days', required: false, description: '조회 기간 (일)' })
  @RateLimit(RateLimitOptions.STANDARD)
  async getQueuePerformanceSummary(
    @Param('queueName') queueName: string,
    @Query('days') days?: number,
  ) {
    const performance = await this.queueStatisticsService.getQueuePerformanceSummary(queueName, days || 7);
    return ResponseUtil.success(performance, '큐 성능 요약을 성공적으로 조회했습니다.');
  }

  @Post('statistics/cleanup')
  @ApiOperation({ summary: '오래된 통계 데이터 정리' })
  @ApiResponse({ status: 200, description: '통계 데이터 정리 성공' })
  @ApiQuery({ name: 'daysToKeep', required: false, description: '보관 기간 (일)' })
  @RateLimit(RateLimitOptions.STRICT)
  async cleanupOldStatistics(@Query('daysToKeep') daysToKeep?: number) {
    const deletedCount = await this.queueStatisticsService.cleanupOldStats(daysToKeep || 90);
    return ResponseUtil.success(
      { deletedCount },
      `${deletedCount}개의 오래된 통계 데이터를 정리했습니다.`
    );
  }
}
