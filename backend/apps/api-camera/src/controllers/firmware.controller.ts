import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { FirmwareService } from '../services/firmware.service';
import { CreateFirmwareDto, UpdateFirmwareDto, BatchUpdateDto } from '../dto/firmware.dto';
import { Logger } from '@nestjs/common';

@ApiTags('Firmware Management')
@Controller('camera/firmwares')
export class FirmwareController {
  private readonly logger = new Logger(FirmwareController.name);

  constructor(private readonly firmwareService: FirmwareService) {}

  // =====================================================================
  // Firmware Management
  // =====================================================================

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '펌웨어 등록',
    description: '새로운 카메라 펌웨어 버전을 등록합니다.',
  })
  @ApiBody({ type: CreateFirmwareDto })
  @ApiResponse({ status: 201, description: '펌웨어 등록 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 409, description: '중복된 펌웨어 버전' })
  async createFirmware(@Body() dto: CreateFirmwareDto) {
    try {
      const firmware = await this.firmwareService.createFirmware(dto);
      return {
        success: true,
        message: 'Firmware created successfully',
        data: firmware,
      };
    } catch (error) {
      this.logger.error('Failed to create firmware', error);
      throw error;
    }
  }

  @Get('models/:modelId/list')
  @ApiOperation({
    summary: '모델별 펌웨어 목록',
    description: '특정 모델의 펌웨어 버전 목록을 조회합니다.',
  })
  @ApiParam({ name: 'modelId', description: '모델 ID' })
  @ApiQuery({
    name: 'stable_only',
    required: false,
    type: Boolean,
    description: '안정 버전만 조회',
  })
  @ApiQuery({
    name: 'latest',
    required: false,
    type: Boolean,
    description: '최신 버전만 조회',
  })
  @ApiResponse({ status: 200, description: '펌웨어 목록 조회 성공' })
  async listFirmwares(
    @Param('modelId') modelId: string,
    @Query('stable_only') stableOnly?: string,
    @Query('latest') latest?: string,
  ) {
    try {
      const firmwares = await this.firmwareService.listByModel(
        modelId,
        stableOnly === 'true',
        latest === 'true',
      );

      return {
        success: true,
        data: firmwares,
        total: firmwares.length,
      };
    } catch (error) {
      this.logger.error('Failed to list firmwares', error);
      throw error;
    }
  }

  @Get(':id')
  @ApiOperation({
    summary: '펌웨어 상세 조회',
    description: '특정 펌웨어의 상세 정보를 조회합니다.',
  })
  @ApiParam({ name: 'id', description: '펌웨어 ID' })
  @ApiResponse({ status: 200, description: '펌웨어 조회 성공' })
  @ApiResponse({ status: 404, description: '펌웨어를 찾을 수 없음' })
  async getFirmware(@Param('id') id: string) {
    try {
      const firmware = await this.firmwareService.getFirmware(id);
      return {
        success: true,
        data: firmware,
      };
    } catch (error) {
      this.logger.error('Failed to get firmware', error);
      throw error;
    }
  }

  @Put(':id/mark-latest')
  @ApiOperation({
    summary: '최신 버전으로 설정',
    description: '특정 펌웨어를 최신 버전으로 표시합니다.',
  })
  @ApiParam({ name: 'id', description: '펌웨어 ID' })
  @ApiResponse({ status: 200, description: '최신 버전 설정 성공' })
  async markAsLatest(@Param('id') id: string) {
    try {
      const firmware = await this.firmwareService.markAsLatest(id);
      return {
        success: true,
        message: 'Firmware marked as latest version',
        data: firmware,
      };
    } catch (error) {
      this.logger.error('Failed to mark as latest', error);
      throw error;
    }
  }

  @Get('distribution')
  @ApiOperation({
    summary: '펌웨어 버전 분포',
    description: '디바이스들의 펌웨어 버전 분포를 조회합니다.',
  })
  @ApiQuery({ name: 'model_id', required: false, type: String, description: '특정 모델로 필터링' })
  @ApiResponse({ status: 200, description: '버전 분포 조회 성공' })
  async getDistribution(@Query('model_id') modelId?: string) {
    try {
      const distribution = await this.firmwareService.getDistribution(modelId);
      return {
        success: true,
        data: distribution,
      };
    } catch (error) {
      this.logger.error('Failed to get distribution', error);
      throw error;
    }
  }

  // =====================================================================
  // Firmware Update Operations
  // =====================================================================

  @Post('devices/:deviceId/update')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: '디바이스 펌웨어 업데이트',
    description: '특정 디바이스의 펌웨어를 업데이트합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  @ApiBody({ type: UpdateFirmwareDto })
  @ApiResponse({ status: 202, description: '업데이트 요청 접수' })
  @ApiResponse({ status: 404, description: '디바이스 또는 펌웨어를 찾을 수 없음' })
  async updateDevice(
    @Param('deviceId') deviceId: string,
    @Body() dto: UpdateFirmwareDto,
    // @CurrentUser() user: any,  // TODO: 인증 구현 후 활성화
  ) {
    try {
      const update = await this.firmwareService.updateDevice(
        deviceId,
        dto,
        undefined, // user?.id
      );

      return {
        success: true,
        message: 'Firmware update initiated',
        data: update,
      };
    } catch (error) {
      this.logger.error('Failed to initiate update', error);
      throw error;
    }
  }

  @Post('batch-update')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: '일괄 펌웨어 업데이트',
    description: '여러 디바이스의 펌웨어를 일괄 업데이트합니다.',
  })
  @ApiBody({ type: BatchUpdateDto })
  @ApiResponse({ status: 202, description: '일괄 업데이트 요청 접수' })
  async batchUpdate(
    @Body() dto: BatchUpdateDto,
    // @CurrentUser() user: any,
  ) {
    try {
      const updates = await this.firmwareService.batchUpdate(dto, undefined);

      return {
        success: true,
        message: 'Batch update initiated',
        data: {
          total: updates.length,
          updates,
        },
      };
    } catch (error) {
      this.logger.error('Failed to initiate batch update', error);
      throw error;
    }
  }

  @Get('updates/:updateId')
  @ApiOperation({
    summary: '업데이트 상태 조회',
    description: '펌웨어 업데이트의 현재 상태를 조회합니다.',
  })
  @ApiParam({ name: 'updateId', description: '업데이트 ID' })
  @ApiResponse({ status: 200, description: '업데이트 상태 조회 성공' })
  async getUpdateStatus(@Param('updateId') updateId: string) {
    try {
      const update = await this.firmwareService.getUpdateStatus(updateId);
      return {
        success: true,
        data: update,
      };
    } catch (error) {
      this.logger.error('Failed to get update status', error);
      throw error;
    }
  }

  @Get('devices/:deviceId/update-history')
  @ApiOperation({
    summary: '디바이스 업데이트 이력',
    description: '특정 디바이스의 펌웨어 업데이트 이력을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', description: '디바이스 ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '조회할 최대 개수' })
  @ApiResponse({ status: 200, description: '업데이트 이력 조회 성공' })
  async getUpdateHistory(@Param('deviceId') deviceId: string, @Query('limit') limit?: string) {
    try {
      const limitNum = limit ? parseInt(limit, 10) : 10;
      const history = await this.firmwareService.getUpdateHistory(deviceId, limitNum);

      return {
        success: true,
        data: history,
        total: history.length,
      };
    } catch (error) {
      this.logger.error('Failed to get update history', error);
      throw error;
    }
  }

  @Get('dashboard')
  @ApiOperation({
    summary: '펌웨어 업데이트 대시보드',
    description: '전체 펌웨어 업데이트 현황을 조회합니다.',
  })
  @ApiQuery({ name: 'status', required: false, type: String, description: '특정 상태로 필터링' })
  @ApiResponse({ status: 200, description: '대시보드 조회 성공' })
  async getDashboard(@Query('status') status?: string) {
    try {
      const dashboard = await this.firmwareService.getDashboard(status);
      return {
        success: true,
        data: dashboard,
      };
    } catch (error) {
      this.logger.error('Failed to get dashboard', error);
      throw error;
    }
  }

  // =====================================================================
  // Advanced Operations
  // =====================================================================

  @Post('updates/:updateId/cancel')
  @ApiOperation({
    summary: '업데이트 취소',
    description: '진행 중인 펌웨어 업데이트를 취소합니다.',
  })
  @ApiParam({ name: 'updateId', description: '업데이트 ID' })
  @ApiResponse({ status: 200, description: '업데이트 취소 성공' })
  async cancelUpdate(@Param('updateId') updateId: string) {
    try {
      await this.firmwareService.cancelUpdate(updateId);
      return {
        success: true,
        message: 'Firmware update cancelled',
      };
    } catch (error) {
      this.logger.error('Failed to cancel update', error);
      throw error;
    }
  }

  @Post('updates/:updateId/retry')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: '업데이트 재시도',
    description: '실패한 펌웨어 업데이트를 재시도합니다.',
  })
  @ApiParam({ name: 'updateId', description: '업데이트 ID' })
  @ApiResponse({ status: 202, description: '재시도 요청 접수' })
  async retryUpdate(@Param('updateId') updateId: string) {
    try {
      const update = await this.firmwareService.retryUpdate(updateId);
      return {
        success: true,
        message: 'Update retry initiated',
        data: update,
      };
    } catch (error) {
      this.logger.error('Failed to retry update', error);
      throw error;
    }
  }

  @Post('updates/:updateId/rollback')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: '롤백',
    description: '펌웨어를 이전 버전으로 롤백합니다.',
  })
  @ApiParam({ name: 'updateId', description: '업데이트 ID' })
  @ApiResponse({ status: 202, description: '롤백 요청 접수' })
  async rollback(@Param('updateId') updateId: string) {
    try {
      const rollbackUpdate = await this.firmwareService.rollback(updateId);
      return {
        success: true,
        message: 'Rollback initiated',
        data: rollbackUpdate,
      };
    } catch (error) {
      this.logger.error('Failed to rollback', error);
      throw error;
    }
  }
}
