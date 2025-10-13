import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import { CameraService } from '../services/camera.service';
import { FirmwareService } from '../services/firmware.service';
import { Model, Device, Firmware, FirmwareUpdate } from '@libs/entities/camera-service';
import { Logger } from '@nestjs/common';
import {
  CameraRegistryDto,
  CameraRegistryResponseDto,
  CameraPtzControlDto,
  CameraPtzResponseDto,
} from '../dto/camera.dto';
import { CreateDeviceDto } from '../dto/create-device.dto';
import { CreateModelDto } from '../dto/create-model.dto';
import { CreateFirmwareDto, UpdateFirmwareDto, BatchUpdateDto } from '../dto/firmware.dto';
import * as XLSX from 'xlsx';

@ApiTags('Camera')
@Controller('camera')
export class CameraController {
  private readonly logger = new Logger(CameraController.name);

  constructor(
    private readonly cameraService: CameraService,
    private readonly firmwareService: FirmwareService,
  ) {}

  // =====================================================================
  // Health Check
  // =====================================================================

  @Get('health')
  @ApiOperation({
    summary: '카메라 서비스 헬스 체크',
    description: '카메라 서비스의 상태를 확인합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '서비스 정상 작동',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Camera Service is healthy' },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'camera-service' },
      },
    },
  })
  async healthCheck() {
    return {
      success: true,
      message: 'Camera Service is healthy',
      timestamp: new Date().toISOString(),
      service: 'camera-service',
    };
  }

  // =====================================================================
  // Camera Registry
  // =====================================================================

  @Post('registry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '카메라 등록',
    description: 'ONVIF를 통해 카메라 정보를 추출하고 등록합니다.',
  })
  @ApiBody({ type: CameraRegistryDto })
  @ApiResponse({
    status: 200,
    description: '카메라 등록 성공',
    type: CameraRegistryResponseDto,
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async registerCamera(@Body() registryDto: CameraRegistryDto): Promise<CameraRegistryResponseDto> {
    try {
      this.logger.log(
        `Registering camera: ${registryDto.camera_id} at ${registryDto.camera_ip}:${registryDto.camera_port}`,
      );

      const cameraInfo = await this.cameraService.extractCameraInfo(registryDto);

      return {
        success: true,
        message: 'Camera information extracted successfully',
        data: cameraInfo,
      };
    } catch (error) {
      this.logger.error('Failed to register camera:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to extract camera information',
        data: null,
      };
    }
  }

  @Post('ptz/control')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'PTZ 카메라 제어',
    description: 'PTZ(Pan-Tilt-Zoom) 카메라를 제어합니다.',
  })
  @ApiBody({ type: CameraPtzControlDto })
  @ApiResponse({
    status: 200,
    description: 'PTZ 제어 성공',
    type: CameraPtzResponseDto,
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async controlPtz(@Body() ptzDto: CameraPtzControlDto): Promise<CameraPtzResponseDto> {
    try {
      this.logger.log(
        `PTZ control: ${ptzDto.action} ${ptzDto.code} on ${ptzDto.camera_ip}:${ptzDto.camera_port}`,
      );

      const ptzResult = await this.cameraService.controlPtz(ptzDto);

      return {
        success: true,
        message: 'PTZ control command executed successfully',
        data: ptzResult,
      };
    } catch (error) {
      this.logger.error('Failed to control PTZ:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to execute PTZ control command',
        data: null,
      };
    }
  }

  // =====================================================================
  // Model Management
  // =====================================================================

  @Post('models')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '카메라 모델 생성',
    description: `새로운 카메라 모델을 시스템에 등록합니다.

**필수 정보:**
- vendor: 제조사 (Hikvision, Dahua 등)
- family: 제품군
- modelCode: 모델 코드 (UNIQUE)
- mount: 마운트 타입 (dome, bullet, ptz, other)
- sensorInches: 센서 크기 (인치)
- maxResolution: 최대 해상도
- maxFpsMain: 최대 FPS

**선택 정보:**
- 스펙: varifocalRange, apertureMax, irDistanceM, wdrDb
- 기능: audioInOut, alarmInOut, sdMaxGb
- 보호 등급: protectionIp, protectionIk
- 전원: poe, power12vdc
- 지원 기능: codecSupport, onvifProfiles, protocols
- 환경: operatingTemp, totalBwMbps`,
  })
  @ApiResponse({ status: 201, description: '모델 생성 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청 - 필수 필드 누락 또는 검증 실패' })
  @ApiResponse({ status: 409, description: '중복된 model_code' })
  async createModel(@Body() data: CreateModelDto) {
    try {
      this.logger.log('Creating new camera model');

      const model = await this.cameraService.createModel(data);

      return {
        success: true,
        message: 'Model created successfully',
        data: model,
      };
    } catch (error) {
      this.logger.error('Failed to create model:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create model',
        data: null,
      };
    }
  }

  @Get('models')
  @ApiOperation({
    summary: '카메라 모델 목록 조회',
    description: '등록된 카메라 모델 목록을 조회합니다.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '페이지 번호', example: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: '페이지당 항목 수',
    example: 10,
  })
  @ApiQuery({ name: 'search', required: false, type: String, description: '검색어' })
  @ApiResponse({
    status: 200,
    description: '모델 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: { type: 'array', items: { type: 'object' } },
        pagination: {
          type: 'object',
          properties: {
            page: { type: 'number' },
            limit: { type: 'number' },
            total: { type: 'number' },
            pages: { type: 'number' },
          },
        },
      },
    },
  })
  async listModels(
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
    @Query('search') search?: string,
  ) {
    try {
      const page = pageStr ? parseInt(pageStr, 10) : 1;
      const limit = limitStr ? parseInt(limitStr, 10) : 10;

      this.logger.log(`Listing camera models - page: ${page}, limit: ${limit}`);

      const result = await this.cameraService.listModels(page, limit, search);

      return {
        success: true,
        message: 'Models retrieved successfully',
        data: result.models,
        pagination: {
          page,
          limit,
          total: result.total,
          pages: Math.ceil(result.total / limit),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list models:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list models',
        data: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          pages: 0,
        },
      };
    }
  }

  @Get('models/:id')
  @ApiOperation({
    summary: '카메라 모델 조회',
    description: '특정 카메라 모델의 상세 정보를 조회합니다.',
  })
  @ApiParam({ name: 'id', description: '모델 ID', type: String })
  @ApiResponse({ status: 200, description: '모델 조회 성공' })
  @ApiResponse({ status: 404, description: '모델을 찾을 수 없음' })
  async getModel(@Param('id') id: string) {
    try {
      this.logger.log(`Getting model: ${id}`);

      const model = await this.cameraService.getModel(id);

      return {
        success: true,
        message: 'Model retrieved successfully',
        data: model,
      };
    } catch (error) {
      this.logger.error('Failed to get model:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get model',
        data: null,
      };
    }
  }

  @Put('models/:id')
  async updateModel(@Param('id') id: string, @Body() data: Partial<Model>) {
    try {
      this.logger.log(`Updating model: ${id}`);

      const model = await this.cameraService.updateModel(id, data);

      return {
        success: true,
        message: 'Model updated successfully',
        data: model,
      };
    } catch (error) {
      this.logger.error('Failed to update model:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update model',
        data: null,
      };
    }
  }

  @Delete('models/:id')
  async deleteModel(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting model: ${id}`);

      await this.cameraService.deleteModel(id);

      return {
        success: true,
        message: 'Model deleted successfully',
        data: { id },
      };
    } catch (error) {
      this.logger.error('Failed to delete model:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete model',
        data: null,
      };
    }
  }

  // =====================================================================
  // Device Management
  // =====================================================================

  @Post('devices')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '카메라 디바이스 생성',
    description: `새로운 카메라 디바이스를 등록합니다.

**필수 정보:**
- partnerId: 파트너 ID (UUID)
- modelId: 카메라 모델 ID (UUID)
- cameraKey: 카메라 고유 키 (UNIQUE)
- name: 디바이스 이름
- status: 디바이스 상태 (기본값: provisioned)

**선택 정보:**
- credentialUsername/credentialPassword: 카메라 접속 정보
- locationLabel: 설치 위치
- latitude/longitude: GPS 좌표
- installHeightM: 설치 높이 (미터)
- orientationDeg: 카메라 방향 (도)
- tags: 태그 목록
- meta: 메타데이터

**참고:**
네트워크 정보(IP, Port)는 디바이스 생성 후 별도로 등록합니다.
POST /camera/devices/{deviceId}/network-interfaces`,
  })
  @ApiResponse({ status: 201, description: '디바이스 생성 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청 - 필수 필드 누락 또는 검증 실패' })
  @ApiResponse({ status: 409, description: '중복된 camera_key' })
  async createDevice(@Body() data: CreateDeviceDto) {
    try {
      this.logger.log('Creating new camera device');

      const device = await this.cameraService.createDevice(data);

      return {
        success: true,
        message: 'Device created successfully',
        data: device,
      };
    } catch (error) {
      this.logger.error('Failed to create device:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create device',
        data: null,
      };
    }
  }

  @Get('devices')
  async listDevices(
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('partnerId') partnerId?: string,
  ) {
    try {
      const page = pageStr ? parseInt(pageStr, 10) : 1;
      const limit = limitStr ? parseInt(limitStr, 10) : 10;

      this.logger.log(`Listing camera devices - page: ${page}, limit: ${limit}`);

      const result = await this.cameraService.listDevices(page, limit, search, status, partnerId);

      return {
        success: true,
        message: 'Devices retrieved successfully',
        data: result.devices,
        pagination: {
          page,
          limit,
          total: result.total,
          pages: Math.ceil(result.total / limit),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list devices:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list devices',
        data: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          pages: 0,
        },
      };
    }
  }

  @Get('devices/:id')
  async getDevice(@Param('id') id: string) {
    try {
      this.logger.log(`Getting device: ${id}`);

      const device = await this.cameraService.getDevice(id);

      return {
        success: true,
        message: 'Device retrieved successfully',
        data: device,
      };
    } catch (error) {
      this.logger.error('Failed to get device:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get device',
        data: null,
      };
    }
  }

  @Put('devices/:id')
  async updateDevice(@Param('id') id: string, @Body() data: Partial<Device>) {
    try {
      this.logger.log(`Updating device: ${id}`);

      const device = await this.cameraService.updateDevice(id, data);

      return {
        success: true,
        message: 'Device updated successfully',
        data: device,
      };
    } catch (error) {
      this.logger.error('Failed to update device:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update device',
        data: null,
      };
    }
  }

  @Put('devices/:id/status')
  async updateDeviceStatus(
    @Param('id') id: string,
    @Body() data: { status: string; reason?: string },
  ) {
    try {
      this.logger.log(`Updating device status: ${id} to ${data.status}`);

      const device = await this.cameraService.updateDeviceStatus(id, data.status, data.reason);

      return {
        success: true,
        message: 'Device status updated successfully',
        data: device,
      };
    } catch (error) {
      this.logger.error('Failed to update device status:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update device status',
        data: null,
      };
    }
  }

  @Delete('devices/:id')
  async deleteDevice(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting device: ${id}`);

      await this.cameraService.deleteDevice(id);

      return {
        success: true,
        message: 'Device deleted successfully',
        data: { id },
      };
    } catch (error) {
      this.logger.error('Failed to delete device:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete device',
        data: null,
      };
    }
  }

  // =====================================================================
  // Network Interface Management
  // =====================================================================

  @Post('devices/:deviceId/network-interfaces')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '네트워크 인터페이스 생성',
    description: '디바이스의 네트워크 인터페이스를 생성합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  async createNetworkInterface(
    @Param('deviceId') deviceId: string,
    @Body() data: Record<string, unknown>,
  ) {
    try {
      this.logger.log(`Creating network interface for device: ${deviceId}`);

      const networkInterface = await this.cameraService.createNetworkInterface({
        deviceId,
        ...data,
      });

      return {
        success: true,
        message: 'Network interface created successfully',
        data: networkInterface,
      };
    } catch (error) {
      this.logger.error('Failed to create network interface:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create network interface',
        data: null,
      };
    }
  }

  @Get('devices/:deviceId/network-interfaces')
  @ApiOperation({
    summary: '네트워크 인터페이스 목록',
    description: '디바이스의 네트워크 인터페이스 목록을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  async listNetworkInterfaces(@Param('deviceId') deviceId: string) {
    try {
      this.logger.log(`Listing network interfaces for device: ${deviceId}`);
      // TODO: Implement network interface listing
      return {
        success: true,
        message: 'Network interfaces retrieved successfully',
        data: [],
      };
    } catch (error) {
      this.logger.error('Failed to list network interfaces:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list network interfaces',
        data: [],
      };
    }
  }

  // =====================================================================
  // Stream Profile Management
  // =====================================================================

  @Post('devices/:deviceId/stream-profiles')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '스트림 프로필 생성',
    description: '디바이스의 스트림 프로필을 생성합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  async createStreamProfile(
    @Param('deviceId') deviceId: string,
    @Body() data: Record<string, unknown>,
  ) {
    try {
      this.logger.log(`Creating stream profile for device: ${deviceId}`);
      // TODO: Implement stream profile creation
      return {
        success: true,
        message: 'Stream profile created successfully',
        data: { deviceId, ...data },
      };
    } catch (error) {
      this.logger.error('Failed to create stream profile:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create stream profile',
        data: null,
      };
    }
  }

  @Get('devices/:deviceId/stream-profiles')
  @ApiOperation({
    summary: '스트림 프로필 목록',
    description: '디바이스의 스트림 프로필 목록을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  async listStreamProfiles(@Param('deviceId') deviceId: string) {
    try {
      this.logger.log(`Listing stream profiles for device: ${deviceId}`);
      // TODO: Implement stream profile listing
      return {
        success: true,
        message: 'Stream profiles retrieved successfully',
        data: [],
      };
    } catch (error) {
      this.logger.error('Failed to list stream profiles:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list stream profiles',
        data: [],
      };
    }
  }

  // =====================================================================
  // Publish Target Management
  // =====================================================================

  @Post('devices/:deviceId/publish-targets')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '퍼블리시 타겟 생성',
    description: '디바이스의 퍼블리시 타겟을 생성합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  async createPublishTarget(
    @Param('deviceId') deviceId: string,
    @Body() data: Record<string, unknown>,
  ) {
    try {
      this.logger.log(`Creating publish target for device: ${deviceId}`);
      // TODO: Implement publish target creation
      return {
        success: true,
        message: 'Publish target created successfully',
        data: { deviceId, ...data },
      };
    } catch (error) {
      this.logger.error('Failed to create publish target:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create publish target',
        data: null,
      };
    }
  }

  @Get('devices/:deviceId/publish-targets')
  @ApiOperation({
    summary: '퍼블리시 타겟 목록',
    description: '디바이스의 퍼블리시 타겟 목록을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  async listPublishTargets(@Param('deviceId') deviceId: string) {
    try {
      this.logger.log(`Listing publish targets for device: ${deviceId}`);
      // TODO: Implement publish target listing
      return {
        success: true,
        message: 'Publish targets retrieved successfully',
        data: [],
      };
    } catch (error) {
      this.logger.error('Failed to list publish targets:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list publish targets',
        data: [],
      };
    }
  }

  // =====================================================================
  // Health Check & Monitoring
  // =====================================================================

  @Get('devices/:deviceId/health-checks')
  @ApiOperation({ summary: '헬스체크 이력', description: '디바이스의 헬스체크 이력을 조회합니다.' })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  async listHealthChecks(@Param('deviceId') deviceId: string) {
    try {
      this.logger.log(`Listing health checks for device: ${deviceId}`);
      // TODO: Implement health check listing
      return {
        success: true,
        message: 'Health checks retrieved successfully',
        data: [],
      };
    } catch (error) {
      this.logger.error('Failed to list health checks:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list health checks',
        data: [],
      };
    }
  }

  @Get('audit-logs')
  @ApiOperation({
    summary: '감사 로그 목록',
    description: '카메라 시스템의 감사 로그를 조회합니다.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'entityType', required: false, type: String })
  @ApiQuery({ name: 'entityId', required: false, type: String })
  @ApiQuery({ name: 'action', required: false, type: String })
  async listAuditLogs(
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
    @Query('entityType') _entityType?: string,
    @Query('entityId') _entityId?: string,
    @Query('action') _action?: string,
  ) {
    try {
      const page = pageStr ? parseInt(pageStr, 10) : 1;
      const limit = limitStr ? parseInt(limitStr, 10) : 10;

      this.logger.log(`Listing audit logs - page: ${page}, limit: ${limit}`);
      // TODO: Implement audit log listing
      return {
        success: true,
        message: 'Audit logs retrieved successfully',
        data: [],
        pagination: { page, limit, total: 0, pages: 0 },
      };
    } catch (error) {
      this.logger.error('Failed to list audit logs:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list audit logs',
        data: [],
        pagination: { page: 1, limit: 10, total: 0, pages: 0 },
      };
    }
  }

  @Get('devices/:deviceId/status-history')
  @ApiOperation({
    summary: '디바이스 상태 이력',
    description: '디바이스의 상태 변경 이력을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async listDeviceStatusHistory(
    @Param('deviceId') deviceId: string,
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
  ) {
    try {
      const page = pageStr ? parseInt(pageStr, 10) : 1;
      const limit = limitStr ? parseInt(limitStr, 10) : 10;

      this.logger.log(`Listing status history for device: ${deviceId}`);
      // TODO: Implement status history listing
      return {
        success: true,
        message: 'Status history retrieved successfully',
        data: [],
        pagination: { page, limit, total: 0, pages: 0 },
      };
    } catch (error) {
      this.logger.error('Failed to list status history:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list status history',
        data: [],
        pagination: { page: 1, limit: 10, total: 0, pages: 0 },
      };
    }
  }

  // =====================================================================
  // Device Bulk Import
  // =====================================================================

  @Post('devices/bulk-import')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '엑셀 파일로 디바이스 일괄 등록 (파일 ID 사용)',
    description: `file-upload 서비스에 업로드된 엑셀 파일 ID를 전달하여 여러 카메라 디바이스를 한 번에 등록합니다.

**프로세스:**
1. 먼저 file-upload 서비스로 엑셀 파일 업로드 (POST /api/v1/file-upload/files/upload)
2. 반환받은 fileId를 이 엔드포인트로 전달
3. 엑셀 데이터를 읽어서 디바이스 일괄 등록

**엑셀 파일 형식:**
첫 번째 행은 헤더여야 하며, 다음 컬럼들을 포함해야 합니다:
- **name**: 디바이스 이름 (필수)
- **modelId**: 카메라 모델 ID (필수) - UUID 형식
- **serialNumber**: 시리얼 번호 (필수) - 중복 불가
- **ipAddress**: IP 주소 (필수) - 중복 불가
- port: 포트 번호 (선택, 기본값: 80)
- username: 접속 사용자명 (선택)
- password: 접속 비밀번호 (선택)
- location: 설치 위치 (선택)
- partnerId: 파트너 ID (선택) - UUID 형식
- rtspUrl: RTSP URL (선택)
- status: 디바이스 상태 (선택, 기본값: ACTIVE)

**제약사항:**
- 최대 레코드 수: 1000개`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        fileId: {
          type: 'string',
          format: 'uuid',
          example: '123e4567-e89b-12d3-a456-426614174000',
          description: 'file-upload 서비스에 업로드된 파일의 ID',
        },
      },
      required: ['fileId'],
    },
  })
  @ApiResponse({
    status: 201,
    description: '디바이스 일괄 등록 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: {
          type: 'string',
          example: 'Bulk import completed: 45 created, 2 failed',
        },
        data: {
          type: 'object',
          properties: {
            total: { type: 'number', example: 47, description: '전체 레코드 수' },
            created: { type: 'number', example: 45, description: '성공적으로 생성된 수' },
            failed: { type: 'number', example: 2, description: '실패한 수' },
            errors: {
              type: 'array',
              description: '오류 목록',
              items: {
                type: 'object',
                properties: {
                  row: { type: 'number', example: 3, description: '엑셀 행 번호' },
                  data: { type: 'object', description: '해당 행의 데이터' },
                  error: {
                    type: 'string',
                    example: 'Duplicate serial number',
                    description: '오류 메시지',
                  },
                },
              },
            },
            devices: {
              type: 'array',
              description: '성공적으로 생성된 디바이스 목록',
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 - 파일 ID 누락, 파일 형식 오류, 필수 필드 누락 등',
  })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async bulkImportDevices(@Body() body: { fileId: string }) {
    try {
      const { fileId } = body;

      if (!fileId) {
        return {
          success: false,
          message: 'fileId is required',
        };
      }

      this.logger.log(`Bulk importing devices from file ID: ${fileId}`);

      // file-upload 서비스에서 파일 경로 가져오기
      // TODO: file-upload 서비스와 통신하여 파일 경로 가져오기
      // 임시로 로컬 uploads 폴더에서 읽기
      const fs = require('fs');
      const path = require('path');
      const uploadsDir = path.join(process.cwd(), 'uploads');

      // uploads 디렉토리에서 파일 찾기 (파일명에 fileId가 포함됨)
      const files = fs.readdirSync(uploadsDir);
      const targetFile = files.find((f: string) => f.includes(fileId));

      if (!targetFile) {
        return {
          success: false,
          message: 'File not found in uploads directory',
        };
      }

      const filePath = path.join(uploadsDir, targetFile);

      // 파일 확장자 확인
      const fileExt = targetFile.split('.').pop()?.toLowerCase();
      if (!['xlsx', 'xls'].includes(fileExt || '')) {
        return {
          success: false,
          message: 'Invalid file format. Only .xlsx and .xls files are allowed',
        };
      }

      // 엑셀 파일 읽기
      const fileBuffer = fs.readFileSync(filePath);
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];

      // JSON으로 변환
      const rawData: Record<string, unknown>[] = XLSX.utils.sheet_to_json(worksheet);

      if (rawData.length === 0) {
        return {
          success: false,
          message: 'Excel file is empty',
        };
      }

      if (rawData.length > 1000) {
        return {
          success: false,
          message: 'Maximum 1000 records allowed per upload',
        };
      }

      this.logger.log(`Processing ${rawData.length} records`);

      const results = {
        total: rawData.length,
        created: 0,
        failed: 0,
        errors: [] as Array<{ row: number; data: Record<string, unknown>; error: string }>,
        devices: [] as Device[],
      };

      // 각 행 처리
      for (let i = 0; i < rawData.length; i++) {
        const row = rawData[i];
        const rowNumber = i + 2; // 엑셀 행 번호 (헤더 제외, 1부터 시작)

        try {
          // 필수 필드 검증
          const requiredFields = ['name', 'modelId', 'serialNumber', 'ipAddress'];
          const missingFields = requiredFields.filter((field) => !row[field]);

          if (missingFields.length > 0) {
            throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
          }

          // 디바이스 생성
          const deviceData = {
            name: String(row['name']),
            modelId: String(row['modelId']),
            serialNumber: String(row['serialNumber']),
            ipAddress: String(row['ipAddress']),
            port: row['port'] ? parseInt(String(row['port']), 10) : 80,
            username: row['username'] ? String(row['username']) : undefined,
            password: row['password'] ? String(row['password']) : undefined,
            location: row['location'] ? String(row['location']) : undefined,
            partnerId: row['partnerId'] ? String(row['partnerId']) : undefined,
            rtspUrl: row['rtspUrl'] ? String(row['rtspUrl']) : undefined,
            status: row['status'] ? String(row['status']) : 'ACTIVE',
          };

          const device = await this.cameraService.createDevice(deviceData as Partial<Device>);
          results.created++;
          results.devices.push(device);
        } catch (error) {
          this.logger.error(`Error processing row ${rowNumber}:`, error);
          results.failed++;
          results.errors.push({
            row: rowNumber,
            data: row,
            error: (error as Error).message,
          });
        }
      }

      return {
        success: true,
        message: `Bulk import completed: ${results.created} created, ${results.failed} failed`,
        data: results,
      };
    } catch (error) {
      this.logger.error('Failed to bulk import devices:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to bulk import devices',
      };
    }
  }

  // =====================================================================
  // Firmware Management
  // =====================================================================

  @Post('firmwares')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '펌웨어 버전 등록',
    description: '새로운 펌웨어 버전을 등록합니다.',
  })
  @ApiBody({ type: CreateFirmwareDto })
  async createFirmware(@Body() data: CreateFirmwareDto) {
    try {
      this.logger.log(`Creating firmware: ${JSON.stringify(data)}`);
      const firmware = await this.firmwareService.createFirmware(data);
      return {
        success: true,
        message: 'Firmware created successfully',
        data: firmware,
      };
    } catch (error) {
      this.logger.error('Failed to create firmware:', error);
      throw error;
    }
  }

  @Get('firmwares')
  @ApiOperation({
    summary: '펌웨어 버전 목록',
    description: '펌웨어 버전 목록을 조회합니다.',
  })
  @ApiQuery({ name: 'modelId', required: false, description: '모델 ID' })
  @ApiQuery({ name: 'stableOnly', required: false, type: Boolean, description: '안정 버전만' })
  @ApiQuery({ name: 'latest', required: false, type: Boolean, description: '최신 버전만' })
  async listFirmwares(
    @Query('modelId') modelId?: string,
    @Query('stableOnly') stableOnly?: string,
    @Query('latest') latest?: string,
  ) {
    try {
      this.logger.log(`Listing firmwares for model: ${modelId}`);
      const firmwares = modelId
        ? await this.firmwareService.listByModel(modelId, stableOnly === 'true', latest === 'true')
        : [];
      return {
        success: true,
        message: 'Firmwares retrieved successfully',
        data: firmwares,
      };
    } catch (error) {
      this.logger.error('Failed to list firmwares:', error);
      throw error;
    }
  }

  @Get('models/:modelId/firmwares')
  @ApiOperation({
    summary: '모델별 펌웨어 목록',
    description: '특정 모델의 펌웨어 버전 목록을 조회합니다.',
  })
  @ApiParam({ name: 'modelId', description: '모델 ID' })
  @ApiQuery({ name: 'stableOnly', required: false, type: Boolean, description: '안정 버전만' })
  @ApiQuery({ name: 'latest', required: false, type: Boolean, description: '최신 버전만' })
  async listModelFirmwares(
    @Param('modelId') modelId: string,
    @Query('stableOnly') stableOnly?: string,
    @Query('latest') latest?: string,
  ) {
    try {
      this.logger.log(`Listing firmwares for model: ${modelId}`);
      const firmwares = await this.firmwareService.listByModel(
        modelId,
        stableOnly === 'true',
        latest === 'true',
      );
      return {
        success: true,
        message: 'Firmwares retrieved successfully',
        data: firmwares,
      };
    } catch (error) {
      this.logger.error('Failed to list model firmwares:', error);
      throw error;
    }
  }

  @Get('firmwares/:id')
  @ApiOperation({
    summary: '펌웨어 버전 상세',
    description: '펌웨어 버전 상세 정보를 조회합니다.',
  })
  @ApiParam({ name: 'id', description: '펌웨어 ID' })
  async getFirmware(@Param('id') id: string) {
    try {
      this.logger.log(`Getting firmware: ${id}`);
      const firmware = await this.firmwareService.getFirmware(id);
      return {
        success: true,
        message: 'Firmware retrieved successfully',
        data: firmware,
      };
    } catch (error) {
      this.logger.error('Failed to get firmware:', error);
      throw error;
    }
  }

  @Put('firmwares/:id/mark-latest')
  @ApiOperation({
    summary: '최신 버전 표시',
    description: '펌웨어 버전을 최신으로 표시합니다.',
  })
  @ApiParam({ name: 'id', description: '펌웨어 ID' })
  async markFirmwareAsLatest(@Param('id') id: string) {
    try {
      this.logger.log(`Marking firmware as latest: ${id}`);
      const firmware = await this.firmwareService.markAsLatest(id);
      return {
        success: true,
        message: 'Firmware marked as latest successfully',
        data: firmware,
      };
    } catch (error) {
      this.logger.error('Failed to mark firmware as latest:', error);
      throw error;
    }
  }

  @Get('firmwares/distribution')
  @ApiOperation({
    summary: '펌웨어 배포 현황',
    description: '펌웨어 버전별 배포 현황을 조회합니다.',
  })
  @ApiQuery({ name: 'modelId', required: false, description: '모델 ID' })
  async getFirmwareDistribution(@Query('modelId') modelId?: string) {
    try {
      this.logger.log(`Getting firmware distribution for model: ${modelId}`);
      const distribution = await this.firmwareService.getDistribution(modelId);
      return {
        success: true,
        message: 'Firmware distribution retrieved successfully',
        data: distribution,
      };
    } catch (error) {
      this.logger.error('Failed to get firmware distribution:', error);
      throw error;
    }
  }

  // =====================================================================
  // Firmware Update Management
  // =====================================================================

  @Post('devices/:deviceId/firmware-updates')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '펌웨어 업데이트 시작',
    description: '디바이스의 펌웨어 업데이트를 시작합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  @ApiBody({ type: UpdateFirmwareDto })
  async startFirmwareUpdate(@Param('deviceId') deviceId: string, @Body() data: UpdateFirmwareDto) {
    try {
      this.logger.log(`Starting firmware update for device: ${deviceId}`);
      const update = await this.firmwareService.updateDevice(deviceId, data);
      return {
        success: true,
        message: 'Firmware update started successfully',
        data: update,
      };
    } catch (error) {
      this.logger.error('Failed to start firmware update:', error);
      throw error;
    }
  }

  @Post('firmware-updates/batch')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '배치 펌웨어 업데이트',
    description: '여러 디바이스의 펌웨어를 일괄 업데이트합니다.',
  })
  @ApiBody({ type: BatchUpdateDto })
  async batchFirmwareUpdate(@Body() data: BatchUpdateDto) {
    try {
      this.logger.log(`Starting batch firmware update: ${JSON.stringify(data)}`);
      const updates = await this.firmwareService.batchUpdate(data);
      return {
        success: true,
        message: 'Batch firmware update started successfully',
        data: updates,
      };
    } catch (error) {
      this.logger.error('Failed to start batch firmware update:', error);
      throw error;
    }
  }

  @Get('devices/:deviceId/firmware-updates')
  @ApiOperation({
    summary: '디바이스 업데이트 이력',
    description: '디바이스의 펌웨어 업데이트 이력을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '조회 개수' })
  async getDeviceFirmwareUpdates(
    @Param('deviceId') deviceId: string,
    @Query('limit') limit?: string,
  ) {
    try {
      this.logger.log(`Getting firmware update history for device: ${deviceId}`);
      const updates = await this.firmwareService.getUpdateHistory(
        deviceId,
        limit ? parseInt(limit) : 10,
      );
      return {
        success: true,
        message: 'Firmware update history retrieved successfully',
        data: updates,
      };
    } catch (error) {
      this.logger.error('Failed to get firmware update history:', error);
      throw error;
    }
  }

  @Get('firmware-updates/:id')
  @ApiOperation({
    summary: '업데이트 상세',
    description: '펌웨어 업데이트 상세 정보를 조회합니다.',
  })
  @ApiParam({ name: 'id', description: '업데이트 ID' })
  async getFirmwareUpdate(@Param('id') id: string) {
    try {
      this.logger.log(`Getting firmware update: ${id}`);
      const update = await this.firmwareService.getUpdateStatus(id);
      return {
        success: true,
        message: 'Firmware update retrieved successfully',
        data: update,
      };
    } catch (error) {
      this.logger.error('Failed to get firmware update:', error);
      throw error;
    }
  }

  @Delete('firmware-updates/:id')
  @ApiOperation({
    summary: '업데이트 취소',
    description: '펌웨어 업데이트를 취소합니다.',
  })
  @ApiParam({ name: 'id', description: '업데이트 ID' })
  async cancelFirmwareUpdate(@Param('id') id: string) {
    try {
      this.logger.log(`Cancelling firmware update: ${id}`);
      await this.firmwareService.cancelUpdate(id);
      return {
        success: true,
        message: 'Firmware update cancelled successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to cancel firmware update:', error);
      throw error;
    }
  }

  @Post('firmware-updates/:id/retry')
  @ApiOperation({
    summary: '업데이트 재시도',
    description: '실패한 펌웨어 업데이트를 재시도합니다.',
  })
  @ApiParam({ name: 'id', description: '업데이트 ID' })
  async retryFirmwareUpdate(@Param('id') id: string) {
    try {
      this.logger.log(`Retrying firmware update: ${id}`);
      const update = await this.firmwareService.retryUpdate(id);
      return {
        success: true,
        message: 'Firmware update retried successfully',
        data: update,
      };
    } catch (error) {
      this.logger.error('Failed to retry firmware update:', error);
      throw error;
    }
  }

  @Post('firmware-updates/:id/rollback')
  @ApiOperation({
    summary: '업데이트 롤백',
    description: '펌웨어 업데이트를 이전 버전으로 롤백합니다.',
  })
  @ApiParam({ name: 'id', description: '업데이트 ID' })
  async rollbackFirmwareUpdate(@Param('id') id: string) {
    try {
      this.logger.log(`Rolling back firmware update: ${id}`);
      const update = await this.firmwareService.rollback(id);
      return {
        success: true,
        message: 'Firmware update rolled back successfully',
        data: update,
      };
    } catch (error) {
      this.logger.error('Failed to rollback firmware update:', error);
      throw error;
    }
  }

  @Get('firmware-updates/dashboard')
  @ApiOperation({
    summary: '펌웨어 업데이트 대시보드',
    description: '펌웨어 업데이트 현황 대시보드를 조회합니다.',
  })
  @ApiQuery({ name: 'status', required: false, description: '상태 필터' })
  async getFirmwareUpdateDashboard(@Query('status') status?: string) {
    try {
      this.logger.log(`Getting firmware update dashboard`);
      const dashboard = await this.firmwareService.getDashboard(status);
      return {
        success: true,
        message: 'Firmware update dashboard retrieved successfully',
        data: dashboard,
      };
    } catch (error) {
      this.logger.error('Failed to get firmware update dashboard:', error);
      throw error;
    }
  }
}
