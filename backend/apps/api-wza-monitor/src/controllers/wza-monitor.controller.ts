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
import { WzaMonitorService } from '../services/wza-monitor.service';
import {
  WowzaServer,
  Stream,
  ServerHealth,
  StreamHealth,
  Alert,
  MonitoringConfig,
} from '@libs/entities/wza-monitor-service';
import { Logger } from '@nestjs/common';

@Controller('wza-monitor')
export class WzaMonitorController {
  private readonly logger = new Logger(WzaMonitorController.name);

  constructor(private readonly wzaMonitorService: WzaMonitorService) {}

  // =====================================================================
  // Health Check
  // =====================================================================

  @Get('health')
  async healthCheck() {
    return {
      success: true,
      message: 'WZA Monitor Service is healthy',
      timestamp: new Date().toISOString(),
      service: 'wza-monitor-service',
    };
  }

  // =====================================================================
  // Server Management
  // =====================================================================

  @Post('servers')
  @HttpCode(HttpStatus.CREATED)
  async createServer(@Body() data: Partial<WowzaServer>) {
    try {
      this.logger.log('Creating new Wowza server');

      const server = await this.wzaMonitorService.createServer(data);

      return {
        success: true,
        message: 'Server created successfully',
        data: server,
      };
    } catch (error) {
      this.logger.error('Failed to create server:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create server',
        data: null as any,
      };
    }
  }

  @Get('servers/list')
  async listServers(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    try {
      this.logger.log('Listing Wowza servers');

      const result = await this.wzaMonitorService.listServers(
        parseInt(page),
        parseInt(limit),
        search,
        status as any,
      );

      return {
        success: true,
        message: 'Servers retrieved successfully',
        data: result.servers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list servers:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list servers',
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

  @Get('servers/:id')
  async getServer(@Param('id') id: string) {
    try {
      this.logger.log(`Getting server: ${id}`);

      const server = await this.wzaMonitorService.getServer(id);

      return {
        success: true,
        message: 'Server retrieved successfully',
        data: server,
      };
    } catch (error) {
      this.logger.error('Failed to get server:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get server',
        data: null as any,
      };
    }
  }

  @Put('servers/:id')
  async updateServer(@Param('id') id: string, @Body() data: Partial<WowzaServer>) {
    try {
      this.logger.log(`Updating server: ${id}`);

      const server = await this.wzaMonitorService.updateServer(id, data);

      return {
        success: true,
        message: 'Server updated successfully',
        data: server,
      };
    } catch (error) {
      this.logger.error('Failed to update server:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update server',
        data: null as any,
      };
    }
  }

  @Delete('servers/:id')
  async deleteServer(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting server: ${id}`);

      await this.wzaMonitorService.deleteServer(id);

      return {
        success: true,
        message: 'Server deleted successfully',
        data: { id },
      };
    } catch (error) {
      this.logger.error('Failed to delete server:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete server',
        data: null as any,
      };
    }
  }

  // =====================================================================
  // Stream Management
  // =====================================================================

  @Post('streams')
  @HttpCode(HttpStatus.CREATED)
  async createStream(@Body() data: Partial<Stream>) {
    try {
      this.logger.log('Creating new stream');

      const stream = await this.wzaMonitorService.createStream(data);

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
        data: null as any,
      };
    }
  }

  @Get('streams/list')
  async listStreams(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('search') search?: string,
    @Query('serverId') serverId?: string,
    @Query('status') status?: string,
  ) {
    try {
      this.logger.log('Listing streams');

      const result = await this.wzaMonitorService.listStreams(
        parseInt(page),
        parseInt(limit),
        search,
        serverId,
        status as any,
      );

      return {
        success: true,
        message: 'Streams retrieved successfully',
        data: result.streams,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list streams:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list streams',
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

  @Get('streams/:id')
  async getStream(@Param('id') id: string) {
    try {
      this.logger.log(`Getting stream: ${id}`);

      const stream = await this.wzaMonitorService.getStream(id);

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
        data: null as any,
      };
    }
  }

  @Put('streams/:id')
  async updateStream(@Param('id') id: string, @Body() data: Partial<Stream>) {
    try {
      this.logger.log(`Updating stream: ${id}`);

      const stream = await this.wzaMonitorService.updateStream(id, data);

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
        data: null as any,
      };
    }
  }

  @Delete('streams/:id')
  async deleteStream(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting stream: ${id}`);

      await this.wzaMonitorService.deleteStream(id);

      return {
        success: true,
        message: 'Stream deleted successfully',
        data: { id },
      };
    } catch (error) {
      this.logger.error('Failed to delete stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete stream',
        data: null as any,
      };
    }
  }

  // =====================================================================
  // Health Monitoring
  // =====================================================================

  @Get('servers/:serverId/health')
  async getServerHealth(@Param('serverId') serverId: string) {
    try {
      this.logger.log(`Getting server health: ${serverId}`);

      const health = await this.wzaMonitorService.getServerHealth(serverId);

      return {
        success: true,
        message: 'Server health retrieved successfully',
        data: health,
      };
    } catch (error) {
      this.logger.error('Failed to get server health:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get server health',
        data: null as any,
      };
    }
  }

  @Get('servers/:serverId/health/history')
  async listServerHealth(
    @Param('serverId') serverId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    try {
      this.logger.log(`Listing server health history: ${serverId}`);

      const result = await this.wzaMonitorService.listServerHealth(
        parseInt(page),
        parseInt(limit),
        serverId,
      );

      return {
        success: true,
        message: 'Server health history retrieved successfully',
        data: result.healthRecords,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list server health history:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list server health history',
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

  @Get('streams/:streamId/health')
  async getStreamHealth(@Param('streamId') streamId: string) {
    try {
      this.logger.log(`Getting stream health: ${streamId}`);

      const health = await this.wzaMonitorService.getStreamHealth(streamId);

      return {
        success: true,
        message: 'Stream health retrieved successfully',
        data: health,
      };
    } catch (error) {
      this.logger.error('Failed to get stream health:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get stream health',
        data: null as any,
      };
    }
  }

  @Get('streams/:streamId/health/history')
  async listStreamHealth(
    @Param('streamId') streamId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    try {
      this.logger.log(`Listing stream health history: ${streamId}`);

      const result = await this.wzaMonitorService.listStreamHealth(
        parseInt(page),
        parseInt(limit),
        streamId,
      );

      return {
        success: true,
        message: 'Stream health history retrieved successfully',
        data: result.healthRecords,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list stream health history:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list stream health history',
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

  // =====================================================================
  // Metrics
  // =====================================================================

  @Get('metrics')
  async getMetrics(
    @Query('serverId') serverId?: string,
    @Query('streamId') streamId?: string,
    @Query('type') type?: string,
    @Query('startTime') startTime?: string,
    @Query('endTime') endTime?: string,
    @Query('limit') limit: string = '100',
  ) {
    try {
      this.logger.log('Getting metrics');

      const metrics = await this.wzaMonitorService.getMetrics(
        serverId,
        streamId,
        type as any,
        startTime ? new Date(startTime) : undefined,
        endTime ? new Date(endTime) : undefined,
        parseInt(limit),
      );

      return {
        success: true,
        message: 'Metrics retrieved successfully',
        data: metrics,
      };
    } catch (error) {
      this.logger.error('Failed to get metrics:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get metrics',
        data: [] as any[],
      };
    }
  }

  // =====================================================================
  // Alerts
  // =====================================================================

  @Get('alerts')
  async listAlerts(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('serverId') serverId?: string,
    @Query('streamId') streamId?: string,
    @Query('level') level?: string,
    @Query('isResolved') isResolved?: string,
  ) {
    try {
      this.logger.log('Listing alerts');

      const result = await this.wzaMonitorService.listAlerts(
        parseInt(page),
        parseInt(limit),
        serverId,
        streamId,
        level as any,
        isResolved ? isResolved === 'true' : undefined,
      );

      return {
        success: true,
        message: 'Alerts retrieved successfully',
        data: result.alerts,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list alerts:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list alerts',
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

  @Put('alerts/:id/resolve')
  async resolveAlert(@Param('id') id: string) {
    try {
      this.logger.log(`Resolving alert: ${id}`);

      const alert = await this.wzaMonitorService.resolveAlert(id);

      return {
        success: true,
        message: 'Alert resolved successfully',
        data: alert,
      };
    } catch (error) {
      this.logger.error('Failed to resolve alert:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to resolve alert',
        data: null as any,
      };
    }
  }

  // =====================================================================
  // Monitoring Configuration
  // =====================================================================

  @Get('servers/:serverId/config')
  async getMonitoringConfig(@Param('serverId') serverId: string) {
    try {
      this.logger.log(`Getting monitoring config: ${serverId}`);

      const config = await this.wzaMonitorService.getMonitoringConfig(serverId);

      return {
        success: true,
        message: 'Monitoring config retrieved successfully',
        data: config,
      };
    } catch (error) {
      this.logger.error('Failed to get monitoring config:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get monitoring config',
        data: null as any,
      };
    }
  }

  @Put('servers/:serverId/config')
  async updateMonitoringConfig(
    @Param('serverId') serverId: string,
    @Body() data: Partial<MonitoringConfig>,
  ) {
    try {
      this.logger.log(`Updating monitoring config: ${serverId}`);

      const config = await this.wzaMonitorService.updateMonitoringConfig(serverId, data);

      return {
        success: true,
        message: 'Monitoring config updated successfully',
        data: config,
      };
    } catch (error) {
      this.logger.error('Failed to update monitoring config:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update monitoring config',
        data: null as any,
      };
    }
  }
}
