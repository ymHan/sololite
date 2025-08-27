import { Controller, Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { VideosService } from './videos.service';
import { Video } from '../entities';
import { VideoStatus } from '../enums/media.enum';

@ApiTags('videos')
@Controller('videos')
export class VideosController {
  constructor(private readonly videosService: VideosService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '새 비디오 생성',
    description: '새로운 비디오를 생성합니다.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        partnerId: { type: 'string', format: 'uuid', description: '파트너 ID' },
        channelKey: { type: 'string', description: '채널 키' },
        cameraId: { type: 'string', format: 'uuid', description: '카메라 ID' },
        filePath: { type: 'string', description: '파일 경로' },
        fileName: { type: 'string', description: '파일 이름' },
        format: { type: 'string', description: '파일 포맷' },
        durationSeconds: { type: 'number', description: '재생 시간(초)' },
        resolution: { type: 'string', description: '해상도' },
        createdBy: { type: 'string', format: 'uuid', description: '생성자 ID' },
      },
      required: ['partnerId', 'filePath'],
    },
  })
  @ApiResponse({ status: 201, description: '비디오 생성 성공', type: Video })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  async createVideo(@Body() createVideoDto: any): Promise<Video> {
    return this.videosService.createVideo(createVideoDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '비디오 목록 조회',
    description: '비디오 목록을 페이지네이션과 함께 조회합니다.',
  })
  @ApiQuery({ name: 'page', required: false, type: 'number', description: '페이지 번호 (기본값: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: 'number', description: '페이지 크기 (기본값: 10)' })
  @ApiQuery({ name: 'status', required: false, enum: VideoStatus, description: '비디오 상태 필터' })
  @ApiQuery({ name: 'partnerId', required: false, type: 'string', description: '파트너 ID 필터' })
  @ApiQuery({ name: 'channelKey', required: false, type: 'string', description: '채널 키 필터' })
  @ApiQuery({ name: 'cameraId', required: false, type: 'string', description: '카메라 ID 필터' })
  @ApiResponse({ status: 200, description: '비디오 목록 조회 성공' })
  async findAllVideos(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('status') status?: VideoStatus,
    @Query('partnerId') partnerId?: string,
    @Query('channelKey') channelKey?: string,
    @Query('cameraId') cameraId?: string,
  ) {
    return this.videosService.findAllVideos(page, limit, status, partnerId, channelKey, cameraId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '비디오 상세 조회',
    description: '특정 비디오의 상세 정보를 조회합니다.',
  })
  @ApiParam({ name: 'id', description: '비디오 ID' })
  @ApiResponse({ status: 200, description: '비디오 상세 조회 성공', type: Video })
  @ApiResponse({ status: 404, description: '비디오를 찾을 수 없음' })
  async findVideoById(@Param('id') id: string): Promise<Video> {
    return this.videosService.findVideoById(id);
  }

  @Put(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '비디오 상태 업데이트',
    description: '비디오의 상태를 업데이트합니다.',
  })
  @ApiParam({ name: 'id', description: '비디오 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: Object.values(VideoStatus) },
        updatedBy: { type: 'string', format: 'uuid' },
      },
      required: ['status'],
    },
  })
  @ApiResponse({ status: 200, description: '상태 업데이트 성공', type: Video })
  @ApiResponse({ status: 404, description: '비디오를 찾을 수 없음' })
  async updateVideoStatus(
    @Param('id') id: string,
    @Body() updateData: { status: VideoStatus; updatedBy?: string },
  ): Promise<Video> {
    return this.videosService.updateVideoStatus(id, updateData.status, updateData.updatedBy);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '비디오 정보 업데이트',
    description: '비디오의 정보를 업데이트합니다.',
  })
  @ApiParam({ name: 'id', description: '비디오 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        format: { type: 'string' },
        durationSeconds: { type: 'number' },
        resolution: { type: 'string' },
        updatedBy: { type: 'string', format: 'uuid' },
      },
    },
  })
  @ApiResponse({ status: 200, description: '비디오 업데이트 성공', type: Video })
  @ApiResponse({ status: 404, description: '비디오를 찾을 수 없음' })
  async updateVideo(
    @Param('id') id: string,
    @Body() updateVideoDto: any,
  ): Promise<Video> {
    return this.videosService.updateVideo(id, updateVideoDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: '비디오 삭제',
    description: '비디오를 논리적으로 삭제합니다.',
  })
  @ApiParam({ name: 'id', description: '비디오 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        deletedBy: { type: 'string', format: 'uuid' },
      },
    },
  })
  @ApiResponse({ status: 204, description: '비디오 삭제 성공' })
  @ApiResponse({ status: 404, description: '비디오를 찾을 수 없음' })
  async deleteVideo(
    @Param('id') id: string,
    @Body() deleteData: { deletedBy?: string },
  ): Promise<void> {
    return this.videosService.deleteVideo(id, deleteData.deletedBy);
  }

  @Get('status/:status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '상태별 비디오 조회',
    description: '특정 상태의 비디오들을 조회합니다.',
  })
  @ApiParam({ name: 'status', enum: VideoStatus, description: '비디오 상태' })
  @ApiResponse({ status: 200, description: '상태별 비디오 조회 성공', type: [Video] })
  async getVideosByStatus(@Param('status') status: VideoStatus): Promise<Video[]> {
    return this.videosService.getVideosByStatus(status);
  }

  @Get('partner/:partnerId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '파트너별 비디오 조회',
    description: '특정 파트너의 비디오들을 조회합니다.',
  })
  @ApiParam({ name: 'partnerId', description: '파트너 ID' })
  @ApiResponse({ status: 200, description: '파트너별 비디오 조회 성공', type: [Video] })
  async getVideosByPartner(@Param('partnerId') partnerId: string): Promise<Video[]> {
    return this.videosService.getVideosByPartner(partnerId);
  }

  @Get('channel/:channelKey')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '채널별 비디오 조회',
    description: '특정 채널의 비디오들을 조회합니다.',
  })
  @ApiParam({ name: 'channelKey', description: '채널 키' })
  @ApiResponse({ status: 200, description: '채널별 비디오 조회 성공', type: [Video] })
  async getVideosByChannel(@Param('channelKey') channelKey: string): Promise<Video[]> {
    return this.videosService.getVideosByChannel(channelKey);
  }

  @Get('camera/:cameraId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '카메라별 비디오 조회',
    description: '특정 카메라의 비디오들을 조회합니다.',
  })
  @ApiParam({ name: 'cameraId', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라별 비디오 조회 성공', type: [Video] })
  async getVideosByCamera(@Param('cameraId') cameraId: string): Promise<Video[]> {
    return this.videosService.getVideosByCamera(cameraId);
  }
}
