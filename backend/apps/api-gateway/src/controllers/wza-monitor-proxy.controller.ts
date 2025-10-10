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
  Logger,
} from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';

/* eslint-disable @typescript-eslint/no-explicit-any */
@ApiTags('WZA Monitor - Wowza 모니터링')
@Controller('api/v1/wza-monitor')
export class WzaMonitorProxyController {
  private readonly logger = new Logger(WzaMonitorProxyController.name);

  constructor(private readonly gatewayService: GatewayService) {}

  // =====================================================================
  // Health Check
  // =====================================================================

  @Get('health')
  @ApiOperation({ summary: 'WZA Monitor 서비스 상태 확인' })
  @ApiResponse({ status: 200, description: '서비스 상태 정보' })
  async healthCheck() {
    this.logger.debug('Proxying GET request to wza-monitor service: /health');
    return this.gatewayService.proxyRequest('wza-monitor', '/wza-monitor/health', 'GET');
  }

  // =====================================================================
  // Server Management
  // =====================================================================

  @Post('servers')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '새로운 Wowza 서버 생성' })
  @ApiResponse({ status: 201, description: '서버가 성공적으로 생성됨' })
  async createServer(@Body() data: any) {
    this.logger.debug('Proxying POST request to wza-monitor service: /servers');
    return this.gatewayService.proxyRequest('wza-monitor', '/wza-monitor/servers', 'POST', data);
  }

  @Get('servers')
  @ApiOperation({ summary: 'Wowza 서버 목록 조회' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수' })
  @ApiQuery({ name: 'search', required: false, description: '검색어' })
  @ApiQuery({ name: 'status', required: false, description: '서버 상태' })
  @ApiResponse({ status: 200, description: '서버 목록' })
  async listServers(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    this.logger.debug('Proxying GET request to wza-monitor service: /servers');
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (search) queryParams.append('search', search);
    if (status) queryParams.append('status', status);

    const queryString = queryParams.toString();
    const path = queryString ? `/wza-monitor/servers?${queryString}` : '/wza-monitor/servers';
    return this.gatewayService.proxyRequest('wza-monitor', path, 'GET');
  }

  @Get('servers/:id')
  @ApiOperation({ summary: '특정 Wowza 서버 조회' })
  @ApiParam({ name: 'id', description: '서버 ID' })
  @ApiResponse({ status: 200, description: '서버 정보' })
  async getServer(@Param('id') id: string) {
    this.logger.debug(`Proxying GET request to wza-monitor service: /servers/${id}`);
    return this.gatewayService.proxyRequest('wza-monitor', `/wza-monitor/servers/${id}`, 'GET');
  }

  @Put('servers/:id')
  @ApiOperation({ summary: 'Wowza 서버 정보 업데이트' })
  @ApiParam({ name: 'id', description: '서버 ID' })
  @ApiResponse({ status: 200, description: '서버가 성공적으로 업데이트됨' })
  async updateServer(@Param('id') id: string, @Body() data: any) {
    this.logger.debug(`Proxying PUT request to wza-monitor service: /servers/${id}`);
    return this.gatewayService.proxyRequest(
      'wza-monitor',
      `/wza-monitor/servers/${id}`,
      'PUT',
      data,
    );
  }

  @Delete('servers/:id')
  @ApiOperation({ summary: 'Wowza 서버 삭제' })
  @ApiParam({ name: 'id', description: '서버 ID' })
  @ApiResponse({ status: 200, description: '서버가 성공적으로 삭제됨' })
  async deleteServer(@Param('id') id: string) {
    this.logger.debug(`Proxying DELETE request to wza-monitor service: /servers/${id}`);
    return this.gatewayService.proxyRequest('wza-monitor', `/wza-monitor/servers/${id}`, 'DELETE');
  }

  // =====================================================================
  // Stream Management
  // =====================================================================

  @Post('streams')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '새로운 스트림 생성' })
  @ApiResponse({ status: 201, description: '스트림이 성공적으로 생성됨' })
  async createStream(@Body() data: any) {
    this.logger.debug('Proxying POST request to wza-monitor service: /streams');
    return this.gatewayService.proxyRequest('wza-monitor', '/wza-monitor/streams', 'POST', data);
  }

  @Get('streams')
  @ApiOperation({ summary: '스트림 목록 조회' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수' })
  @ApiQuery({ name: 'search', required: false, description: '검색어' })
  @ApiQuery({ name: 'serverId', required: false, description: '서버 ID' })
  @ApiQuery({ name: 'status', required: false, description: '스트림 상태' })
  @ApiResponse({ status: 200, description: '스트림 목록' })
  async listStreams(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('serverId') serverId?: string,
    @Query('status') status?: string,
  ) {
    this.logger.debug('Proxying GET request to wza-monitor service: /streams');
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (search) queryParams.append('search', search);
    if (serverId) queryParams.append('serverId', serverId);
    if (status) queryParams.append('status', status);

    const queryString = queryParams.toString();
    const path = queryString ? `/wza-monitor/streams?${queryString}` : '/wza-monitor/streams';
    return this.gatewayService.proxyRequest('wza-monitor', path, 'GET');
  }

  @Get('streams/:id')
  @ApiOperation({ summary: '특정 스트림 조회' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 정보' })
  async getStream(@Param('id') id: string) {
    this.logger.debug(`Proxying GET request to wza-monitor service: /streams/${id}`);
    return this.gatewayService.proxyRequest('wza-monitor', `/wza-monitor/streams/${id}`, 'GET');
  }

  @Put('streams/:id')
  @ApiOperation({ summary: '스트림 정보 업데이트' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림이 성공적으로 업데이트됨' })
  async updateStream(@Param('id') id: string, @Body() data: any) {
    this.logger.debug(`Proxying PUT request to wza-monitor service: /streams/${id}`);
    return this.gatewayService.proxyRequest(
      'wza-monitor',
      `/wza-monitor/streams/${id}`,
      'PUT',
      data,
    );
  }

  @Delete('streams/:id')
  @ApiOperation({ summary: '스트림 삭제' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림이 성공적으로 삭제됨' })
  async deleteStream(@Param('id') id: string) {
    this.logger.debug(`Proxying DELETE request to wza-monitor service: /streams/${id}`);
    return this.gatewayService.proxyRequest('wza-monitor', `/wza-monitor/streams/${id}`, 'DELETE');
  }

  // =====================================================================
  // Health Monitoring
  // =====================================================================

  @Get('servers/:serverId/health')
  @ApiOperation({ summary: '서버 상태 정보 조회' })
  @ApiParam({ name: 'serverId', description: '서버 ID' })
  @ApiResponse({ status: 200, description: '서버 상태 정보' })
  async getServerHealth(@Param('serverId') serverId: string) {
    this.logger.debug(`Proxying GET request to wza-monitor service: /servers/${serverId}/health`);
    return this.gatewayService.proxyRequest(
      'wza-monitor',
      `/wza-monitor/servers/${serverId}/health`,
      'GET',
    );
  }

  @Get('servers/:serverId/health/history')
  @ApiOperation({ summary: '서버 상태 이력 조회' })
  @ApiParam({ name: 'serverId', description: '서버 ID' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수' })
  @ApiResponse({ status: 200, description: '서버 상태 이력' })
  async listServerHealth(
    @Param('serverId') serverId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    this.logger.debug(
      `Proxying GET request to wza-monitor service: /servers/${serverId}/health/history`,
    );
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);

    const queryString = queryParams.toString();
    const path = queryString
      ? `/wza-monitor/servers/${serverId}/health/history?${queryString}`
      : `/wza-monitor/servers/${serverId}/health/history`;
    return this.gatewayService.proxyRequest('wza-monitor', path, 'GET');
  }

  @Get('streams/:streamId/health')
  @ApiOperation({ summary: '스트림 상태 정보 조회' })
  @ApiParam({ name: 'streamId', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 상태 정보' })
  async getStreamHealth(@Param('streamId') streamId: string) {
    this.logger.debug(`Proxying GET request to wza-monitor service: /streams/${streamId}/health`);
    return this.gatewayService.proxyRequest(
      'wza-monitor',
      `/wza-monitor/streams/${streamId}/health`,
      'GET',
    );
  }

  @Get('streams/:streamId/health/history')
  @ApiOperation({ summary: '스트림 상태 이력 조회' })
  @ApiParam({ name: 'streamId', description: '스트림 ID' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수' })
  @ApiResponse({ status: 200, description: '스트림 상태 이력' })
  async listStreamHealth(
    @Param('streamId') streamId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    this.logger.debug(
      `Proxying GET request to wza-monitor service: /streams/${streamId}/health/history`,
    );
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);

    const queryString = queryParams.toString();
    const path = queryString
      ? `/wza-monitor/streams/${streamId}/health/history?${queryString}`
      : `/wza-monitor/streams/${streamId}/health/history`;
    return this.gatewayService.proxyRequest('wza-monitor', path, 'GET');
  }

  // =====================================================================
  // Metrics
  // =====================================================================

  @Get('metrics')
  @ApiOperation({ summary: '메트릭 조회' })
  @ApiQuery({ name: 'serverId', required: false, description: '서버 ID' })
  @ApiQuery({ name: 'streamId', required: false, description: '스트림 ID' })
  @ApiQuery({ name: 'type', required: false, description: '메트릭 타입' })
  @ApiQuery({ name: 'startTime', required: false, description: '시작 시간' })
  @ApiQuery({ name: 'endTime', required: false, description: '종료 시간' })
  @ApiQuery({ name: 'limit', required: false, description: '제한 수' })
  @ApiResponse({ status: 200, description: '메트릭 데이터' })
  async getMetrics(
    @Query('serverId') serverId?: string,
    @Query('streamId') streamId?: string,
    @Query('type') type?: string,
    @Query('startTime') startTime?: string,
    @Query('endTime') endTime?: string,
    @Query('limit') limit?: string,
  ) {
    this.logger.debug('Proxying GET request to wza-monitor service: /metrics');
    const queryParams = new URLSearchParams();
    if (serverId) queryParams.append('serverId', serverId);
    if (streamId) queryParams.append('streamId', streamId);
    if (type) queryParams.append('type', type);
    if (startTime) queryParams.append('startTime', startTime);
    if (endTime) queryParams.append('endTime', endTime);
    if (limit) queryParams.append('limit', limit);

    const queryString = queryParams.toString();
    const path = queryString ? `/wza-monitor/metrics?${queryString}` : '/wza-monitor/metrics';
    return this.gatewayService.proxyRequest('wza-monitor', path, 'GET');
  }

  // =====================================================================
  // Alerts
  // =====================================================================

  @Get('alerts')
  @ApiOperation({ summary: '알림 목록 조회' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수' })
  @ApiQuery({ name: 'serverId', required: false, description: '서버 ID' })
  @ApiQuery({ name: 'streamId', required: false, description: '스트림 ID' })
  @ApiQuery({ name: 'level', required: false, description: '알림 레벨' })
  @ApiQuery({ name: 'isResolved', required: false, description: '해결 여부' })
  @ApiResponse({ status: 200, description: '알림 목록' })
  async listAlerts(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('serverId') serverId?: string,
    @Query('streamId') streamId?: string,
    @Query('level') level?: string,
    @Query('isResolved') isResolved?: string,
  ) {
    this.logger.debug('Proxying GET request to wza-monitor service: /alerts');
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (serverId) queryParams.append('serverId', serverId);
    if (streamId) queryParams.append('streamId', streamId);
    if (level) queryParams.append('level', level);
    if (isResolved) queryParams.append('isResolved', isResolved);

    const queryString = queryParams.toString();
    const path = queryString ? `/wza-monitor/alerts?${queryString}` : '/wza-monitor/alerts';
    return this.gatewayService.proxyRequest('wza-monitor', path, 'GET');
  }

  @Put('alerts/:id/resolve')
  @ApiOperation({ summary: '알림 해결' })
  @ApiParam({ name: 'id', description: '알림 ID' })
  @ApiResponse({ status: 200, description: '알림이 성공적으로 해결됨' })
  async resolveAlert(@Param('id') id: string) {
    this.logger.debug(`Proxying PUT request to wza-monitor service: /alerts/${id}/resolve`);
    return this.gatewayService.proxyRequest(
      'wza-monitor',
      `/wza-monitor/alerts/${id}/resolve`,
      'PUT',
    );
  }

  // =====================================================================
  // Monitoring Configuration
  // =====================================================================

  @Get('servers/:serverId/config')
  @ApiOperation({ summary: '모니터링 설정 조회' })
  @ApiParam({ name: 'serverId', description: '서버 ID' })
  @ApiResponse({ status: 200, description: '모니터링 설정' })
  async getMonitoringConfig(@Param('serverId') serverId: string) {
    this.logger.debug(`Proxying GET request to wza-monitor service: /servers/${serverId}/config`);
    return this.gatewayService.proxyRequest(
      'wza-monitor',
      `/wza-monitor/servers/${serverId}/config`,
      'GET',
    );
  }

  @Put('servers/:serverId/config')
  @ApiOperation({ summary: '모니터링 설정 업데이트' })
  @ApiParam({ name: 'serverId', description: '서버 ID' })
  @ApiResponse({ status: 200, description: '모니터링 설정이 성공적으로 업데이트됨' })
  async updateMonitoringConfig(@Param('serverId') serverId: string, @Body() data: any) {
    this.logger.debug(`Proxying PUT request to wza-monitor service: /servers/${serverId}/config`);
    return this.gatewayService.proxyRequest(
      'wza-monitor',
      `/wza-monitor/servers/${serverId}/config`,
      'PUT',
      data,
    );
  }
}
