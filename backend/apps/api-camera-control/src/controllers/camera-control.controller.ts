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
import { CameraControlService } from '../services/camera-control.service';
import { Logger } from '@nestjs/common';
import {
  CameraControlDto,
  PtzControlDto,
  ZoomControlDto,
  FocusControlDto,
  CameraPresetDto,
  CameraPresetQueryDto,
  CreateCameraSessionDto,
  UpdateCameraSessionDto,
} from '../dto/camera-control.dto';

/**
 * 📹 카메라 제어 컨트롤러
 * 카메라의 PTZ, 줌, 포커스, 프리셋 등의 제어 기능을 제공하는 API 엔드포인트
 */
@Controller('camera-control')
export class CameraControlController {
  private readonly logger = new Logger(CameraControlController.name);

  constructor(private readonly cameraControlService: CameraControlService) {}

  // =====================================================================
  // 헬스 체크
  // =====================================================================

  @Get('health')
  async healthCheck() {
    const status = await this.cameraControlService.getServiceStatus();
    return {
      success: true,
      message: 'Camera Control Service is healthy',
      timestamp: new Date().toISOString(),
      ...status,
    };
  }

  @Get('stats')
  async getStatistics() {
    try {
      const stats = await this.cameraControlService.getServiceStatistics();
      
      return {
        success: true,
        message: 'Service statistics retrieved successfully',
        data: stats,
      };
    } catch (error) {
      this.logger.error('Failed to get service statistics:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get service statistics',
        data: null,
      };
    }
  }

  // =====================================================================
  // 일반 제어 명령
  // =====================================================================

  @Post('command')
  @HttpCode(HttpStatus.CREATED)
  async createControlCommand(@Body() controlDto: CameraControlDto) {
    try {
      this.logger.log(`Creating control command: ${controlDto.commandType}-${controlDto.commandCode} for device ${controlDto.deviceId}`);

      const command = await this.cameraControlService.createControlCommand(controlDto);

      return {
        success: true,
        message: 'Control command created successfully',
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to create control command:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create control command',
        data: null,
      };
    }
  }

  @Get('commands')
  async listControlCommands(
    @Query('deviceId') deviceId?: string,
    @Query('status') status?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    try {
      this.logger.log(`Listing control commands for device: ${deviceId}`);

      const result = await this.cameraControlService.listControlCommands(
        deviceId,
        status,
        parseInt(page),
        parseInt(limit),
      );

      return {
        success: true,
        message: 'Control commands retrieved successfully',
        data: result.commands,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list control commands:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list control commands',
        data: [] as any[],
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 0,
          pages: 0,
        },
      };
    }
  }

  @Post('commands/:commandId/execute')
  async executeControlCommand(@Param('commandId') commandId: string) {
    try {
      this.logger.log(`Executing control command: ${commandId}`);

      const command = await this.cameraControlService.executeControlCommand(commandId);

      return {
        success: true,
        message: 'Control command executed successfully',
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to execute control command:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to execute control command',
        data: null,
      };
    }
  }

  // =====================================================================
  // PTZ 제어
  // =====================================================================

  @Post('ptz/move')
  async movePtz(@Body() ptzDto: PtzControlDto) {
    try {
      this.logger.log(`PTZ move: ${ptzDto.action} for device ${ptzDto.deviceId}`);

      const command = await this.cameraControlService.movePtz(ptzDto);

      return {
        success: true,
        message: `PTZ ${ptzDto.action} command created successfully`,
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to move PTZ:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to move PTZ',
        data: null,
      };
    }
  }

  @Post('ptz/stop')
  async stopPtz(@Body() data: { deviceId: string }) {
    try {
      this.logger.log(`PTZ stop for device ${data.deviceId}`);

      const command = await this.cameraControlService.movePtz({
        deviceId: data.deviceId,
        action: 'stop',
      });

      return {
        success: true,
        message: 'PTZ stop command created successfully',
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to stop PTZ:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to stop PTZ',
        data: null,
      };
    }
  }

  @Post('ptz/home')
  async homePtz(@Body() data: { deviceId: string }) {
    try {
      this.logger.log(`PTZ home for device ${data.deviceId}`);

      const command = await this.cameraControlService.movePtz({
        deviceId: data.deviceId,
        action: 'home',
      });

      return {
        success: true,
        message: 'PTZ home command created successfully',
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to move PTZ to home position:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to move PTZ to home position',
        data: null,
      };
    }
  }

  // =====================================================================
  // 줌 제어
  // =====================================================================

  @Post('zoom/control')
  async controlZoom(@Body() zoomDto: ZoomControlDto) {
    try {
      this.logger.log(`Zoom control: ${zoomDto.action} for device ${zoomDto.deviceId}`);

      const command = await this.cameraControlService.controlZoom(zoomDto);

      return {
        success: true,
        message: `Zoom ${zoomDto.action} command created successfully`,
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to control zoom:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to control zoom',
        data: null,
      };
    }
  }

  @Post('zoom/stop')
  async stopZoom(@Body() data: { deviceId: string }) {
    try {
      this.logger.log(`Zoom stop for device ${data.deviceId}`);

      const command = await this.cameraControlService.controlZoom({
        deviceId: data.deviceId,
        action: 'zoom_stop',
      });

      return {
        success: true,
        message: 'Zoom stop command created successfully',
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to stop zoom:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to stop zoom',
        data: null,
      };
    }
  }

  // =====================================================================
  // 포커스 제어
  // =====================================================================

  @Post('focus/control')
  async controlFocus(@Body() focusDto: FocusControlDto) {
    try {
      this.logger.log(`Focus control: ${focusDto.action} for device ${focusDto.deviceId}`);

      const command = await this.cameraControlService.controlFocus(focusDto);

      return {
        success: true,
        message: `Focus ${focusDto.action} command created successfully`,
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to control focus:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to control focus',
        data: null,
      };
    }
  }

  // =====================================================================
  // 카메라 프리셋 관리
  // =====================================================================

  @Post('presets')
  @HttpCode(HttpStatus.CREATED)
  async createCameraPreset(@Body() presetDto: CameraPresetDto) {
    try {
      this.logger.log(`Creating camera preset: ${presetDto.presetName} (${presetDto.presetNumber}) for device ${presetDto.deviceId}`);

      const preset = await this.cameraControlService.createCameraPreset(presetDto);

      return {
        success: true,
        message: 'Camera preset created successfully',
        data: preset,
      };
    } catch (error) {
      this.logger.error('Failed to create camera preset:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create camera preset',
        data: null,
      };
    }
  }

  @Get('presets/:deviceId')
  async listCameraPresets(
    @Param('deviceId') deviceId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    try {
      this.logger.log(`Listing camera presets for device: ${deviceId}`);

      const result = await this.cameraControlService.listCameraPresets(
        deviceId,
        parseInt(page),
        parseInt(limit),
      );

      return {
        success: true,
        message: 'Camera presets retrieved successfully',
        data: result.presets,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list camera presets:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list camera presets',
        data: [] as any[],
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 0,
          pages: 0,
        },
      };
    }
  }

  @Post('presets/:deviceId/:presetNumber/activate')
  async activatePreset(
    @Param('deviceId') deviceId: string,
    @Param('presetNumber') presetNumber: string,
  ) {
    try {
      this.logger.log(`Activating preset ${presetNumber} for device ${deviceId}`);

      const command = await this.cameraControlService.activatePreset(
        deviceId,
        parseInt(presetNumber),
      );

      return {
        success: true,
        message: `Preset ${presetNumber} activated successfully`,
        data: command,
      };
    } catch (error) {
      this.logger.error('Failed to activate preset:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to activate preset',
        data: null,
      };
    }
  }

  // =====================================================================
  // 카메라 세션 관리
  // =====================================================================

  @Post('sessions')
  @HttpCode(HttpStatus.CREATED)
  async createCameraSession(@Body() sessionDto: CreateCameraSessionDto) {
    try {
      this.logger.log(`Creating camera session: ${sessionDto.sessionType} for device ${sessionDto.deviceId}`);

      const session = await this.cameraControlService.createCameraSession(sessionDto);

      return {
        success: true,
        message: 'Camera session created successfully',
        data: session,
      };
    } catch (error) {
      this.logger.error('Failed to create camera session:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create camera session',
        data: null,
      };
    }
  }

  @Put('sessions/:sessionId/status')
  async updateCameraSessionStatus(
    @Param('sessionId') sessionId: string,
    @Body() updateDto: UpdateCameraSessionDto,
  ) {
    try {
      this.logger.log(`Updating camera session status: ${sessionId}`);

      const session = await this.cameraControlService.updateCameraSession(sessionId, updateDto);

      return {
        success: true,
        message: 'Camera session status updated successfully',
        data: session,
      };
    } catch (error) {
      this.logger.error('Failed to update camera session status:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update camera session status',
        data: null,
      };
    }
  }
}
