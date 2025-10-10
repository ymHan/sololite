import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '@libs/shared';
import { GatewayService } from '../services/gateway.service';

@ApiTags('Health - 헬스체크')
@Controller('health')
export class HealthController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Gateway 헬스체크' })
  @ApiResponse({ status: 200, description: '서비스 상태 확인' })
  async getHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'api-gateway',
      version: '1.0.0',
    };
  }

  @Get('services')
  async getServicesHealth() {
    const services = this.gatewayService.getAllServicesStatus();
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services,
    };
  }
}
