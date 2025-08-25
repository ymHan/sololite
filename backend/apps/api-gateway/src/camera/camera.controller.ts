import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ClientGrpc } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { GRPC_CAMERA } from '@libs/grpc/tokens';

@ApiTags('camera')
@Controller('camera')
export class CameraController {
  private cameraService: any;

  constructor(
    @Inject(GRPC_CAMERA) private readonly cameraClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.cameraService = this.cameraClient.getService<any>('CameraService');
  }

  @Post()
  @ApiOperation({ summary: '카메라 등록', description: '새로운 카메라를 등록합니다.' })
  @ApiResponse({ status: 201, description: '카메라가 성공적으로 등록되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async createCamera(@Body() createCameraDto: any) {
    return this.cameraService.createCamera(createCameraDto);
  }

  @Get(':id')
  @ApiOperation({ summary: '카메라 조회', description: 'ID로 카메라를 조회합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라 정보를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getCamera(@Param('id') id: string) {
    return this.cameraService.getCamera({ id });
  }

  @Get()
  @ApiOperation({ summary: '카메라 목록 조회', description: '카메라 목록을 조회합니다.' })
  @ApiQuery({ name: 'page', description: '페이지 번호', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', description: '페이지 크기', required: false, type: Number })
  @ApiQuery({ name: 'status', description: '카메라 상태', required: false })
  @ApiBearerAuth('JWT-auth')
  async listCameras(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 10,
    @Query('status') status?: string,
  ) {
    return this.cameraService.listCameras({ page, pageSize, status });
  }

  @Put(':id')
  @ApiOperation({ summary: '카메라 수정', description: '카메라 정보를 수정합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라가 성공적으로 수정되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async updateCamera(@Param('id') id: string, @Body() updateCameraDto: any) {
    return this.cameraService.updateCamera({ id, ...updateCameraDto });
  }

  @Delete(':id')
  @ApiOperation({ summary: '카메라 삭제', description: '카메라를 삭제합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라가 성공적으로 삭제되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async deleteCamera(@Param('id') id: string) {
    return this.cameraService.deleteCamera({ id });
  }

  @Post(':id/start')
  @ApiOperation({ summary: '카메라 시작', description: '카메라 스트리밍을 시작합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라가 시작되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async startCamera(@Param('id') id: string) {
    return this.cameraService.startCamera({ id });
  }

  @Post(':id/stop')
  @ApiOperation({ summary: '카메라 정지', description: '카메라 스트리밍을 정지합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라가 정지되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async stopCamera(@Param('id') id: string) {
    return this.cameraService.stopCamera({ id });
  }

  @Get(':id/status')
  @ApiOperation({ summary: '카메라 상태 조회', description: '카메라의 현재 상태를 조회합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라 상태를 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getCameraStatus(@Param('id') id: string) {
    return this.cameraService.getCameraStatus({ id });
  }

  @Get(':id/stream')
  @ApiOperation({ summary: '카메라 스트림 URL', description: '카메라 스트림 URL을 반환합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '스트림 URL을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getCameraStream(@Param('id') id: string) {
    return this.cameraService.getCameraStream({ id });
  }

  @Post(':id/record')
  @ApiOperation({ summary: '녹화 시작/정지', description: '카메라 녹화를 시작하거나 정지합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '녹화 상태가 변경되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async toggleRecording(@Param('id') id: string, @Body() recordingDto: any) {
    return this.cameraService.toggleRecording({ id, ...recordingDto });
  }

  @Get(':id/recordings')
  @ApiOperation({ summary: '녹화 파일 목록', description: '카메라의 녹화 파일 목록을 조회합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '녹화 파일 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getRecordings(@Param('id') id: string) {
    return this.cameraService.getRecordings({ id });
  }

  @Get(':id/settings')
  @ApiOperation({ summary: '카메라 설정 조회', description: '카메라의 현재 설정을 조회합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라 설정을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getCameraSettings(@Param('id') id: string) {
    return this.cameraService.getCameraSettings({ id });
  }

  @Put(':id/settings')
  @ApiOperation({ summary: '카메라 설정 수정', description: '카메라 설정을 수정합니다.' })
  @ApiParam({ name: 'id', description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '카메라 설정이 성공적으로 수정되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async updateCameraSettings(@Param('id') id: string, @Body() settingsDto: any) {
    return this.cameraService.updateCameraSettings({ id, ...settingsDto });
  }
}
