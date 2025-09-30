import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { API_VERSIONS, API_VERSION_INFO, API_COMPATIBILITY, API_LIMITS, API_SECURITY, CommonResponseDto } from '@libs/shared';

@ApiTags('version')
@Controller('api/version')
export class VersionController {
  @Get()
  @ApiOperation({ 
    summary: 'API 버전 정보 조회',
    description: '현재 지원되는 API 버전과 각 버전의 상세 정보를 조회합니다.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'API 버전 정보 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'API 버전 정보를 성공적으로 조회했습니다.' },
        data: {
          type: 'object',
          properties: {
            currentVersion: { type: 'string', example: 'v1' },
            supportedVersions: { 
              type: 'array', 
              items: { type: 'string' },
              example: ['v1'] 
            },
            versions: {
              type: 'object',
              additionalProperties: {
                type: 'object',
                properties: {
                  version: { type: 'string' },
                  releaseDate: { type: 'string' },
                  status: { type: 'string' },
                  description: { type: 'string' },
                  features: { type: 'array', items: { type: 'string' } },
                  breakingChanges: { type: 'array', items: { type: 'string' } },
                  migrationGuide: { type: 'string', nullable: true },
                  compatibility: {
                    type: 'object',
                    properties: {
                      supported: { type: 'boolean' },
                      deprecated: { type: 'boolean' },
                      securityUpdates: { type: 'boolean' },
                      featureUpdates: { type: 'boolean' },
                      bugFixes: { type: 'boolean' }
                    }
                  },
                  limits: {
                    type: 'object',
                    properties: {
                      rateLimit: {
                        type: 'object',
                        properties: {
                          requests: { type: 'number' },
                          window: { type: 'string' }
                        }
                      },
                      payloadSize: { type: 'string' },
                      timeout: { type: 'number' },
                      maxConnections: { type: 'number' }
                    }
                  },
                  security: {
                    type: 'object',
                    properties: {
                      authentication: { type: 'array', items: { type: 'string' } },
                      authorization: { type: 'array', items: { type: 'string' } },
                      encryption: { type: 'array', items: { type: 'string' } },
                      cors: { type: 'boolean' },
                      rateLimit: { type: 'boolean' },
                      auditLog: { type: 'boolean' },
                      mfa: { type: 'boolean' }
                    }
                  }
                }
              }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  getVersionInfo() {
    const supportedVersions = Object.values(API_VERSIONS);
    const versions: Record<string, any> = {};

    // 각 버전의 상세 정보 구성
    Object.values(API_VERSIONS).forEach(version => {
      if (version !== API_VERSIONS.LATEST) {
        versions[version] = {
          ...API_VERSION_INFO[version as keyof typeof API_VERSION_INFO],
          compatibility: API_COMPATIBILITY[version as keyof typeof API_COMPATIBILITY],
          limits: API_LIMITS[version as keyof typeof API_LIMITS],
          security: API_SECURITY[version as keyof typeof API_SECURITY],
        };
      }
    });

    return {
      success: true,
      message: 'API 버전 정보를 성공적으로 조회했습니다.',
      data: {
        currentVersion: API_VERSIONS.LATEST,
        supportedVersions,
        versions,
      },
      timestamp: new Date().toISOString(),
    };
  }

  @Get('v1')
  @ApiOperation({ 
    summary: 'V1 API 상세 정보',
    description: 'V1 API의 상세 정보와 사용법을 조회합니다.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'V1 API 정보 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'V1 API 정보를 성공적으로 조회했습니다.' },
        data: {
          type: 'object',
          properties: {
            version: { type: 'string', example: '1.0.0' },
            status: { type: 'string', example: 'stable' },
            releaseDate: { type: 'string', example: '2024-01-01' },
            description: { type: 'string', example: '초기 안정 버전' },
            features: { 
              type: 'array', 
              items: { type: 'string' },
              example: ['사용자 인증 및 권한 관리', '카메라 모델 및 디바이스 관리'] 
            },
            endpoints: {
              type: 'object',
              properties: {
                auth: { type: 'string', example: '/api/v1/auth' },
                admin: { type: 'string', example: '/api/v1/admin' },
                camera: { type: 'string', example: '/api/v1/camera' },
                partner: { type: 'string', example: '/api/v1/partner' },
                fileUpload: { type: 'string', example: '/api/v1/files' },
                mediaRouter: { type: 'string', example: '/api/v1/media-router' },
                wzaMonitor: { type: 'string', example: '/api/v1/wza-monitor' },
                bullmq: { type: 'string', example: '/api/v1/bullmq' },
                health: { type: 'string', example: '/api/v1/health' },
                docs: { type: 'string', example: '/api/docs/v1' }
              }
            },
            documentation: {
              type: 'object',
              properties: {
                swagger: { type: 'string', example: '/api/docs/v1' },
                postman: { type: 'string', example: '/api/docs/v1/postman' },
                openapi: { type: 'string', example: '/api/docs/v1/openapi.json' }
              }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  getV1Info() {
    const v1Info = API_VERSION_INFO[API_VERSIONS.V1];
    
    return {
      success: true,
      message: 'V1 API 정보를 성공적으로 조회했습니다.',
      data: {
        ...v1Info,
        endpoints: {
          auth: '/api/v1/auth',
          admin: '/api/v1/admin',
          camera: '/api/v1/camera',
          partner: '/api/v1/partner',
          fileUpload: '/api/v1/files',
          mediaRouter: '/api/v1/media-router',
          wzaMonitor: '/api/v1/wza-monitor',
          bullmq: '/api/v1/bullmq',
          health: '/api/v1/health',
          docs: '/api/docs/v1',
        },
        documentation: {
          swagger: '/api/docs/v1',
          postman: '/api/docs/v1/postman',
          openapi: '/api/docs/v1/openapi.json',
        },
      },
      timestamp: new Date().toISOString(),
    };
  }

  @Get('v2')
  @ApiOperation({ 
    summary: 'V2 API 상세 정보',
    description: 'V2 API의 상세 정보와 개발 상태를 조회합니다.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'V2 API 정보 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'V2 API 정보를 성공적으로 조회했습니다.' },
        data: {
          type: 'object',
          properties: {
            version: { type: 'string', example: '2.0.0' },
            status: { type: 'string', example: 'development' },
            releaseDate: { type: 'string', example: '2024-06-01' },
            description: { type: 'string', example: '차세대 API 버전 (개발 중)' },
            features: { 
              type: 'array', 
              items: { type: 'string' },
              example: ['GraphQL 지원', '실시간 알림 (WebSocket)'] 
            },
            breakingChanges: { 
              type: 'array', 
              items: { type: 'string' },
              example: ['인증 방식 변경 (OAuth 2.0)', '응답 형식 변경'] 
            },
            migrationGuide: { type: 'string', example: '/docs/migration/v1-to-v2' },
            endpoints: {
              type: 'object',
              properties: {
                auth: { type: 'string', example: '/api/v2/auth' },
                admin: { type: 'string', example: '/api/v2/admin' },
                camera: { type: 'string', example: '/api/v2/camera' },
                partner: { type: 'string', example: '/api/v2/partner' },
                fileUpload: { type: 'string', example: '/api/v2/files' },
                mediaRouter: { type: 'string', example: '/api/v2/media-router' },
                wzaMonitor: { type: 'string', example: '/api/v2/wza-monitor' },
                bullmq: { type: 'string', example: '/api/v2/bullmq' },
                health: { type: 'string', example: '/api/v2/health' },
                docs: { type: 'string', example: '/api/docs/v2' },
                graphql: { type: 'string', example: '/api/v2/graphql' },
                websocket: { type: 'string', example: '/api/v2/ws' }
              }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  getV2Info() {
    const v2Info = API_VERSION_INFO[API_VERSIONS.V2];
    
    return {
      success: true,
      message: 'V2 API 정보를 성공적으로 조회했습니다.',
      data: {
        ...v2Info,
        endpoints: {
          auth: '/api/v2/auth',
          admin: '/api/v2/admin',
          camera: '/api/v2/camera',
          partner: '/api/v2/partner',
          fileUpload: '/api/v2/files',
          mediaRouter: '/api/v2/media-router',
          wzaMonitor: '/api/v2/wza-monitor',
          bullmq: '/api/v2/bullmq',
          health: '/api/v2/health',
          docs: '/api/docs/v2',
          graphql: '/api/v2/graphql',
          websocket: '/api/v2/ws',
        },
      },
      timestamp: new Date().toISOString(),
    };
  }
}
