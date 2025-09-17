import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard, ROLES_KEY } from '../guards/roles.guard';
import { SetMetadata } from '@nestjs/common';
import { GatewayService } from '../services/gateway.service';
import { AuthenticatedUser } from '../guards/auth.guard';

// Decorators
const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
const RequireSuperAdmin = () => SetMetadata('requireSuperAdmin', true);

@ApiTags('WZA Monitor Service Proxy')
@Controller('api/v1/wza-monitor')
@UseGuards(ThrottlerGuard, AuthGuard, RolesGuard)
@ApiBearerAuth()
export class WzaMonitorProxyController {
  private readonly logger = new Logger(WzaMonitorProxyController.name);

  constructor(private readonly gatewayService: GatewayService) {}

  @Get('nodes')
  @Roles('admin', 'super-admin', 'wza-monitor', 'camera-manager')
  @ApiOperation({ summary: 'Get list of WZA nodes' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiResponse({ status: 200, description: 'WZA nodes retrieved successfully' })
  async getNodes(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`WZA nodes list request by user ${user.email}`);
    
    return this.gatewayService.routeWzaMonitorRequest('ListNodes', {
      page: parseInt(query.page) || 1,
      page_size: parseInt(query.pageSize) || 20,
      status: query.status,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('nodes/:id')
  @Roles('admin', 'super-admin', 'wza-monitor', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Get WZA node by ID' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'WZA node retrieved successfully' })
  @ApiResponse({ status: 404, description: 'WZA node not found' })
  async getNode(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`WZA node get request by user ${user.email} for node ${id}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetNode', { id }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('nodes/:id/status')
  @Roles('admin', 'super-admin', 'wza-monitor', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Get WZA node status' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'WZA node status retrieved successfully' })
  @ApiResponse({ status: 404, description: 'WZA node not found' })
  async getNodeStatus(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`WZA node status request by user ${user.email} for node ${id}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetNodeStatus', { node_id: id }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('nodes/:id/metrics')
  @Roles('admin', 'super-admin', 'wza-monitor', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Get WZA node metrics' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiQuery({ name: 'timeRange', required: false, type: String })
  @ApiQuery({ name: 'metricType', required: false, type: String })
  @ApiResponse({ status: 200, description: 'WZA node metrics retrieved successfully' })
  async getNodeMetrics(@Param('id') id: string, @Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`WZA node metrics request by user ${user.email} for node ${id}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetMetrics', {
      node_id: id,
      time_range: query.timeRange || '1h',
      metric_type: query.metricType,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('nodes/:id/metrics/latest')
  @Roles('admin', 'super-admin', 'wza-monitor', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Get latest WZA node metrics' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'Latest WZA node metrics retrieved successfully' })
  async getLatestNodeMetrics(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Latest WZA node metrics request by user ${user.email} for node ${id}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetLatestMetrics', {
      node_id: id,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('nodes/:id/statistics')
  @Roles('admin', 'super-admin', 'wza-monitor', 'camera-manager')
  @ApiOperation({ summary: 'Get WZA node statistics' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiQuery({ name: 'period', required: false, type: String })
  @ApiResponse({ status: 200, description: 'WZA node statistics retrieved successfully' })
  async getNodeStatistics(@Param('id') id: string, @Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`WZA node statistics request by user ${user.email} for node ${id}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetNodeStatistics', {
      node_id: id,
      period: query.period || '24h',
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('nodes/:id/dashboard')
  @Roles('admin', 'super-admin', 'wza-monitor', 'camera-manager')
  @ApiOperation({ summary: 'Get WZA node dashboard data' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'WZA node dashboard retrieved successfully' })
  async getNodeDashboard(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`WZA node dashboard request by user ${user.email} for node ${id}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetNodeDashboard', {
      node_id: id,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('statistics')
  @Roles('admin', 'super-admin', 'wza-monitor')
  @ApiOperation({ summary: 'Get global WZA monitor statistics' })
  @ApiQuery({ name: 'period', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Global WZA monitor statistics retrieved successfully' })
  async getGlobalStatistics(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Global WZA monitor statistics request by user ${user.email}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetGlobalStatistics', {
      period: query.period || '24h',
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('dashboard')
  @Roles('admin', 'super-admin', 'wza-monitor')
  @ApiOperation({ summary: 'Get global WZA monitor dashboard' })
  @ApiResponse({ status: 200, description: 'Global WZA monitor dashboard retrieved successfully' })
  async getGlobalDashboard(@Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Global WZA monitor dashboard request by user ${user.email}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetGlobalDashboard', {}, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('health')
  @Roles('admin', 'super-admin', 'wza-monitor')
  @ApiOperation({ summary: 'Get WZA monitor service health' })
  @ApiResponse({ status: 200, description: 'WZA monitor service health retrieved successfully' })
  async getServiceHealth(@Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`WZA monitor service health request by user ${user.email}`);
    
    return this.gatewayService.routeWzaMonitorRequest('GetServiceHealth', {}, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('nodes/:id/collect')
  @Roles('admin', 'super-admin', 'wza-monitor')
  @ApiOperation({ summary: 'Trigger manual metrics collection for WZA node' })
  @ApiParam({ name: 'id', description: 'Node ID' })
  @ApiResponse({ status: 200, description: 'Manual metrics collection triggered successfully' })
  async triggerMetricsCollection(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Manual metrics collection request by user ${user.email} for node ${id}`);
    
    return this.gatewayService.routeWzaMonitorRequest('TriggerMetricsCollection', {
      node_id: id,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
