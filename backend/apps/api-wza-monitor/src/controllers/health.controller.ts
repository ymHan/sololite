import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: '서비스 헬스 체크' })
  @ApiResponse({ status: 200, description: '서비스가 정상 동작 중' })
  @ApiResponse({ status: 503, description: '서비스에 문제가 있음' })
  async getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'wza-monitor',
      version: '1.0.0',
    };
  }

  @Get('ready')
  @ApiOperation({ summary: '서비스 준비 상태 확인' })
  @ApiResponse({ status: 200, description: '서비스가 준비됨' })
  @ApiResponse({ status: 503, description: '서비스가 준비되지 않음' })
  async getReadiness() {
    // TODO: 데이터베이스 연결 상태, Redis 연결 상태 등 확인
    return {
      status: 'ready',
      timestamp: new Date().toISOString(),
      checks: {
        database: 'ok',
        redis: 'ok',
        wowza_api: 'ok',
      },
    };
  }

  @Get('live')
  @ApiOperation({ summary: '서비스 생존 상태 확인' })
  @ApiResponse({ status: 200, description: '서비스가 살아있음' })
  async getLiveness() {
    return {
      status: 'alive',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }
}
