import { Controller, Get, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Health Check')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  @Get()
  @ApiOperation({ summary: '서비스 헬스 체크' })
  @ApiResponse({ status: 200, description: '서비스 상태 정상' })
  async checkHealth() {
    try {
      this.logger.log('Health check requested');
      return {
        success: true,
        message: 'Media Router service is healthy',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'healthy',
      };
    } catch (error) {
      this.logger.error('Health check failed:', error);
      return {
        success: false,
        message: 'Media Router service is unhealthy',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'unhealthy',
        error: (error as Error).message,
      };
    }
  }

  @Get('ready')
  @ApiOperation({ summary: '서비스 준비 상태 확인' })
  @ApiResponse({ status: 200, description: '서비스 준비 완료' })
  async checkReady() {
    try {
      this.logger.log('Readiness check requested');
      // TODO: 실제 준비 상태 확인 로직 구현
      return {
        success: true,
        message: 'Media Router service is ready',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'ready',
      };
    } catch (error) {
      this.logger.error('Readiness check failed:', error);
      return {
        success: false,
        message: 'Media Router service is not ready',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'not_ready',
        error: (error as Error).message,
      };
    }
  }

  @Get('live')
  @ApiOperation({ summary: '서비스 생존 상태 확인' })
  @ApiResponse({ status: 200, description: '서비스 생존 중' })
  async checkLive() {
    try {
      this.logger.log('Liveness check requested');
      return {
        success: true,
        message: 'Media Router service is alive',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'alive',
      };
    } catch (error) {
      this.logger.error('Liveness check failed:', error);
      return {
        success: false,
        message: 'Media Router service is not alive',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'dead',
        error: (error as Error).message,
      };
    }
  }
}
