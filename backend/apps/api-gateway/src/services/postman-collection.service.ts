import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PostmanCollectionService {
  // eslint-disable-next-line no-unused-vars
  constructor(private readonly configService: ConfigService) {}

  /**
   * Postman 컬렉션을 생성합니다.
   */
  generatePostmanCollection(): any {
    const isDevelopment = this.configService.get('NODE_ENV', 'development') === 'development';

    return {
      info: {
        name: 'SoloLite API Collection',
        description: `
# SoloLite API Collection

SoloLite 마이크로서비스 통합 API 컬렉션입니다.

## 주요 기능
- **인증**: JWT 토큰 및 API 키 인증
- **카메라 관리**: 카메라 모델 및 디바이스 관리
- **파일 업로드**: 파일 업로드 및 관리
- **파트너 관리**: 파트너 관리 및 권한 설정
- **관리자 기능**: 시스템 관리 및 사용자 관리
- **미디어 라우터**: 미디어 스트림 라우팅
- **WZA 모니터링**: Wowza 서버 모니터링
- **BullMQ 관리**: 큐 관리 및 작업 처리

## 사용 방법
1. Postman에서 이 컬렉션을 import하세요
2. Environment 변수를 설정하세요:
   - \`base_url\`: API 서버 URL
   - \`jwt_token\`: JWT 토큰 (로그인 후 설정)
   - \`api_key\`: API 키 (선택사항)
3. 인증이 필요한 API를 호출하기 전에 로그인을 수행하세요
4. 자동으로 JWT 토큰이 설정되어 인증이 필요한 API를 호출할 수 있습니다

## 환경 설정
- **개발 환경**: http://localhost:3000
- **프로덕션 환경**: https://api.aisportstv.co.kr
        `,
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
        version: '1.0.0',
        _postman_id: 'sololite-api-collection',
      },
      auth: {
        type: 'bearer',
        bearer: [
          {
            key: 'token',
            value: '{{jwt_token}}',
            type: 'string',
          },
        ],
      },
      variable: [
        {
          key: 'base_url',
          value: isDevelopment ? 'http://localhost:3000' : 'https://api.aisportstv.co.kr',
          type: 'string',
        },
        {
          key: 'jwt_token',
          value: '',
          type: 'string',
          description: 'JWT 토큰 (로그인 후 자동 설정)',
        },
        {
          key: 'api_key',
          value: '',
          type: 'string',
          description: 'API 키 (선택사항)',
        },
        {
          key: 'refresh_token',
          value: '',
          type: 'string',
          description: '리프레시 토큰 (로그인 후 자동 설정)',
        },
      ],
      item: [
        this.createAuthFolder(),
        this.createCameraFolder(),
        this.createFileUploadFolder(),
        this.createPartnerFolder(),
        this.createAdminFolder(),
        this.createMediaRouterFolder(),
        this.createWzaMonitorFolder(),
        this.createBullMQFolder(),
        this.createHealthFolder(),
        this.createVersionFolder(),
        this.createAuthGuideFolder(),
      ],
      event: [
        {
          listen: 'prerequest',
          script: {
            type: 'text/javascript',
            exec: [
              '// JWT 토큰이 없으면 로그인 요청 안내',
              'if (!pm.environment.get("jwt_token") && pm.info.requestName !== "User Login") {',
              '    console.log("JWT 토큰이 없습니다. 먼저 User Login을 수행하세요.");',
              '}',
            ],
          },
        },
        {
          listen: 'test',
          script: {
            type: 'text/javascript',
            exec: [
              '// 응답 상태 코드 확인',
              'pm.test("Status code is successful", function () {',
              '    pm.expect(pm.response.code).to.be.oneOf([200, 201, 202, 204]);',
              '});',
              '',
              '// 응답 시간 확인',
              'pm.test("Response time is less than 5000ms", function () {',
              '    pm.expect(pm.response.responseTime).to.be.below(5000);',
              '});',
              '',
              '// JSON 응답 확인',
              'pm.test("Response is JSON", function () {',
              '    pm.response.to.be.json;',
              '});',
              '',
              '// 로그인 응답에서 토큰 저장',
              'if (pm.info.requestName === "User Login" && pm.response.code === 200) {',
              '    const responseJson = pm.response.json();',
              '    if (responseJson.success && responseJson.tokens) {',
              '        pm.environment.set("jwt_token", responseJson.tokens.accessToken);',
              '        pm.environment.set("refresh_token", responseJson.tokens.refreshToken);',
              '        console.log("JWT 토큰이 자동으로 설정되었습니다.");',
              '    }',
              '}',
            ],
          },
        },
      ],
    };
  }

  private createAuthFolder(): any {
    return {
      name: 'Authentication',
      description: '인증 관련 API',
      item: [
        {
          name: 'User Registration',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  email: 'user@example.com',
                  password: 'password123',
                  name: '홍길동',
                  phone: '010-1234-5678',
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/auth/register',
              host: ['{{base_url}}'],
              path: ['api', 'auth', 'register'],
            },
            description: '새로운 사용자 계정을 생성합니다.',
          },
          response: [],
        },
        {
          name: 'User Login',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  email: 'user@example.com',
                  password: 'password123',
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/auth/login',
              host: ['{{base_url}}'],
              path: ['api', 'auth', 'login'],
            },
            description: '이메일과 비밀번호로 로그인하여 JWT 토큰을 발급받습니다.',
          },
          response: [],
        },
        {
          name: 'Refresh Token',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  refreshToken: '{{refresh_token}}',
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/auth/refresh',
              host: ['{{base_url}}'],
              path: ['api', 'auth', 'refresh'],
            },
            description: '리프레시 토큰을 사용하여 새로운 액세스 토큰을 발급받습니다.',
          },
          response: [],
        },
        {
          name: 'Create API Key',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  name: 'My API Key',
                  description: '개발용 API 키',
                  permissions: ['read', 'write'],
                  expiresAt: '2024-12-31',
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/auth/api-keys',
              host: ['{{base_url}}'],
              path: ['api', 'auth', 'api-keys'],
            },
            description: '새로운 API 키를 생성합니다.',
          },
          response: [],
        },
        {
          name: 'Get API Keys',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/auth/api-keys',
              host: ['{{base_url}}'],
              path: ['api', 'auth', 'api-keys'],
            },
            description: 'API 키 목록을 조회합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createCameraFolder(): any {
    return {
      name: 'Camera Management',
      description: '카메라 관리 API',
      item: [
        {
          name: 'Get Camera Models',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/camera/models',
              host: ['{{base_url}}'],
              path: ['api', 'camera', 'models'],
            },
            description: '카메라 모델 목록을 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Create Camera Model',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  name: 'Camera Model A',
                  manufacturer: 'Company A',
                  modelNumber: 'CMA-001',
                  description: '고해상도 카메라 모델',
                  specifications: {
                    resolution: '4K',
                    frameRate: 30,
                    connectivity: ['WiFi', 'Ethernet'],
                  },
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/camera/models',
              host: ['{{base_url}}'],
              path: ['api', 'camera', 'models'],
            },
            description: '새로운 카메라 모델을 생성합니다.',
          },
          response: [],
        },
        {
          name: 'Get Camera Devices',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/camera/devices',
              host: ['{{base_url}}'],
              path: ['api', 'camera', 'devices'],
            },
            description: '카메라 디바이스 목록을 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Create Camera Device',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  name: 'Camera Device 1',
                  modelId: 'model-uuid',
                  ipAddress: '192.168.1.100',
                  port: 8080,
                  username: 'admin',
                  password: 'password123',
                  location: 'Building A - Floor 1',
                  description: '입구 카메라',
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/camera/devices',
              host: ['{{base_url}}'],
              path: ['api', 'camera', 'devices'],
            },
            description: '새로운 카메라 디바이스를 생성합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createFileUploadFolder(): any {
    return {
      name: 'File Upload',
      description: '파일 업로드 API',
      item: [
        {
          name: 'Upload File',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            body: {
              mode: 'formdata',
              formdata: [
                {
                  key: 'file',
                  type: 'file',
                  src: [],
                  description: '업로드할 파일',
                },
                {
                  key: 'description',
                  value: '업로드할 파일 설명',
                  type: 'text',
                  description: '파일 설명',
                },
                {
                  key: 'category',
                  value: 'document',
                  type: 'text',
                  description: '파일 카테고리',
                },
              ],
            },
            url: {
              raw: '{{base_url}}/api/files/upload',
              host: ['{{base_url}}'],
              path: ['api', 'files', 'upload'],
            },
            description: '파일을 업로드합니다.',
          },
          response: [],
        },
        {
          name: 'Get File Info',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/files/:id',
              host: ['{{base_url}}'],
              path: ['api', 'files', ':id'],
              variable: [
                {
                  key: 'id',
                  value: 'file-uuid',
                  description: '파일 ID',
                },
              ],
            },
            description: '파일 정보를 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Get Files List',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/files?page=1&limit=10&category=document',
              host: ['{{base_url}}'],
              path: ['api', 'files'],
              query: [
                {
                  key: 'page',
                  value: '1',
                  description: '페이지 번호',
                },
                {
                  key: 'limit',
                  value: '10',
                  description: '페이지당 항목 수',
                },
                {
                  key: 'category',
                  value: 'document',
                  description: '파일 카테고리',
                },
              ],
            },
            description: '파일 목록을 조회합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createPartnerFolder(): any {
    return {
      name: 'Partner Management',
      description: '파트너 관리 API',
      item: [
        {
          name: 'Get Partners',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/partner/partners',
              host: ['{{base_url}}'],
              path: ['api', 'partner', 'partners'],
            },
            description: '파트너 목록을 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Create Partner',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  name: 'Partner Company',
                  email: 'partner@example.com',
                  description: '파트너 회사 설명',
                  contactPerson: '김파트너',
                  phone: '02-1234-5678',
                  address: '서울시 강남구 테헤란로 123',
                  businessType: 'technology',
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/partner/partners',
              host: ['{{base_url}}'],
              path: ['api', 'partner', 'partners'],
            },
            description: '새로운 파트너를 생성합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createAdminFolder(): any {
    return {
      name: 'Admin Management',
      description: '관리자 기능 API',
      item: [
        {
          name: 'Get Admin Users',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/admin/users',
              host: ['{{base_url}}'],
              path: ['api', 'admin', 'users'],
            },
            description: '관리자 사용자 목록을 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Create Admin User',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  email: 'admin@example.com',
                  password: 'admin123',
                  name: '관리자',
                  role: 'admin',
                  permissions: ['read', 'write', 'admin'],
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/admin/users',
              host: ['{{base_url}}'],
              path: ['api', 'admin', 'users'],
            },
            description: '새로운 관리자 사용자를 생성합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createMediaRouterFolder(): any {
    return {
      name: 'Media Router',
      description: '미디어 라우터 API',
      item: [
        {
          name: 'Get Routes',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/media-router/routes',
              host: ['{{base_url}}'],
              path: ['api', 'media-router', 'routes'],
            },
            description: '미디어 라우트 목록을 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Create Route',
          request: {
            method: 'POST',
            header: [
              {
                key: 'Content-Type',
                value: 'application/json',
              },
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            body: {
              mode: 'raw',
              raw: JSON.stringify(
                {
                  name: 'Stream Route 1',
                  sourceUrl: 'rtmp://source.example.com/live/stream',
                  destinationUrl: 'rtmp://destination.example.com/live/stream',
                  description: '스트림 라우트 설명',
                  enabled: true,
                },
                null,
                2,
              ),
            },
            url: {
              raw: '{{base_url}}/api/media-router/routes',
              host: ['{{base_url}}'],
              path: ['api', 'media-router', 'routes'],
            },
            description: '새로운 미디어 라우트를 생성합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createWzaMonitorFolder(): any {
    return {
      name: 'WZA Monitor',
      description: 'WZA 모니터링 API',
      item: [
        {
          name: 'Get WZA Status',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/wza-monitor/status',
              host: ['{{base_url}}'],
              path: ['api', 'wza-monitor', 'status'],
            },
            description: 'WZA 서버 상태를 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Get WZA Applications',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/wza-monitor/applications',
              host: ['{{base_url}}'],
              path: ['api', 'wza-monitor', 'applications'],
            },
            description: 'WZA 애플리케이션 목록을 조회합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createBullMQFolder(): any {
    return {
      name: 'BullMQ Management',
      description: 'BullMQ 큐 관리 API',
      item: [
        {
          name: 'Get Queues',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/bullmq/queues',
              host: ['{{base_url}}'],
              path: ['api', 'bullmq', 'queues'],
            },
            description: 'BullMQ 큐 목록을 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Get Queue Jobs',
          request: {
            method: 'GET',
            header: [
              {
                key: 'Authorization',
                value: 'Bearer {{jwt_token}}',
              },
            ],
            url: {
              raw: '{{base_url}}/api/bullmq/queues/:queueName/jobs',
              host: ['{{base_url}}'],
              path: ['api', 'bullmq', 'queues', ':queueName', 'jobs'],
              variable: [
                {
                  key: 'queueName',
                  value: 'default',
                  description: '큐 이름',
                },
              ],
            },
            description: '특정 큐의 작업 목록을 조회합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createHealthFolder(): any {
    return {
      name: 'Health Check',
      description: '헬스체크 API',
      item: [
        {
          name: 'Gateway Health',
          request: {
            method: 'GET',
            url: {
              raw: '{{base_url}}/api/health',
              host: ['{{base_url}}'],
              path: ['api', 'health'],
            },
            description: 'API Gateway 헬스체크',
          },
          response: [],
        },
        {
          name: 'Service Health',
          request: {
            method: 'GET',
            url: {
              raw: '{{base_url}}/api/health/services',
              host: ['{{base_url}}'],
              path: ['api', 'health', 'services'],
            },
            description: '모든 서비스 헬스체크',
          },
          response: [],
        },
      ],
    };
  }

  private createVersionFolder(): any {
    return {
      name: 'Version Info',
      description: '버전 정보 API',
      item: [
        {
          name: 'Get Version Info',
          request: {
            method: 'GET',
            url: {
              raw: '{{base_url}}/api/version',
              host: ['{{base_url}}'],
              path: ['api', 'version'],
            },
            description: 'API 버전 정보를 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Get V1 Info',
          request: {
            method: 'GET',
            url: {
              raw: '{{base_url}}/api/version/v1',
              host: ['{{base_url}}'],
              path: ['api', 'version', 'v1'],
            },
            description: 'V1 API 상세 정보를 조회합니다.',
          },
          response: [],
        },
      ],
    };
  }

  private createAuthGuideFolder(): any {
    return {
      name: 'Auth Guide',
      description: '인증 가이드 API',
      item: [
        {
          name: 'Get Auth Guide',
          request: {
            method: 'GET',
            url: {
              raw: '{{base_url}}/api/auth-guide',
              host: ['{{base_url}}'],
              path: ['api', 'auth-guide'],
            },
            description: '인증 가이드 개요를 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Get JWT Guide',
          request: {
            method: 'GET',
            url: {
              raw: '{{base_url}}/api/auth-guide/jwt',
              host: ['{{base_url}}'],
              path: ['api', 'auth-guide', 'jwt'],
            },
            description: 'JWT 인증 가이드를 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Get API Key Guide',
          request: {
            method: 'GET',
            url: {
              raw: '{{base_url}}/api/auth-guide/api-key',
              host: ['{{base_url}}'],
              path: ['api', 'auth-guide', 'api-key'],
            },
            description: 'API 키 인증 가이드를 조회합니다.',
          },
          response: [],
        },
        {
          name: 'Get Auth Examples',
          request: {
            method: 'GET',
            url: {
              raw: '{{base_url}}/api/auth-guide/examples',
              host: ['{{base_url}}'],
              path: ['api', 'auth-guide', 'examples'],
            },
            description: '인증 예제를 조회합니다.',
          },
          response: [],
        },
      ],
    };
  }
}
