import { Controller, Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { CameraService } from './camera.service';

@ApiTags('camera')
@Controller('camera')
export class CameraController {
  constructor(private readonly cameraService: CameraService) {}

  // Device APIs
  @Get('devices')
  @ApiOperation({ summary: '카메라 디바이스 목록 조회', description: '페이지네이션과 검색을 지원하는 카메라 디바이스 목록을 조회합니다.' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호 (기본값: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수 (기본값: 10)' })
  @ApiQuery({ name: 'search', required: false, description: '검색어 (디바이스명, 시리얼번호 등)' })
  @ApiResponse({ status: 200, description: '디바이스 목록 조회 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  async getDevices(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
  ) {
    return this.cameraService.getDevices({ page, limit, search });
  }

  @Get('devices/:id')
  @ApiOperation({ summary: '카메라 디바이스 상세 조회', description: 'ID로 특정 카메라 디바이스의 상세 정보를 조회합니다.' })
  @ApiParam({ name: 'id', description: '디바이스 ID (UUID)' })
  @ApiResponse({ status: 200, description: '디바이스 조회 성공' })
  @ApiResponse({ status: 404, description: '디바이스를 찾을 수 없음' })
  async getDevice(@Param('id') id: string) {
    return this.cameraService.getDeviceById(id);
  }

  @Post('devices')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '카메라 디바이스 생성', description: '새로운 카메라 디바이스를 생성합니다.' })
  @ApiBody({ description: '디바이스 생성 데이터' })
  @ApiResponse({ status: 201, description: '디바이스 생성 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  @ApiResponse({ status: 409, description: '이미 존재하는 디바이스' })
  async createDevice(@Body() createDeviceDto: any) {
    return this.cameraService.createDevice(createDeviceDto);
  }

  @Put('devices/:id')
  @ApiOperation({ summary: '카메라 디바이스 수정', description: '기존 카메라 디바이스의 정보를 수정합니다.' })
  @ApiParam({ name: 'id', description: '디바이스 ID (UUID)' })
  @ApiBody({ description: '디바이스 수정 데이터' })
  @ApiResponse({ status: 200, description: '디바이스 수정 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  @ApiResponse({ status: 404, description: '디바이스를 찾을 수 없음' })
  async updateDevice(@Param('id') id: string, @Body() updateDeviceDto: any) {
    return this.cameraService.updateDevice(id, updateDeviceDto);
  }

  @Delete('devices/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '카메라 디바이스 삭제', description: '카메라 디바이스를 삭제합니다.' })
  @ApiParam({ name: 'id', description: '디바이스 ID (UUID)' })
  @ApiResponse({ status: 204, description: '디바이스 삭제 성공' })
  @ApiResponse({ status: 404, description: '디바이스를 찾을 수 없음' })
  async deleteDevice(@Param('id') id: string) {
    return this.cameraService.deleteDevice(id);
  }

  // Model APIs
  @Get('models')
  @ApiOperation({ summary: '카메라 모델 목록 조회', description: '페이지네이션과 검색을 지원하는 카메라 모델 목록을 조회합니다.' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호 (기본값: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수 (기본값: 10)' })
  @ApiQuery({ name: 'search', required: false, description: '검색어 (모델명, 제조사 등)' })
  @ApiResponse({ status: 200, description: '모델 목록 조회 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  async getModels(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
  ) {
    return this.cameraService.getModels({ page, limit, search });
  }

  @Get('models/:id')
  @ApiOperation({ summary: '카메라 모델 상세 조회', description: 'ID로 특정 카메라 모델의 상세 정보를 조회합니다.' })
  @ApiParam({ name: 'id', description: '모델 ID (UUID)' })
  @ApiResponse({ status: 200, description: '모델 조회 성공' })
  @ApiResponse({ status: 404, description: '모델을 찾을 수 없음' })
  async getModel(@Param('id') id: string) {
    return this.cameraService.getModelById(id);
  }

  @Post('models')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '카메라 모델 생성', description: '새로운 카메라 모델을 생성합니다.' })
  @ApiBody({ description: '모델 생성 데이터' })
  @ApiResponse({ status: 201, description: '모델 생성 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  @ApiResponse({ status: 409, description: '이미 존재하는 모델' })
  async createModel(@Body() createModelDto: any) {
    return this.cameraService.createModel(createModelDto);
  }

  @Put('models/:id')
  @ApiOperation({ summary: '카메라 모델 수정', description: '기존 카메라 모델의 정보를 수정합니다.' })
  @ApiParam({ name: 'id', description: '모델 ID (UUID)' })
  @ApiBody({ description: '모델 수정 데이터' })
  @ApiResponse({ status: 200, description: '모델 수정 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  @ApiResponse({ status: 404, description: '모델을 찾을 수 없음' })
  async updateModel(@Param('id') id: string, @Body() updateModelDto: any) {
    return this.cameraService.updateModel(id, updateModelDto);
  }

  @Delete('models/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '카메라 모델 삭제', description: '카메라 모델을 삭제합니다.' })
  @ApiParam({ name: 'id', description: '모델 ID (UUID)' })
  @ApiResponse({ status: 204, description: '모델 삭제 성공' })
  @ApiResponse({ status: 404, description: '모델을 찾을 수 없음' })
  async deleteModel(@Param('id') id: string) {
    return this.cameraService.deleteModel(id);
  }
}
