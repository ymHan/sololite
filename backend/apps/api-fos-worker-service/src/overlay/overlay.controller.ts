/**
 * 오버레이 컨트롤러
 * 
 * 오버레이 작업 관리 API 엔드포인트
 * - 작업 제출/조회/취소
 * - 큐 상태 및 백프레셔 모니터링
 * - 작업 진행률 추적
 */

import { Controller, Get, Post, Put, Delete, Param, Body, Query, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { OverlayService } from './overlay.service';
import { 
  OverlayJobRequestDto, 
  OverlayJobResponseDto, 
  OverlayJobStatusUpdateDto 
} from '../common/dto/overlay-job.dto';

@ApiTags('Overlay')
@Controller('api/overlay')
export class OverlayController {
  constructor(private readonly overlayService: OverlayService) {}

  @Get('health')
  @ApiOperation({ summary: '오버레이 서비스 헬스 체크' })
  @ApiResponse({ status: 200, description: '서비스 정상 동작' })
  async getHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'Overlay',
    };
  }

  @Post('jobs')
  @ApiOperation({ summary: '새로운 오버레이 작업 제출' })
  @ApiBody({ type: OverlayJobRequestDto })
  @ApiResponse({ status: 201, description: '작업 제출 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 503, description: '서비스 과부하' })
  async submitJob(@Body() request: OverlayJobRequestDto) {
    try {
      const response = await this.overlayService.submitJob(request);
      
      return {
        success: true,
        job: response,
        message: 'Job submitted successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to submit job',
      };
    }
  }

  @Get('jobs')
  @ApiOperation({ summary: '모든 오버레이 작업 목록 조회' })
  @ApiResponse({ status: 200, description: '작업 목록 반환' })
  async getAllJobs() {
    const jobs = this.overlayService.getAllJobs();
    
    return {
      success: true,
      jobs: jobs.map(job => ({
        id: job.id,
        status: job.status,
        createdAt: job.createdAt,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
        progress: job.progress,
        processedFrames: job.processedFrames,
        processingFps: job.processingFps,
        errorMessage: job.errorMessage,
      })),
      count: jobs.length,
    };
  }

  @Get('jobs/:id')
  @ApiOperation({ summary: '특정 오버레이 작업 정보 조회' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업 정보 반환' })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async getJob(@Param('id') id: string) {
    const job = this.overlayService.getJob(id);
    
    if (!job) {
      return {
        success: false,
        error: 'Job not found',
        message: `Job with ID ${id} not found`,
      };
    }

    return {
      success: true,
      job: {
        id: job.id,
        status: job.status,
        createdAt: job.createdAt,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
        progress: job.progress,
        processedFrames: job.processedFrames,
        processingFps: job.processingFps,
        errorMessage: job.errorMessage,
        request: job.request,
        metadata: job.metadata,
      },
    };
  }

  @Put('jobs/:id/status')
  @ApiOperation({ summary: '작업 상태 업데이트' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiBody({ type: OverlayJobStatusUpdateDto })
  @ApiResponse({ status: 200, description: '상태 업데이트 성공' })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async updateJobStatus(
    @Param('id') id: string,
    @Body() update: OverlayJobStatusUpdateDto
  ) {
    try {
      const success = await this.overlayService.updateJobStatus(id, update);
      
      if (success) {
        return {
          success: true,
          message: `Job ${id} status updated successfully`,
          jobId: id,
        };
      } else {
        return {
          success: false,
          error: 'Job not found',
          message: `Job with ID ${id} not found`,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to update job ${id} status`,
      };
    }
  }

  @Delete('jobs/:id')
  @ApiOperation({ summary: '오버레이 작업 취소' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업 취소 성공' })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async cancelJob(@Param('id') id: string) {
    try {
      const success = await this.overlayService.cancelJob(id);
      
      if (success) {
        return {
          success: true,
          message: `Job ${id} cancelled successfully`,
          jobId: id,
        };
      } else {
        return {
          success: false,
          error: 'Job not found',
          message: `Job with ID ${id} not found`,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to cancel job ${id}`,
      };
    }
  }

  @Get('queue/status')
  @ApiOperation({ summary: '작업 큐 상태 조회' })
  @ApiResponse({ status: 200, description: '큐 상태 정보 반환' })
  async getQueueStatus() {
    const status = this.overlayService.getQueueStatus();
    
    return {
      success: true,
      status,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('queue/backpressure')
  @ApiOperation({ summary: '백프레셔 상태 조회' })
  @ApiResponse({ status: 200, description: '백프레셔 정보 반환' })
  async getBackpressureStatus() {
    const status = this.overlayService.getQueueStatus();
    
    const backpressureLevel = status.queueBackpressure < 0.5 ? 'low' :
                             status.queueBackpressure < 0.8 ? 'medium' : 'high';
    
    return {
      success: true,
      backpressure: {
        level: backpressureLevel,
        value: status.queueBackpressure,
        threshold: 0.8,
        availableSlots: status.availableSlots,
        maxConcurrentJobs: status.maxConcurrentJobs,
      },
      timestamp: new Date().toISOString(),
    };
  }

  @Get('stats')
  @ApiOperation({ summary: '오버레이 서비스 통계 조회' })
  @ApiResponse({ status: 200, description: '서비스 통계 반환' })
  async getServiceStats() {
    const stats = this.overlayService.getServiceStats();
    
    return {
      success: true,
      stats,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('metrics')
  @ApiOperation({ summary: '오버레이 작업 메트릭 조회' })
  @ApiResponse({ status: 200, description: '작업 메트릭 반환' })
  async getJobMetrics() {
    const jobs = this.overlayService.getAllJobs();
    const status = this.overlayService.getQueueStatus();
    
    const metrics = {
      totalJobs: status.totalJobs,
      pendingJobs: status.pendingJobs,
      processingJobs: status.processingJobs,
      completedJobs: status.completedJobs,
      failedJobs: status.failedJobs,
      successRate: status.totalJobs > 0 ? 
        (status.completedJobs / status.totalJobs) * 100 : 0,
      averageProgress: jobs.length > 0 ? 
        jobs.reduce((sum, job) => sum + job.progress, 0) / jobs.length : 0,
      queueUtilization: status.maxConcurrentJobs > 0 ? 
        (status.processingJobs / status.maxConcurrentJobs) * 100 : 0,
    };

    return {
      success: true,
      metrics,
      timestamp: new Date().toISOString(),
    };
  }
}
