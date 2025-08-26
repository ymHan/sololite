import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { QueueService } from './queue.service';
import { CreateQueueDto, UpdateQueueDto } from '../dto';
import { Queue, QueueStatus } from '../entities';

@ApiTags('Queue')
@Controller('queue')
export class QueueController {
  constructor(private readonly queueService: QueueService) {}

  @Post()
  @ApiOperation({ summary: '큐 작업 생성' })
  @ApiResponse({ status: 201, description: '큐 작업이 성공적으로 생성되었습니다.' })
  async create(@Body() createQueueDto: CreateQueueDto): Promise<Queue> {
    return this.queueService.create(createQueueDto);
  }

  @Get()
  @ApiOperation({ summary: '모든 큐 작업 조회' })
  @ApiResponse({ status: 200, description: '큐 작업 목록을 성공적으로 조회했습니다.' })
  async findAll(): Promise<Queue[]> {
    return this.queueService.findAll();
  }

  @Get('pending')
  @ApiOperation({ summary: '대기 중인 큐 작업 조회' })
  @ApiQuery({ name: 'limit', required: false, description: '조회할 작업 수 (기본값: 10)' })
  @ApiResponse({ status: 200, description: '대기 중인 큐 작업을 성공적으로 조회했습니다.' })
  async findPendingJobs(@Query('limit') limit?: number): Promise<Queue[]> {
    return this.queueService.findPendingJobs(limit);
  }

  @Get(':id')
  @ApiOperation({ summary: '특정 큐 작업 조회' })
  @ApiResponse({ status: 200, description: '큐 작업을 성공적으로 조회했습니다.' })
  @ApiResponse({ status: 404, description: '큐 작업을 찾을 수 없습니다.' })
  async findOne(@Param('id') id: string): Promise<Queue> {
    return this.queueService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '큐 작업 정보 수정' })
  @ApiResponse({ status: 200, description: '큐 작업 정보가 성공적으로 수정되었습니다.' })
  @ApiResponse({ status: 404, description: '큐 작업을 찾을 수 없습니다.' })
  async update(
    @Param('id') id: string,
    @Body() updateQueueDto: UpdateQueueDto,
  ): Promise<Queue> {
    return this.queueService.update(id, updateQueueDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '큐 작업 삭제 (소프트 삭제)' })
  @ApiResponse({ status: 200, description: '큐 작업이 성공적으로 삭제되었습니다.' })
  @ApiResponse({ status: 404, description: '큐 작업을 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string): Promise<void> {
    return this.queueService.remove(id);
  }

  @Post(':id/start')
  @ApiOperation({ summary: '큐 작업 처리 시작' })
  @ApiResponse({ status: 200, description: '큐 작업 처리가 시작되었습니다.' })
  @ApiResponse({ status: 400, description: '처리 대기 중인 작업만 시작할 수 있습니다.' })
  @ApiResponse({ status: 404, description: '큐 작업을 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async startProcessing(
    @Param('id') id: string,
    @Body() body: { processorId: string },
  ): Promise<Queue> {
    return this.queueService.startProcessing(id, body.processorId);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: '큐 작업 완료' })
  @ApiResponse({ status: 200, description: '큐 작업이 성공적으로 완료되었습니다.' })
  @ApiResponse({ status: 400, description: '처리 중인 작업만 완료할 수 있습니다.' })
  @ApiResponse({ status: 404, description: '큐 작업을 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async completeJob(
    @Param('id') id: string,
    @Body() body: { result: any },
  ): Promise<Queue> {
    return this.queueService.completeJob(id, body.result);
  }

  @Post(':id/fail')
  @ApiOperation({ summary: '큐 작업 실패 처리' })
  @ApiResponse({ status: 200, description: '큐 작업이 실패 처리되었습니다.' })
  @ApiResponse({ status: 400, description: '처리 중인 작업만 실패 처리할 수 있습니다.' })
  @ApiResponse({ status: 404, description: '큐 작업을 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async failJob(
    @Param('id') id: string,
    @Body() body: { errorMessage: string },
  ): Promise<Queue> {
    return this.queueService.failJob(id, body.errorMessage);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: '큐 작업 취소' })
  @ApiResponse({ status: 200, description: '큐 작업이 성공적으로 취소되었습니다.' })
  @ApiResponse({ status: 400, description: '완료되거나 실패한 작업은 취소할 수 없습니다.' })
  @ApiResponse({ status: 404, description: '큐 작업을 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async cancelJob(@Param('id') id: string): Promise<Queue> {
    return this.queueService.cancelJob(id);
  }

  @Post('retry-failed')
  @ApiOperation({ summary: '실패한 큐 작업 재시도' })
  @ApiResponse({ status: 200, description: '실패한 큐 작업들이 재시도 대기 상태로 변경되었습니다.' })
  @HttpCode(HttpStatus.OK)
  async retryFailedJobs(): Promise<{ retryCount: number }> {
    const retryCount = await this.queueService.retryFailedJobs();
    return { retryCount };
  }

  @Post('cleanup')
  @ApiOperation({ summary: '오래된 완료된 큐 작업 정리' })
  @ApiQuery({ name: 'daysOld', required: false, description: '정리할 작업의 일수 (기본값: 30)' })
  @ApiResponse({ status: 200, description: '오래된 완료된 큐 작업들이 정리되었습니다.' })
  @HttpCode(HttpStatus.OK)
  async cleanupOldCompletedJobs(@Query('daysOld') daysOld?: number): Promise<{ deletedCount: number }> {
    const deletedCount = await this.queueService.cleanupOldCompletedJobs(daysOld);
    return { deletedCount };
  }
}
