import { Controller, Get, Post, Param, Query, UseGuards, Logger } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard, ROLES_KEY } from '../guards/roles.guard';
import { SetMetadata } from '@nestjs/common';

// Decorators
const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Controller('v1/wza-monitor')
@ApiTags('WZA Monitor Service Proxy')
@UseGuards(ThrottlerGuard, AuthGuard, RolesGuard)
@ApiBearerAuth()
export class WzaMonitorProxyController {
  private readonly logger = new Logger(WzaMonitorProxyController.name);

  constructor() {}

  @Get('nodes')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get list of Wowza nodes' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Nodes retrieved successfully' })
  async getNodes(@Query('page') page = 1, @Query('limit') limit = 10) {
    // Mock response for now
    return {
      data: [],
      total: 0,
      page,
      limit,
    };
  }

  @Get('nodes/:id')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get node by ID' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'Node retrieved successfully' })
  async getNode(@Param('id') id: string) {
    // Mock response for now
    return {
      id,
      name: 'Wowza Node',
      hostname: 'node.example.com',
      port: 8088,
      status: 'ONLINE',
      createdAt: new Date().toISOString(),
    };
  }

  @Get('nodes/:id/metrics')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get node metrics' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'Node metrics retrieved successfully' })
  async getNodeMetrics(@Param('id') id: string) {
    // Mock response for now
    return {
      nodeId: id,
      timestamp: new Date().toISOString(),
      cpu: 45.2,
      memory: 67.8,
      disk: 23.1,
      network: {
        bytesIn: 1024000,
        bytesOut: 2048000,
      },
    };
  }

  @Get('nodes/:id/status')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get node status' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'Node status retrieved successfully' })
  async getNodeStatus(@Param('id') id: string) {
    // Mock response for now
    return {
      nodeId: id,
      status: 'ONLINE',
      uptime: 86400,
      lastCheck: new Date().toISOString(),
      health: 'GOOD',
    };
  }

  @Post('nodes/:id/collect-metrics')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Trigger metrics collection for node' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'Metrics collection triggered successfully' })
  async collectMetrics(@Param('id') id: string) {
    // Mock response for now
    return {
      success: true,
      message: 'Metrics collection triggered successfully',
      nodeId: id,
    };
  }

  @Get('metrics/latest')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get latest metrics for all nodes' })
  @ApiResponse({ status: 200, description: 'Latest metrics retrieved successfully' })
  async getLatestMetrics() {
    // Mock response for now
    return {
      timestamp: new Date().toISOString(),
      nodes: [],
    };
  }

  @Get('health')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get monitoring service health' })
  @ApiResponse({ status: 200, description: 'Health status retrieved successfully' })
  async getHealth() {
    // Mock response for now
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
    };
  }
}
