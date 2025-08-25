import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ClientGrpc } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { GRPC_QUEUE } from '@libs/grpc/tokens';

@ApiTags('queue')
@Controller('queue')
export class QueueController {
  private queueService: any;

  constructor(
    @Inject(GRPC_QUEUE) private readonly queueClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.queueService = this.queueClient.getService<any>('QueueService');
  }

  @Post('jobs')
  @ApiOperation({ summary: '작업 생성', description: '새로운 작업을 큐에 추가합니다.' })
  @ApiResponse({ status: 201, description: '작업이 성공적으로 생성되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async createJob(@Body() createJobDto: any) {
    return this.queueService.createJob(createJobDto);
  }

  @Get('jobs/:id')
  @ApiOperation({ summary: '작업 조회', description: 'ID로 작업을 조회합니다.' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업 정보를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getJob(@Param('id') id: string) {
    return this.queueService.getJob({ id });
  }

  @Get('jobs')
  @ApiOperation({ summary: '작업 목록 조회', description: '작업 목록을 조회합니다.' })
  @ApiQuery({ name: 'page', description: '페이지 번호', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', description: '페이지 크기', required: false, type: Number })
  @ApiQuery({ name: 'status', description: '작업 상태', required: false })
  @ApiQuery({ name: 'type', description: '작업 타입', required: false })
  @ApiBearerAuth('JWT-auth')
  async listJobs(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 10,
    @Query('status') status?: string,
    @Query('type') type?: string,
  ) {
    return this.queueService.listJobs({ page, pageSize, status, type });
  }

  @Put('jobs/:id')
  @ApiOperation({ summary: '작업 수정', description: '작업 정보를 수정합니다.' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업이 성공적으로 수정되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async updateJob(@Param('id') id: string, @Body() updateJobDto: any) {
    return this.queueService.updateJob({ id, ...updateJobDto });
  }

  @Delete('jobs/:id')
  @ApiOperation({ summary: '작업 삭제', description: '작업을 삭제합니다.' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업이 성공적으로 삭제되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async deleteJob(@Param('id') id: string) {
    return this.queueService.deleteJob({ id });
  }

  @Post('jobs/:id/cancel')
  @ApiOperation({ summary: '작업 취소', description: '진행 중인 작업을 취소합니다.' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업이 성공적으로 취소되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async cancelJob(@Param('id') id: string) {
    return this.queueService.cancelJob({ id });
  }

  @Post('jobs/:id/retry')
  @ApiOperation({ summary: '작업 재시도', description: '실패한 작업을 재시도합니다.' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업 재시도가 시작되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async retryJob(@Param('id') id: string) {
    return this.queueService.retryJob({ id });
  }

  @Get('jobs/:id/status')
  @ApiOperation({ summary: '작업 상태 조회', description: '작업의 현재 상태를 조회합니다.' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업 상태를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getJobStatus(@Param('id') id: string) {
    return this.queueService.getJobStatus({ id });
  }

  @Get('jobs/:id/logs')
  @ApiOperation({ summary: '작업 로그 조회', description: '작업의 실행 로그를 조회합니다.' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @ApiQuery({ name: 'lines', description: '로그 라인 수', required: false, type: Number })
  @ApiBearerAuth('JWT-auth')
  async getJobLogs(
    @Param('id') id: string,
    @Query('lines') lines: number = 100,
  ) {
    return this.queueService.getJobLogs({ id, lines });
  }

  @Get('stats')
  @ApiOperation({ summary: '큐 통계', description: '큐의 현재 상태와 통계를 조회합니다.' })
  @ApiResponse({ status: 200, description: '큐 통계를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getQueueStats() {
    return this.queueService.getQueueStats({});
  }

  @Get('workers')
  @ApiOperation({ summary: '워커 목록', description: '활성 워커 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: '워커 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async listWorkers() {
    return this.queueService.listWorkers({});
  }

  @Post('workers/:id/pause')
  @ApiOperation({ summary: '워커 일시정지', description: '워커를 일시정지합니다.' })
  @ApiParam({ name: 'id', description: '워커 ID' })
  @ApiResponse({ status: 200, description: '워커가 일시정지되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async pauseWorker(@Param('id') id: string) {
    return this.queueService.pauseWorker({ id });
  }

  @Post('workers/:id/resume')
  @ApiOperation({ summary: '워커 재시작', description: '일시정지된 워커를 재시작합니다.' })
  @ApiParam({ name: 'id', description: '워커 ID' })
  @ApiResponse({ status: 200, description: '워커가 재시작되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async resumeWorker(@Param('id') id: string) {
    return this.queueService.resumeWorker({ id });
  }

  @Get('types')
  @ApiOperation({ summary: '작업 타입 목록', description: '지원되는 작업 타입을 조회합니다.' })
  @ApiResponse({ status: 200, description: '작업 타입 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getJobTypes() {
    return this.queueService.getJobTypes({});
  }
}
