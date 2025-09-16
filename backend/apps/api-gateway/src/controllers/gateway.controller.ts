import { Controller, Get, Post, Put, Delete, Body, Param, Query, Headers, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiSecurity, ApiHeader } from '@nestjs/swagger';
import { 
  JwtAuthGuard, 
  ApiKeyGuard, 
  ResponseUtil,
  RateLimit,
  RateLimitOptions,
  CurrentUser
} from '@libs/common';
import { UserPayload } from '@libs/common/types';
import { normOffsetFromString, normLimit } from '@libs/common/utils';
import { GatewayService } from '../services/gateway.service';

/**
 * Gateway Controller
 * 
 * @description
 * - 게이트웨이의 메인 컨트롤러
 * - API 라우팅 및 서비스 관리
 * - 인증 및 인가 처리
 */
@ApiTags('Gateway')
@Controller('gateway')
@UseGuards(ApiKeyGuard) // API 키 인증 필수
export class GatewayController {
  constructor(private readonly gatewayService: GatewayService) {}

  /**
   * 게이트웨이 상태 조회
   */
  @Get('status')
  @ApiOperation({ summary: '게이트웨이 상태 조회' })
  @ApiResponse({ status: 200, description: '게이트웨이 상태 정보' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async getStatus() {
    const status = await this.gatewayService.getGatewayStatus();
    return ResponseUtil.success(status, '게이트웨이 상태 조회 성공');
  }

  /**
   * 등록된 서비스 목록 조회
   */
  @Get('services')
  @ApiOperation({ summary: '등록된 서비스 목록 조회' })
  @ApiResponse({ status: 200, description: '서비스 목록' })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @RateLimit(RateLimitOptions.STRICT)
  async getServices(
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: UserPayload,
  ) {
    const normalizedOffset = normOffsetFromString(offset);
    const normalizedLimit = normLimit(limit);
    
    const services = await this.gatewayService.getRegisteredServices();
    return ResponseUtil.list(services, normalizedOffset.page, normalizedLimit.pageSize, services.length);
  }

  /**
   * 특정 서비스 상태 조회
   */
  @Get('services/:serviceName/health')
  @ApiOperation({ summary: '특정 서비스 헬스체크' })
  @ApiResponse({ status: 200, description: '서비스 헬스 상태' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async getServiceHealth(@Param('serviceName') serviceName: string) {
    const healthStatus = await this.gatewayService.checkServiceHealth(serviceName);
    return ResponseUtil.success(healthStatus, `${serviceName} 서비스 헬스 상태 조회 성공`);
  }

  /**
   * 라우팅 규칙 조회
   */
  @Get('routes')
  @ApiOperation({ summary: '라우팅 규칙 조회' })
  @ApiResponse({ status: 200, description: '라우팅 규칙 목록' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async getRoutes() {
    const routes = await this.gatewayService.getRoutingRules();
    return ResponseUtil.success(routes, '라우팅 규칙 조회 성공');
  }

  /**
   * 서비스 등록
   */
  @Post('services')
  @ApiOperation({ summary: '새 서비스 등록' })
  @ApiResponse({ status: 201, description: '서비스 등록 완료' })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @RateLimit(RateLimitOptions.STRICT)
  async registerService(
    @Body() serviceData: any,
    @CurrentUser() user?: UserPayload,
  ) {
    const result = await this.gatewayService.registerService(serviceData);
    return ResponseUtil.created(result, '서비스 등록 완료');
  }

  /**
   * 서비스 등록 해제
   */
  @Delete('services/:serviceName')
  @ApiOperation({ summary: '서비스 등록 해제' })
  @ApiResponse({ status: 200, description: '서비스 등록 해제 완료' })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @RateLimit(RateLimitOptions.STRICT)
  async unregisterService(
    @Param('serviceName') serviceName: string,
    @CurrentUser() user?: UserPayload,
  ) {
    const result = await this.gatewayService.unregisterService(serviceName);
    return ResponseUtil.success(result, '서비스 등록 해제 완료');
  }

  /**
   * 게이트웨이 메트릭 조회
   */
  @Get('metrics')
  @ApiOperation({ summary: '게이트웨이 메트릭 조회' })
  @ApiResponse({ status: 200, description: '게이트웨이 메트릭 정보' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async getMetrics() {
    const metrics = await this.gatewayService.getGatewayMetrics();
    return ResponseUtil.success(metrics, '게이트웨이 메트릭 조회 성공');
  }
}
