import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Body, 
  Param, 
  HttpCode,
  HttpStatus 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { FosWorkerService } from './fos-worker.service';
import { 
  FosWorkerRegistrationDto,
  FosWorkerInfo,
  OverlayJobDto,
  OverlayJobResponseDto,
  FosWorkerHealthCheckDto
} from '../common/dto/fos-worker.dto';

@ApiTags('fos-worker')
@Controller('fos-worker')
export class FosWorkerController {
  constructor(private readonly fosWorkerService: FosWorkerService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'FOS Worker 등록' })
  @ApiResponse({ 
    status: 201, 
    description: 'FOS Worker가 성공적으로 등록됨',
    type: FosWorkerInfo 
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  async registerWorker(@Body() registration: FosWorkerRegistrationDto): Promise<FosWorkerInfo> {
    return this.fosWorkerService.registerWorker(registration);
  }

  @Post('unregister/:workerId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'FOS Worker 등록 해제' })
  @ApiParam({ name: 'workerId', description: 'FOS Worker ID' })
  @ApiResponse({ status: 200, description: 'FOS Worker가 성공적으로 등록 해제됨' })
  @ApiResponse({ status: 404, description: 'FOS Worker를 찾을 수 없음' })
  async unregisterWorker(@Param('workerId') workerId: string): Promise<void> {
    return this.fosWorkerService.unregisterWorker(workerId);
  }

  @Post('health-check')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'FOS Worker 헬스 체크 업데이트' })
  @ApiResponse({ status: 200, description: '헬스 체크가 성공적으로 업데이트됨' })
  @ApiResponse({ status: 404, description: 'FOS Worker를 찾을 수 없음' })
  async updateHealthCheck(@Body() healthCheck: FosWorkerHealthCheckDto): Promise<void> {
    return this.fosWorkerService.updateWorkerHealth(healthCheck);
  }

  @Post('jobs/assign')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '오버레이 작업을 FOS Worker에 할당' })
  @ApiResponse({ 
    status: 201, 
    description: '작업이 성공적으로 할당됨',
    type: OverlayJobResponseDto 
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 500, description: '사용 가능한 FOS Worker가 없음' })
  async assignOverlayJob(@Body() job: OverlayJobDto): Promise<OverlayJobResponseDto> {
    return this.fosWorkerService.assignOverlayJob(job);
  }

  @Post('jobs/:jobId/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '오버레이 작업 완료 처리' })
  @ApiParam({ name: 'jobId', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업이 성공적으로 완료됨' })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async completeJob(
    @Param('jobId') jobId: string,
    @Query('workerId') workerId: string
  ): Promise<void> {
    return this.fosWorkerService.completeJob(jobId, workerId);
  }

  @Get('workers')
  @ApiOperation({ summary: '모든 FOS Worker 목록 조회' })
  @ApiResponse({ 
    status: 200, 
    description: 'FOS Worker 목록',
    type: [FosWorkerInfo] 
  })
  async getAllWorkers(): Promise<FosWorkerInfo[]> {
    return this.fosWorkerService.getAllWorkers();
  }

  @Get('workers/:workerId')
  @ApiOperation({ summary: '특정 FOS Worker 정보 조회' })
  @ApiParam({ name: 'workerId', description: 'FOS Worker ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'FOS Worker 정보',
    type: FosWorkerInfo 
  })
  @ApiResponse({ status: 404, description: 'FOS Worker를 찾을 수 없음' })
  async getWorkerStatus(@Param('workerId') workerId: string): Promise<FosWorkerInfo | null> {
    return this.fosWorkerService.getWorkerStatus(workerId);
  }

  @Get('jobs/:jobId')
  @ApiOperation({ summary: '특정 작업 상태 조회' })
  @ApiParam({ name: 'jobId', description: '작업 ID' })
  @ApiResponse({ 
    status: 200, 
    description: '작업 상태 정보',
    type: OverlayJobResponseDto 
  })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async getJobStatus(@Param('jobId') jobId: string): Promise<OverlayJobResponseDto | null> {
    return this.fosWorkerService.getJobStatus(jobId);
  }

  @Get('summary')
  @ApiOperation({ summary: 'FOS Worker 요약 정보 조회' })
  @ApiResponse({ 
    status: 200, 
    description: 'FOS Worker 요약 정보' 
  })
  async getWorkersSummary() {
    return this.fosWorkerService.getWorkersSummary();
  }

  @Get('workers/:workerId/jobs')
  @ApiOperation({ summary: '특정 FOS Worker의 작업 목록 조회' })
  @ApiParam({ name: 'workerId', description: 'FOS Worker ID' })
  @ApiResponse({ status: 200, description: '작업 목록' })
  @ApiResponse({ status: 404, description: 'FOS Worker를 찾을 수 없음' })
  async getWorkerJobs(@Param('workerId') workerId: string) {
    // 실제 구현에서는 해당 워커에 할당된 작업들을 조회
    const worker = await this.fosWorkerService.getWorkerStatus(workerId);
    if (!worker) {
      throw new Error(`FOS Worker ${workerId} not found`);
    }

    return {
      workerId,
      workerName: worker.name,
      currentJobs: worker.currentJobs,
      maxConcurrentJobs: worker.maxConcurrentJobs,
      status: worker.status,
      // 실제 구현에서는 작업 목록을 반환
      jobs: [],
    };
  }

  @Get('analytics')
  @ApiOperation({ summary: 'FOS Worker 분석 정보' })
  @ApiResponse({ status: 200, description: '분석 정보' })
  async getAnalytics() {
    const summary = await this.fosWorkerService.getWorkersSummary();
    const workers = await this.fosWorkerService.getAllWorkers();
    
    // 간단한 분석 정보 계산
    const totalWorkers = summary.total;
    const utilization = totalWorkers > 0 ? 
      ((summary.processing + summary.busy) / totalWorkers) * 100 : 0;
    
    const avgCpuUsage = workers.length > 0 ? 
      workers.reduce((sum, w) => sum + (w.cpuUsage || 0), 0) / workers.length : 0;
    
    const avgMemoryUsage = workers.length > 0 ? 
      workers.reduce((sum, w) => sum + (w.memoryUsage || 0), 0) / workers.length : 0;
    
    return {
      summary,
      metrics: {
        utilization: Math.round(utilization * 100) / 100,
        averageCpuUsage: Math.round(avgCpuUsage * 100) / 100,
        averageMemoryUsage: Math.round(avgMemoryUsage * 100) / 100,
      },
      recommendations: this.generateRecommendations(summary, workers),
    };
  }

  private generateRecommendations(summary: any, workers: any[]) {
    const recommendations = [];
    
    if (summary.busy > summary.idle) {
      recommendations.push('FOS Workers are overloaded. Consider adding more workers or optimizing job distribution.');
    }
    
    if (summary.offline > 0) {
      recommendations.push(`${summary.offline} FOS Workers are offline. Check their health status.`);
    }
    
    if (summary.error > 0) {
      recommendations.push(`${summary.error} FOS Workers are in error state. Investigate and restart if necessary.`);
    }
    
    const highCpuWorkers = workers.filter(w => (w.cpuUsage || 0) > 80);
    if (highCpuWorkers.length > 0) {
      recommendations.push(`${highCpuWorkers.length} workers have high CPU usage (>80%). Consider load balancing.`);
    }
    
    const highMemoryWorkers = workers.filter(w => (w.memoryUsage || 0) > 80);
    if (highMemoryWorkers.length > 0) {
      recommendations.push(`${highMemoryWorkers.length} workers have high memory usage (>80%). Check for memory leaks.`);
    }
    
    return recommendations;
  }
}

