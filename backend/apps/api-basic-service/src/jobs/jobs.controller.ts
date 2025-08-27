import { Controller, Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { JobsService } from './jobs.service';
import { Job, JobLog, JobOutput } from '../entities';
import { JobType, JobStatus, OverlayPolicy } from '../enums/job.enum';

@ApiTags('jobs')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '새 작업 생성',
    description: '새로운 작업을 생성합니다.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        partnerId: { type: 'string', format: 'uuid' },
        cameraId: { type: 'string', format: 'uuid' },
        intakeSource: { type: 'string', default: 'PIXELLOT_LIKE' },
        intakeRequestId: { type: 'string' },
        intakeSchemaVer: { type: 'string' },
        intakePayload: { type: 'object' },
        type: { type: 'string', enum: Object.values(JobType) },
        priority: { type: 'number', default: 100 },
        scheduledAt: { type: 'string', format: 'date-time' },
        overlay: { type: 'string', enum: Object.values(OverlayPolicy), default: 'auto' },
        overlayUrl: { type: 'string' },
        overlayMeta: { type: 'object' },
        sourceUrl: { type: 'string' },
        targetClusterHint: { type: 'string' },
        outputProfile: { type: 'string' },
        createdBy: { type: 'string', format: 'uuid' },
      },
      required: ['intakePayload', 'type'],
    },
  })
  @ApiResponse({ status: 201, description: '작업 생성 성공', type: Job })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  async createJob(@Body() createJobDto: any): Promise<Job> {
    return this.jobsService.createJob(createJobDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '작업 목록 조회',
    description: '작업 목록을 페이지네이션과 함께 조회합니다.',
  })
  @ApiQuery({ name: 'page', required: false, type: 'number', description: '페이지 번호 (기본값: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: 'number', description: '페이지 크기 (기본값: 10)' })
  @ApiQuery({ name: 'status', required: false, enum: JobStatus, description: '작업 상태 필터' })
  @ApiQuery({ name: 'partnerId', required: false, type: 'string', description: '파트너 ID 필터' })
  @ApiQuery({ name: 'cameraId', required: false, type: 'string', description: '카메라 ID 필터' })
  @ApiResponse({ status: 200, description: '작업 목록 조회 성공' })
  async findAllJobs(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('status') status?: JobStatus,
    @Query('partnerId') partnerId?: string,
    @Query('cameraId') cameraId?: string,
  ) {
    return this.jobsService.findAllJobs(page, limit, status, partnerId, cameraId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '작업 상세 조회',
    description: '특정 작업의 상세 정보를 조회합니다.',
  })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업 상세 조회 성공', type: Job })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async findJobById(@Param('id') id: string): Promise<Job> {
    return this.jobsService.findJobById(id);
  }

  @Put(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '작업 상태 업데이트',
    description: '작업의 상태를 업데이트합니다.',
  })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: Object.values(JobStatus) },
        startedAt: { type: 'string', format: 'date-time' },
        endedAt: { type: 'string', format: 'date-time' },
      },
      required: ['status'],
    },
  })
  @ApiResponse({ status: 200, description: '상태 업데이트 성공', type: Job })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async updateJobStatus(
    @Param('id') id: string,
    @Body() updateData: { status: JobStatus; startedAt?: Date; endedAt?: Date },
  ): Promise<Job> {
    return this.jobsService.updateJobStatus(id, updateData.status, updateData.startedAt, updateData.endedAt);
  }

  @Post(':id/logs')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '작업 로그 추가',
    description: '작업에 새로운 로그를 추가합니다.',
  })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        level: { type: 'string', default: 'info' },
        fromService: { type: 'string' },
        code: { type: 'string' },
        message: { type: 'string' },
        context: { type: 'object' },
      },
      required: ['level'],
    },
  })
  @ApiResponse({ status: 201, description: '로그 추가 성공', type: JobLog })
  async addJobLog(
    @Param('id') jobId: string,
    @Body() logData: any,
  ): Promise<JobLog> {
    return this.jobsService.addJobLog(jobId, logData);
  }

  @Post(':id/outputs')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '작업 출력 추가',
    description: '작업에 새로운 출력을 추가합니다.',
  })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        kind: { type: 'string' },
        uri: { type: 'string' },
        meta: { type: 'object' },
      },
      required: ['kind', 'uri'],
    },
  })
  @ApiResponse({ status: 201, description: '출력 추가 성공', type: JobOutput })
  async addJobOutput(
    @Param('id') jobId: string,
    @Body() outputData: any,
  ): Promise<JobOutput> {
    return this.jobsService.addJobOutput(jobId, outputData);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: '작업 삭제',
    description: '작업을 논리적으로 삭제합니다.',
  })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 204, description: '작업 삭제 성공' })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async deleteJob(@Param('id') id: string): Promise<void> {
    return this.jobsService.deleteJob(id);
  }

  @Get('status/:status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '상태별 작업 조회',
    description: '특정 상태의 작업들을 조회합니다.',
  })
  @ApiParam({ name: 'status', enum: JobStatus, description: '작업 상태' })
  @ApiResponse({ status: 200, description: '상태별 작업 조회 성공', type: [Job] })
  async getJobsByStatus(@Param('status') status: JobStatus): Promise<Job[]> {
    return this.jobsService.getJobsByStatus(status);
  }

  @Get('pending')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '대기 중인 작업 조회',
    description: '대기 중인 작업들을 조회합니다.',
  })
  @ApiResponse({ status: 200, description: '대기 중인 작업 조회 성공', type: [Job] })
  async getPendingJobs(): Promise<Job[]> {
    return this.jobsService.getPendingJobs();
  }

  @Get('running')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '실행 중인 작업 조회',
    description: '실행 중인 작업들을 조회합니다.',
  })
  @ApiResponse({ status: 200, description: '실행 중인 작업 조회 성공', type: [Job] })
  async getRunningJobs(): Promise<Job[]> {
    return this.jobsService.getRunningJobs();
  }
}
