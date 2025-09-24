import { Controller, Get, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { MediaRouterService } from '../services/media-router.service';
import { StreamService } from '../services/stream.service';

@ApiTags('Health Check')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    private readonly mediaRouterService: MediaRouterService,
    private readonly streamService: StreamService,
  ) {}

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
      
      // 실제 준비 상태 확인 로직 구현
      const checks = await Promise.allSettled([
        this.checkDatabaseConnection(),
        this.checkMediaRouterService(),
        this.checkStreamService(),
      ]);

      const failedChecks = checks.filter(check => check.status === 'rejected');
      
      if (failedChecks.length > 0) {
        const errors = failedChecks.map(check => 
          check.status === 'rejected' ? check.reason.message : 'Unknown error'
        );
        
        return {
          success: false,
          message: 'Media Router service is not ready',
          timestamp: new Date().toISOString(),
          service: 'api-media-router',
          version: '1.0.0',
          status: 'not_ready',
          errors,
        };
      }

      return {
        success: true,
        message: 'Media Router service is ready',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'ready',
        checks: {
          database: 'connected',
          mediaRouter: 'available',
          streamService: 'available',
        },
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

  /**
   * 데이터베이스 연결 상태 확인
   */
  private async checkDatabaseConnection(): Promise<void> {
    try {
      // 실제 데이터베이스 연결 확인 로직
      // TypeORM 연결 상태 확인
      const dataSource = this.mediaRouterService.getDataSource();
      if (!dataSource.isInitialized) {
        throw new Error('Database not initialized');
      }
      
      // 간단한 쿼리로 연결 상태 확인
      await dataSource.query('SELECT 1');
      
      this.logger.log('Database connection check passed');
      return Promise.resolve();
    } catch (error) {
      this.logger.error(`Database connection check failed: ${error.message}`);
      throw new Error(`Database connection failed: ${error.message}`);
    }
  }

  /**
   * 미디어 라우터 서비스 상태 확인
   */
  private async checkMediaRouterService(): Promise<void> {
    try {
      // 미디어 라우터 서비스의 기본 기능 확인
      await this.mediaRouterService.listRoutes({ page: 1, limit: 1 });
      return Promise.resolve();
    } catch (error) {
      throw new Error(`Media Router service check failed: ${error.message}`);
    }
  }

  /**
   * 스트림 서비스 상태 확인
   */
  private async checkStreamService(): Promise<void> {
    try {
      // 스트림 서비스의 기본 기능 확인
      await this.streamService.listStreams({ page: 1, limit: 1 });
      return Promise.resolve();
    } catch (error) {
      throw new Error(`Stream service check failed: ${error.message}`);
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
