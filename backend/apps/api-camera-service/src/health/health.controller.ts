import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly configService: ConfigService) {}

  @Get()
  @ApiOperation({ summary: '서비스 헬스 체크', description: '서비스의 기본 상태를 확인합니다.' })
  @ApiResponse({
    status: 200,
    description: '서비스가 정상 작동 중입니다',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'api-camera-service' },
        environment: { type: 'string', example: 'development' },
        port: { type: 'number', example: 3001 },
      },
    },
  })
  check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: this.configService.get('SERVICE_NAME') || 'api-camera-service',
      environment: this.configService.get('NODE_ENV') || 'development',
      port: this.configService.get('PORT') || 3001,
    };
  }

  @Get('config')
  @ApiOperation({ summary: '서비스 설정 정보 조회 (개발 모드 전용)', description: '개발 모드에서만 사용 가능한 상세 설정 정보를 조회합니다.' })
  @ApiResponse({
    status: 200,
    description: '설정 정보 조회 성공',
    schema: {
      type: 'object',
      properties: {
        app: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            port: { type: 'number' },
            environment: { type: 'string' },
            logLevel: { type: 'string' },
            logFormat: { type: 'string' },
          },
        },
        database: {
          type: 'object',
          properties: {
            host: { type: 'string' },
            port: { type: 'number' },
            database: { type: 'string' },
            username: { type: 'string' },
            logging: { type: 'string' },
            pool: {
              type: 'object',
              properties: {
                min: { type: 'number' },
                max: { type: 'number' },
                acquire: { type: 'number' },
                idle: { type: 'number' },
              },
            },
          },
        },
        grpc: {
          type: 'object',
          properties: {
            url: { type: 'string' },
            package: { type: 'string' },
            protoPath: { type: 'string' },
          },
        },
        external: {
          type: 'object',
          properties: {
            adminService: { type: 'string' },
            authService: { type: 'string' },
            partnerService: { type: 'string' },
            cameraService: { type: 'string' },
            mediaService: { type: 'string' },
            queueService: { type: 'string' },
            basicService: { type: 'string' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: '개발 모드가 아닌 경우',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Configuration endpoint is only available in development mode' },
        environment: { type: 'string' },
      },
    },
  })
  getConfig() {
    const nodeEnv = this.configService.get('NODE_ENV');

    if (nodeEnv === 'development') {
      return {
        app: {
          name: this.configService.get('SERVICE_NAME'),
          port: this.configService.get('PORT'),
          environment: nodeEnv,
          logLevel: this.configService.get('LOG_LEVEL'),
          logFormat: this.configService.get('LOG_FORMAT'),
        },
        database: {
          host: this.configService.get('DB_WRITE_HOST'),
          port: this.configService.get('DB_WRITE_PORT'),
          database: this.configService.get('DB_NAME'),
          username: this.configService.get('DB_USER'),
          logging: this.configService.get('DB_LOGGING'),
          pool: {
            min: this.configService.get('DB_POOL_MIN'),
            max: this.configService.get('DB_POLL_MAX'),
            acquire: this.configService.get('DB_POOL_ACQUIRE'),
            idle: this.configService.get('DB_POOL_IDLE'),
          },
        },
        grpc: {
          url: this.configService.get('GRPC_URL'),
          package: this.configService.get('GRPC_PACKAGE'),
          protoPath: this.configService.get('GRPC_PROTP_PATH'),
        },
        external: {
          adminService: this.configService.get('ADMIN_SERVICE_URL'),
          authService: this.configService.get('AUTH_SERVICE_URL'),
          partnerService: this.configService.get('PARTNER_SERVICE_URL'),
          cameraService: this.configService.get('CAMERA_SERVICE_URL'),
          mediaService: this.configService.get('MEDIA_SERVICE_URL'),
          queueService: this.configService.get('QUEUE_SERVICE_URL'),
          basicService: this.configService.get('BASIC_SERVICE_URL'),
        },
      };
    }

    return {
      message: 'Configuration endpoint is only available in development mode',
      environment: nodeEnv,
    };
  }
}
