import { Controller, Get, Post, Put, Delete, Body, Param, Query, Logger } from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';
import { GrpcClientService } from '../../../../libs/grpc/client';

/* eslint-disable @typescript-eslint/no-explicit-any */
@ApiTags('Media Router - 미디어 라우터')
@Controller('api/v1/media-router')
export class MediaRouterProxyController {
  private readonly logger = new Logger(MediaRouterProxyController.name);

  constructor(
    private readonly gatewayService: GatewayService,

    private readonly grpcClientService: GrpcClientService,
  ) {}

  // Media Router Routes
  @Post('routes')
  @ApiOperation({ summary: '미디어 라우트 생성 (프록시)' })
  @ApiResponse({ status: 201, description: '라우트가 성공적으로 생성됨' })
  async createRoute(@Body() data: any) {
    this.logger.debug('Proxying POST request to media-router service: /routes');
    // gRPC 호출 시도
    try {
      const mediaRouterService = this.grpcClientService.getMediaRouterService();
      return await mediaRouterService.createRoute(data).toPromise();
    } catch (error) {
      this.logger.warn('gRPC call failed, falling back to HTTP proxy:', (error as Error).message);
      return this.gatewayService.proxyRequest('media-router', '/media-router/routes', 'POST', data);
    }
  }

  @Get('routes')
  @ApiOperation({ summary: '미디어 라우트 목록 조회 (프록시)' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'status', required: false, description: '라우트 상태' })
  @ApiResponse({ status: 200, description: '라우트 목록 조회 성공' })
  async listRoutes(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('sourceCameraId') sourceCameraId?: string,
    @Query('search') search?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    this.logger.debug('Proxying GET request to media-router service: /routes');

    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (status) queryParams.append('status', status);
    if (type) queryParams.append('type', type);
    if (sourceCameraId) queryParams.append('sourceCameraId', sourceCameraId);
    if (search) queryParams.append('search', search);
    if (sortBy) queryParams.append('sortBy', sortBy);
    if (sortOrder) queryParams.append('sortOrder', sortOrder);

    const queryString = queryParams.toString();
    const path = queryString ? `/media-router/routes?${queryString}` : '/media-router/routes';

    return this.gatewayService.proxyRequest('media-router', path, 'GET');
  }

  @Get('routes/:id')
  @ApiOperation({ summary: '특정 미디어 라우트 조회 (프록시)' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 조회 성공' })
  async getRoute(@Param('id') id: string) {
    this.logger.debug(`Proxying GET request to media-router service: /routes/${id}`);
    return this.gatewayService.proxyRequest('media-router', `/media-router/routes/${id}`, 'GET');
  }

  @Put('routes/:id')
  @ApiOperation({ summary: '미디어 라우트 수정 (프록시)' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 수정 성공' })
  async updateRoute(@Param('id') id: string, @Body() data: any) {
    this.logger.debug(`Proxying PUT request to media-router service: /routes/${id}`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/routes/${id}`,
      'PUT',
      data,
    );
  }

  @Delete('routes/:id')
  @ApiOperation({ summary: '미디어 라우트 삭제 (프록시)' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 삭제 성공' })
  async deleteRoute(@Param('id') id: string) {
    this.logger.debug(`Proxying DELETE request to media-router service: /routes/${id}`);
    return this.gatewayService.proxyRequest('media-router', `/media-router/routes/${id}`, 'DELETE');
  }

  @Post('routes/:id/activate')
  @ApiOperation({ summary: '미디어 라우트 활성화 (프록시)' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 활성화 성공' })
  async activateRoute(@Param('id') id: string) {
    this.logger.debug(`Proxying POST request to media-router service: /routes/${id}/activate`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/routes/${id}/activate`,
      'POST',
    );
  }

  @Post('routes/:id/deactivate')
  @ApiOperation({ summary: '미디어 라우트 비활성화 (프록시)' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 비활성화 성공' })
  async deactivateRoute(@Param('id') id: string) {
    this.logger.debug(`Proxying POST request to media-router service: /routes/${id}/deactivate`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/routes/${id}/deactivate`,
      'POST',
    );
  }

  @Get('routes/:id/status')
  @ApiOperation({ summary: '미디어 라우트 상태 조회 (프록시)' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 상태 조회 성공' })
  async getRouteStatus(@Param('id') id: string) {
    this.logger.debug(`Proxying GET request to media-router service: /routes/${id}/status`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/routes/${id}/status`,
      'GET',
    );
  }

  // Stream Management
  @Post('streams')
  @ApiOperation({ summary: '스트림 생성 (프록시)' })
  @ApiResponse({ status: 201, description: '스트림이 성공적으로 생성됨' })
  async createStream(@Body() data: any) {
    this.logger.debug('Proxying POST request to media-router service: /streams');
    return this.gatewayService.proxyRequest('media-router', '/media-router/streams', 'POST', data);
  }

  @Get('streams')
  @ApiOperation({ summary: '스트림 목록 조회 (프록시)' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'status', required: false, description: '스트림 상태' })
  @ApiQuery({ name: 'cameraId', required: false, description: '카메라 ID' })
  @ApiResponse({ status: 200, description: '스트림 목록 조회 성공' })
  async listStreams(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('cameraId') cameraId?: string,
    @Query('search') search?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    this.logger.debug('Proxying GET request to media-router service: /streams');

    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (status) queryParams.append('status', status);
    if (type) queryParams.append('type', type);
    if (cameraId) queryParams.append('cameraId', cameraId);
    if (search) queryParams.append('search', search);
    if (sortBy) queryParams.append('sortBy', sortBy);
    if (sortOrder) queryParams.append('sortOrder', sortOrder);

    const queryString = queryParams.toString();
    const path = queryString ? `/media-router/streams?${queryString}` : '/media-router/streams';

    return this.gatewayService.proxyRequest('media-router', path, 'GET');
  }

  @Get('streams/:id')
  @ApiOperation({ summary: '특정 스트림 조회 (프록시)' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 조회 성공' })
  async getStream(@Param('id') id: string) {
    this.logger.debug(`Proxying GET request to media-router service: /streams/${id}`);
    return this.gatewayService.proxyRequest('media-router', `/media-router/streams/${id}`, 'GET');
  }

  @Put('streams/:id')
  @ApiOperation({ summary: '스트림 수정 (프록시)' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 수정 성공' })
  async updateStream(@Param('id') id: string, @Body() data: any) {
    this.logger.debug(`Proxying PUT request to media-router service: /streams/${id}`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/streams/${id}`,
      'PUT',
      data,
    );
  }

  @Delete('streams/:id')
  @ApiOperation({ summary: '스트림 삭제 (프록시)' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 삭제 성공' })
  async deleteStream(@Param('id') id: string) {
    this.logger.debug(`Proxying DELETE request to media-router service: /streams/${id}`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/streams/${id}`,
      'DELETE',
    );
  }

  @Post('streams/:id/start')
  @ApiOperation({ summary: '스트림 시작 (프록시)' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 시작 성공' })
  async startStream(@Param('id') id: string) {
    this.logger.debug(`Proxying POST request to media-router service: /streams/${id}/start`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/streams/${id}/start`,
      'POST',
    );
  }

  @Post('streams/:id/stop')
  @ApiOperation({ summary: '스트림 중지 (프록시)' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 중지 성공' })
  async stopStream(@Param('id') id: string) {
    this.logger.debug(`Proxying POST request to media-router service: /streams/${id}/stop`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/streams/${id}/stop`,
      'POST',
    );
  }

  @Get('streams/:id/status')
  @ApiOperation({ summary: '스트림 상태 조회 (프록시)' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 상태 조회 성공' })
  async getStreamStatus(@Param('id') id: string) {
    this.logger.debug(`Proxying GET request to media-router service: /streams/${id}/status`);
    return this.gatewayService.proxyRequest(
      'media-router',
      `/media-router/streams/${id}/status`,
      'GET',
    );
  }

  @Get('streams/:id/metrics')
  @ApiOperation({ summary: '스트림 메트릭 조회 (프록시)' })
  @ApiParam({ name: 'id', description: '스트림 ID' })
  @ApiQuery({ name: 'period', required: false, description: '조회 기간 (1h, 24h, 7d)' })
  @ApiResponse({ status: 200, description: '스트림 메트릭 조회 성공' })
  async getStreamMetrics(@Param('id') id: string, @Query('period') period?: string) {
    this.logger.debug(`Proxying GET request to media-router service: /streams/${id}/metrics`);

    const queryParams = new URLSearchParams();
    if (period) queryParams.append('period', period);

    const queryString = queryParams.toString();
    const path = queryString
      ? `/media-router/streams/${id}/metrics?${queryString}`
      : `/media-router/streams/${id}/metrics`;

    return this.gatewayService.proxyRequest('media-router', path, 'GET');
  }
}
