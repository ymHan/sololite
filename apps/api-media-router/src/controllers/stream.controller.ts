import { Controller, Get, Post, Put, Delete, Body, Param, Query, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { StreamService } from '../services/stream.service';
import { CreateStreamDto, UpdateStreamDto, StreamQueryDto } from '../dto/stream.dto';

@ApiTags('Stream Management')
@Controller('streams')
export class StreamController {
  private readonly logger = new Logger(StreamController.name);

  constructor(private readonly streamService: StreamService) {}

  @Post()
  @ApiOperation({ summary: '스트림 생성' })
  @ApiResponse({ status: 201, description: '스트림이 성공적으로 생성됨' })
  async createStream(@Body() createStreamDto: CreateStreamDto) {
    try {
      this.logger.log('Creating new stream');
      const stream = await this.streamService.createStream(createStreamDto);
      return {
        success: true,
        message: 'Stream created successfully',
        data: stream,
      };
    } catch (error) {
      this.logger.error('Failed to create stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create stream',
      };
    }
  }

  @Get()
  @ApiOperation({ summary: '스트림 목록 조회' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'status', required: false, description: '스트림 상태' })
  @ApiQuery({ name: 'cameraId', required: false, description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '스트림 목록 조회 성공' })
  async listStreams(@Query() query: StreamQueryDto) {
    try {
      this.logger.log('Listing streams');
      const result = await this.streamService.listStreams(query);
      return {
        success: true,
        message: 'Streams retrieved successfully',
        data: result.streams,
        pagination: result.pagination,
      };
    } catch (error) {
      this.logger.error('Failed to list streams:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list streams',
      };
    }
  }

  @Get(':id')
  @ApiOperation({ summary: '특정 스트림 조회' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 조회 성공' })
  async getStream(@Param('id') id: string) {
    try {
      this.logger.log(`Getting stream: ${id}`);
      const stream = await this.streamService.getStream(id);
      return {
        success: true,
        message: 'Stream retrieved successfully',
        data: stream,
      };
    } catch (error) {
      this.logger.error('Failed to get stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get stream',
      };
    }
  }

  @Put(':id')
  @ApiOperation({ summary: '스트림 수정' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 수정 성공' })
  async updateStream(@Param('id') id: string, @Body() updateStreamDto: UpdateStreamDto) {
    try {
      this.logger.log(`Updating stream: ${id}`);
      const stream = await this.streamService.updateStream(id, updateStreamDto);
      return {
        success: true,
        message: 'Stream updated successfully',
        data: stream,
      };
    } catch (error) {
      this.logger.error('Failed to update stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update stream',
      };
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: '스트림 삭제' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 삭제 성공' })
  async deleteStream(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting stream: ${id}`);
      await this.streamService.deleteStream(id);
      return {
        success: true,
        message: 'Stream deleted successfully',
      };
    } catch (error) {
      this.logger.error('Failed to delete stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete stream',
      };
    }
  }

  @Post(':id/start')
  @ApiOperation({ summary: '스트림 시작' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 시작 성공' })
  async startStream(@Param('id') id: string) {
    try {
      this.logger.log(`Starting stream: ${id}`);
      const stream = await this.streamService.startStream(id);
      return {
        success: true,
        message: 'Stream started successfully',
        data: stream,
      };
    } catch (error) {
      this.logger.error('Failed to start stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to start stream',
      };
    }
  }

  @Post(':id/stop')
  @ApiOperation({ summary: '스트림 중지' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 중지 성공' })
  async stopStream(@Param('id') id: string) {
    try {
      this.logger.log(`Stopping stream: ${id}`);
      const stream = await this.streamService.stopStream(id);
      return {
        success: true,
        message: 'Stream stopped successfully',
        data: stream,
      };
    } catch (error) {
      this.logger.error('Failed to stop stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to stop stream',
      };
    }
  }

  @Get(':id/status')
  @ApiOperation({ summary: '스트림 상태 조회' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 상태 조회 성공' })
  async getStreamStatus(@Param('id') id: string) {
    try {
      this.logger.log(`Getting stream status: ${id}`);
      const status = await this.streamService.getStreamStatus(id);
      return {
        success: true,
        message: 'Stream status retrieved successfully',
        data: status,
      };
    } catch (error) {
      this.logger.error('Failed to get stream status:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get stream status',
      };
    }
  }

  @Get(':id/metrics')
  @ApiOperation({ summary: '스트림 메트릭 조회' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiQuery({ name: 'period', required: false, description: '조회 기간 (1h, 24h, 7d)' })
  @ApiResponse({ status: 200, description: '스트림 메트릭 조회 성공' })
  async getStreamMetrics(@Param('id') id: string, @Query('period') period?: string) {
    try {
      this.logger.log(`Getting stream metrics: ${id}`);
      const metrics = await this.streamService.getStreamMetrics(id, period);
      return {
        success: true,
        message: 'Stream metrics retrieved successfully',
        data: metrics,
      };
    } catch (error) {
      this.logger.error('Failed to get stream metrics:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get stream metrics',
      };
    }
  }
}
