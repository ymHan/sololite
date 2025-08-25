import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiConsumes, ApiBearerAuth } from '@nestjs/swagger';
import { ClientGrpc } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { GRPC_MEDIA } from '@libs/grpc/tokens';

@ApiTags('media')
@Controller('media')
export class MediaController {
  private mediaService: any;

  constructor(
    @Inject(GRPC_MEDIA) private readonly mediaClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.mediaService = this.mediaClient.getService<any>('MediaService');
  }

  @Post('upload')
  @ApiOperation({ summary: '미디어 파일 업로드', description: '미디어 파일을 업로드합니다.' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, description: '파일이 성공적으로 업로드되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async uploadMedia(@Body() uploadDto: any) {
    return this.mediaService.uploadMedia(uploadDto);
  }

  @Get(':id')
  @ApiOperation({ summary: '미디어 조회', description: 'ID로 미디어를 조회합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '미디어 정보를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getMedia(@Param('id') id: string) {
    return this.mediaService.getMedia({ id });
  }

  @Get()
  @ApiOperation({ summary: '미디어 목록 조회', description: '미디어 목록을 조회합니다.' })
  @ApiQuery({ name: 'page', description: '페이지 번호', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', description: '페이지 크기', required: false, type: Number })
  @ApiQuery({ name: 'type', description: '미디어 타입', required: false })
  @ApiQuery({ name: 'category', description: '카테고리', required: false })
  @ApiBearerAuth('JWT-auth')
  async listMedia(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 10,
    @Query('type') type?: string,
    @Query('category') category?: string,
  ) {
    return this.mediaService.listMedia({ page, pageSize, type, category });
  }

  @Put(':id')
  @ApiOperation({ summary: '미디어 수정', description: '미디어 정보를 수정합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '미디어가 성공적으로 수정되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async updateMedia(@Param('id') id: string, @Body() updateMediaDto: any) {
    return this.mediaService.updateMedia({ id, ...updateMediaDto });
  }

  @Delete(':id')
  @ApiOperation({ summary: '미디어 삭제', description: '미디어를 삭제합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '미디어가 성공적으로 삭제되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async deleteMedia(@Param('id') id: string) {
    return this.mediaService.deleteMedia({ id });
  }

  @Get(':id/download')
  @ApiOperation({ summary: '미디어 다운로드', description: '미디어 파일을 다운로드합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '파일 다운로드를 시작합니다.' })
  @ApiBearerAuth('JWT-auth')
  async downloadMedia(@Param('id') id: string) {
    return this.mediaService.downloadMedia({ id });
  }

  @Get(':id/stream')
  @ApiOperation({ summary: '미디어 스트리밍', description: '미디어 파일을 스트리밍합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '스트리밍을 시작합니다.' })
  @ApiBearerAuth('JWT-auth')
  async streamMedia(@Param('id') id: string) {
    return this.mediaService.streamMedia({ id });
  }

  @Post(':id/thumbnail')
  @ApiOperation({ summary: '썸네일 생성', description: '미디어 파일의 썸네일을 생성합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '썸네일이 성공적으로 생성되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async generateThumbnail(@Param('id') id: string, @Body() thumbnailDto: any) {
    return this.mediaService.generateThumbnail({ id, ...thumbnailDto });
  }

  @Get(':id/metadata')
  @ApiOperation({ summary: '미디어 메타데이터', description: '미디어 파일의 메타데이터를 조회합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '메타데이터를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getMediaMetadata(@Param('id') id: string) {
    return this.mediaService.getMediaMetadata({ id });
  }

  @Post(':id/transcode')
  @ApiOperation({ summary: '미디어 트랜스코딩', description: '미디어 파일을 다른 형식으로 변환합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '트랜스코딩이 시작되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async transcodeMedia(@Param('id') id: string, @Body() transcodeDto: any) {
    return this.mediaService.transcodeMedia({ id, ...transcodeDto });
  }

  @Get('categories')
  @ApiOperation({ summary: '카테고리 목록', description: '사용 가능한 미디어 카테고리를 조회합니다.' })
  @ApiResponse({ status: 200, description: '카테고리 목록을 반환합니다.' })
  async getCategories() {
    return this.mediaService.getCategories({});
  }

  @Get('types')
  @ApiOperation({ summary: '미디어 타입 목록', description: '지원되는 미디어 타입을 조회합니다.' })
  @ApiResponse({ status: 200, description: '미디어 타입 목록을 반환합니다.' })
  async getMediaTypes() {
    return this.mediaService.getMediaTypes({});
  }

  @Get(':id/transcode/status')
  @ApiOperation({ summary: '트랜스코딩 상태 조회', description: '미디어 트랜스코딩 상태를 조회합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '트랜스코딩 상태를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getTranscodeStatus(@Param('id') id: string) {
    return this.mediaService.getTranscodeStatus({ id });
  }

  @Post(':id/analyze')
  @ApiOperation({ summary: '미디어 분석', description: '미디어 파일을 분석하여 메타데이터를 추출합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '미디어 분석이 시작되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async analyzeMedia(@Param('id') id: string) {
    return this.mediaService.analyzeMedia({ id });
  }

  @Get(':id/analyze/status')
  @ApiOperation({ summary: '분석 상태 조회', description: '미디어 분석 상태를 조회합니다.' })
  @ApiParam({ name: 'id', description: '미디어 ID' })
  @ApiResponse({ status: 200, description: '분석 상태를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getAnalysisStatus(@Param('id') id: string) {
    return this.mediaService.getAnalysisStatus({ id });
  }
}
