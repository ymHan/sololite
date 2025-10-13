import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Auth Guide - 인증 가이드')
@Controller('api/auth-guide')
export class AuthGuideController {
  @Get()
  @ApiOperation({
    summary: '인증 가이드 개요',
    description: 'SoloLite API의 인증 방식과 사용법에 대한 종합 가이드입니다.',
  })
  @ApiResponse({
    status: 200,
    description: '인증 가이드 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: '인증 가이드를 성공적으로 조회했습니다.' },
        data: {
          type: 'object',
          properties: {
            overview: {
              type: 'object',
              properties: {
                title: { type: 'string', example: 'SoloLite API 인증 가이드' },
                description: { type: 'string', example: 'JWT 토큰과 API 키를 통한 인증 방식' },
                supportedMethods: {
                  type: 'array',
                  items: { type: 'string' },
                  example: ['JWT Bearer Token', 'API Key'],
                },
              },
            },
            quickStart: {
              type: 'object',
              properties: {
                jwt: { type: 'string', example: '/api/auth-guide/jwt' },
                apiKey: { type: 'string', example: '/api/auth-guide/api-key' },
                examples: { type: 'string', example: '/api/auth-guide/examples' },
              },
            },
            documentation: {
              type: 'object',
              properties: {
                swagger: { type: 'string', example: '/api/docs' },
                postman: { type: 'string', example: '/api/docs/postman' },
                sdk: { type: 'string', example: '/api/docs/sdk' },
              },
            },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  getAuthGuide() {
    return {
      success: true,
      message: '인증 가이드를 성공적으로 조회했습니다.',
      data: {
        overview: {
          title: 'SoloLite API 인증 가이드',
          description: 'JWT 토큰과 API 키를 통한 인증 방식',
          supportedMethods: ['JWT Bearer Token', 'API Key'],
        },
        quickStart: {
          jwt: '/api/auth-guide/jwt',
          apiKey: '/api/auth-guide/api-key',
          examples: '/api/auth-guide/examples',
        },
        documentation: {
          swagger: '/api/docs',
          postman: '/api/docs/postman',
          sdk: '/api/docs/sdk',
        },
      },
      timestamp: new Date().toISOString(),
    };
  }

  @Get('jwt')
  @ApiOperation({
    summary: 'JWT 인증 가이드',
    description: 'JWT 토큰을 사용한 인증 방법과 토큰 발급, 갱신, 사용법을 설명합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'JWT 인증 가이드 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'JWT 인증 가이드를 성공적으로 조회했습니다.' },
        data: {
          type: 'object',
          properties: {
            title: { type: 'string', example: 'JWT 인증 가이드' },
            description: { type: 'string', example: 'JSON Web Token을 사용한 사용자 인증' },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  step: { type: 'number', example: 1 },
                  title: { type: 'string', example: '사용자 등록' },
                  description: { type: 'string', example: '새로운 사용자 계정을 생성합니다.' },
                  endpoint: { type: 'string', example: 'POST /api/auth/register' },
                  example: {
                    type: 'object',
                    properties: {
                      request: { type: 'object' },
                      response: { type: 'object' },
                    },
                  },
                },
              },
            },
            tokenTypes: {
              type: 'object',
              properties: {
                accessToken: {
                  type: 'object',
                  properties: {
                    purpose: { type: 'string', example: 'API 접근 인증' },
                    expiresIn: { type: 'string', example: '1시간' },
                    format: { type: 'string', example: 'Bearer <token>' },
                  },
                },
                refreshToken: {
                  type: 'object',
                  properties: {
                    purpose: { type: 'string', example: '액세스 토큰 갱신' },
                    expiresIn: { type: 'string', example: '7일' },
                    format: { type: 'string', example: 'Bearer <token>' },
                  },
                },
              },
            },
            security: {
              type: 'array',
              items: { type: 'string' },
              example: [
                '토큰은 HTTPS를 통해서만 전송하세요',
                '토큰을 안전한 곳에 저장하세요',
                '만료된 토큰은 즉시 삭제하세요',
                '의심스러운 활동 시 토큰을 무효화하세요',
              ],
            },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  getJwtGuide() {
    return {
      success: true,
      message: 'JWT 인증 가이드를 성공적으로 조회했습니다.',
      data: {
        title: 'JWT 인증 가이드',
        description: 'JSON Web Token을 사용한 사용자 인증',
        steps: [
          {
            step: 1,
            title: '사용자 등록',
            description: '새로운 사용자 계정을 생성합니다.',
            endpoint: 'POST /api/auth/register',
            example: {
              request: {
                email: 'user@example.com',
                password: 'password123',
                name: '홍길동',
              },
              response: {
                success: true,
                message: '회원가입이 완료되었습니다.',
                data: {
                  id: 'uuid-string',
                  email: 'user@example.com',
                  name: '홍길동',
                  createdAt: '2024-01-01T00:00:00.000Z',
                },
              },
            },
          },
          {
            step: 2,
            title: '로그인',
            description: '이메일과 비밀번호로 로그인하여 토큰을 발급받습니다.',
            endpoint: 'POST /api/auth/login',
            example: {
              request: {
                email: 'user@example.com',
                password: 'password123',
              },
              response: {
                success: true,
                message: '로그인이 성공했습니다.',
                tokens: {
                  accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                  refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                  tokenType: 'Bearer',
                  expiresIn: 3600,
                },
                user: {
                  id: 'uuid-string',
                  email: 'user@example.com',
                  name: '홍길동',
                  status: 'active',
                },
              },
            },
          },
          {
            step: 3,
            title: 'API 호출',
            description: '발급받은 액세스 토큰을 사용하여 API를 호출합니다.',
            endpoint: 'GET /api/camera/models',
            example: {
              headers: {
                Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                'Content-Type': 'application/json',
              },
              response: {
                success: true,
                data: [
                  {
                    id: 'model-1',
                    name: 'Camera Model A',
                    manufacturer: 'Company A',
                  },
                ],
              },
            },
          },
          {
            step: 4,
            title: '토큰 갱신',
            description: '액세스 토큰이 만료되면 리프레시 토큰으로 갱신합니다.',
            endpoint: 'POST /api/auth/refresh',
            example: {
              request: {
                refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
              },
              response: {
                success: true,
                tokens: {
                  accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                  refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                  tokenType: 'Bearer',
                  expiresIn: 3600,
                },
              },
            },
          },
        ],
        tokenTypes: {
          accessToken: {
            purpose: 'API 접근 인증',
            expiresIn: '1시간',
            format: 'Bearer <token>',
          },
          refreshToken: {
            purpose: '액세스 토큰 갱신',
            expiresIn: '7일',
            format: 'Bearer <token>',
          },
        },
        security: [
          '토큰은 HTTPS를 통해서만 전송하세요',
          '토큰을 안전한 곳에 저장하세요',
          '만료된 토큰은 즉시 삭제하세요',
          '의심스러운 활동 시 토큰을 무효화하세요',
        ],
      },
      timestamp: new Date().toISOString(),
    };
  }

  @Get('api-key')
  @ApiOperation({
    summary: 'API 키 인증 가이드',
    description: 'API 키를 사용한 인증 방법과 키 생성, 관리, 사용법을 설명합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'API 키 인증 가이드 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'API 키 인증 가이드를 성공적으로 조회했습니다.' },
        data: {
          type: 'object',
          properties: {
            title: { type: 'string', example: 'API 키 인증 가이드' },
            description: { type: 'string', example: 'API 키를 사용한 서비스 간 인증' },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  step: { type: 'number', example: 1 },
                  title: { type: 'string', example: 'API 키 생성' },
                  description: { type: 'string', example: '새로운 API 키를 생성합니다.' },
                  endpoint: { type: 'string', example: 'POST /api/auth/api-keys' },
                  example: {
                    type: 'object',
                    properties: {
                      request: { type: 'object' },
                      response: { type: 'object' },
                    },
                  },
                },
              },
            },
            usage: {
              type: 'object',
              properties: {
                header: { type: 'string', example: 'X-API-Key' },
                format: { type: 'string', example: 'sk-xxxxxxxxxxxxxxxx' },
                example: { type: 'string', example: 'X-API-Key: sk-1234567890abcdef' },
              },
            },
            permissions: {
              type: 'array',
              items: { type: 'string' },
              example: ['read', 'write', 'admin'],
            },
            security: {
              type: 'array',
              items: { type: 'string' },
              example: [
                'API 키를 안전하게 보관하세요',
                '키를 코드에 하드코딩하지 마세요',
                '정기적으로 키를 로테이션하세요',
                '사용하지 않는 키는 즉시 삭제하세요',
              ],
            },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  getApiKeyGuide() {
    return {
      success: true,
      message: 'API 키 인증 가이드를 성공적으로 조회했습니다.',
      data: {
        title: 'API 키 인증 가이드',
        description: 'API 키를 사용한 서비스 간 인증',
        steps: [
          {
            step: 1,
            title: 'API 키 생성',
            description: '새로운 API 키를 생성합니다.',
            endpoint: 'POST /api/auth/api-keys',
            example: {
              request: {
                name: 'My API Key',
                description: '개발용 API 키',
                permissions: ['read', 'write'],
                expiresAt: '2024-12-31',
              },
              response: {
                success: true,
                message: 'API 키가 성공적으로 생성되었습니다.',
                data: {
                  id: 'key-uuid',
                  name: 'My API Key',
                  key: 'sk-1234567890abcdef',
                  permissions: ['read', 'write'],
                  createdAt: '2024-01-01T00:00:00.000Z',
                  expiresAt: '2024-12-31T23:59:59.000Z',
                },
              },
            },
          },
          {
            step: 2,
            title: 'API 키로 인증',
            description: '생성된 API 키를 사용하여 API를 호출합니다.',
            endpoint: 'GET /api/camera/models',
            example: {
              headers: {
                'X-API-Key': 'sk-1234567890abcdef',
                'Content-Type': 'application/json',
              },
              response: {
                success: true,
                data: [
                  {
                    id: 'model-1',
                    name: 'Camera Model A',
                    manufacturer: 'Company A',
                  },
                ],
              },
            },
          },
          {
            step: 3,
            title: 'API 키 관리',
            description: 'API 키 목록 조회, 수정, 삭제를 관리합니다.',
            endpoint: 'GET /api/auth/api-keys',
            example: {
              response: {
                success: true,
                data: [
                  {
                    id: 'key-uuid',
                    name: 'My API Key',
                    key: 'sk-****...****',
                    status: 'active',
                    lastUsedAt: '2024-01-01T00:00:00.000Z',
                  },
                ],
              },
            },
          },
        ],
        usage: {
          header: 'X-API-Key',
          format: 'sk-xxxxxxxxxxxxxxxx',
          example: 'X-API-Key: sk-1234567890abcdef',
        },
        permissions: ['read', 'write', 'admin'],
        security: [
          'API 키를 안전하게 보관하세요',
          '키를 코드에 하드코딩하지 마세요',
          '정기적으로 키를 로테이션하세요',
          '사용하지 않는 키는 즉시 삭제하세요',
        ],
      },
      timestamp: new Date().toISOString(),
    };
  }

  @Get('examples')
  @ApiOperation({
    summary: '인증 예제 모음',
    description: '다양한 프로그래밍 언어와 도구에서 인증을 사용하는 예제를 제공합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '인증 예제 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: '인증 예제를 성공적으로 조회했습니다.' },
        data: {
          type: 'object',
          properties: {
            title: { type: 'string', example: '인증 예제 모음' },
            languages: {
              type: 'object',
              additionalProperties: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  examples: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        description: { type: 'string' },
                        code: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
            tools: {
              type: 'object',
              additionalProperties: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  examples: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        description: { type: 'string' },
                        code: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  getAuthExamples() {
    return {
      success: true,
      message: '인증 예제를 성공적으로 조회했습니다.',
      data: {
        title: '인증 예제 모음',
        languages: {
          javascript: {
            name: 'JavaScript (Node.js)',
            examples: [
              {
                title: 'JWT 토큰으로 API 호출',
                description: 'Axios를 사용한 JWT 인증',
                code: `const axios = require('axios');

const api = axios.create({
  baseURL: 'https://api.aisportstv.co.kr',
  headers: {
    'Content-Type': 'application/json'
  }
});

// JWT 토큰 설정
api.defaults.headers.common['Authorization'] = 'Bearer ' + accessToken;

// API 호출
const response = await api.get('/api/camera/models');
console.log(response.data);`,
              },
              {
                title: 'API 키로 인증',
                description: 'API 키를 사용한 인증',
                code: `const axios = require('axios');

const api = axios.create({
  baseURL: 'https://api.aisportstv.co.kr',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': 'sk-1234567890abcdef'
  }
});

// API 호출
const response = await api.get('/api/camera/models');
console.log(response.data);`,
              },
            ],
          },
          python: {
            name: 'Python',
            examples: [
              {
                title: 'JWT 토큰으로 API 호출',
                description: 'Requests를 사용한 JWT 인증',
                code: `import requests

headers = {
    'Authorization': 'Bearer ' + access_token,
    'Content-Type': 'application/json'
}

response = requests.get(
    'https://api.aisportstv.co.kr/api/camera/models',
    headers=headers
)

print(response.json())`,
              },
              {
                title: 'API 키로 인증',
                description: 'API 키를 사용한 인증',
                code: `import requests

headers = {
    'X-API-Key': 'sk-1234567890abcdef',
    'Content-Type': 'application/json'
}

response = requests.get(
    'https://api.aisportstv.co.kr/api/camera/models',
    headers=headers
)

print(response.json())`,
              },
            ],
          },
          curl: {
            name: 'cURL',
            examples: [
              {
                title: 'JWT 토큰으로 API 호출',
                description: 'cURL을 사용한 JWT 인증',
                code: `curl -X GET "https://api.aisportstv.co.kr/api/camera/models" \\
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \\
  -H "Content-Type: application/json"`,
              },
              {
                title: 'API 키로 인증',
                description: 'cURL을 사용한 API 키 인증',
                code: `curl -X GET "https://api.aisportstv.co.kr/api/camera/models" \\
  -H "X-API-Key: sk-1234567890abcdef" \\
  -H "Content-Type: application/json"`,
              },
            ],
          },
        },
        tools: {
          postman: {
            name: 'Postman',
            description: 'Postman에서 인증 설정하는 방법',
            examples: [
              {
                title: 'JWT 토큰 설정',
                description: 'Postman에서 Bearer Token 설정',
                code: `1. Postman에서 요청 생성
2. Authorization 탭 선택
3. Type을 "Bearer Token"으로 설정
4. Token 필드에 JWT 토큰 입력
5. 요청 전송`,
              },
              {
                title: 'API 키 설정',
                description: 'Postman에서 API Key 설정',
                code: `1. Postman에서 요청 생성
2. Authorization 탭 선택
3. Type을 "API Key"로 설정
4. Key: X-API-Key
5. Value: sk-1234567890abcdef
6. Add to: Header
7. 요청 전송`,
              },
            ],
          },
          swagger: {
            name: 'Swagger UI',
            description: 'Swagger UI에서 인증하는 방법',
            examples: [
              {
                title: 'JWT 토큰 인증',
                description: 'Swagger UI에서 JWT 토큰 설정',
                code: `1. Swagger UI 접속
2. 우상단 "Authorize" 버튼 클릭
3. JWT-auth 섹션에서 "Authorize" 클릭
4. "Bearer " + 토큰 입력 (예: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...)
5. "Authorize" 클릭
6. API 테스트`,
              },
              {
                title: 'API 키 인증',
                description: 'Swagger UI에서 API 키 설정',
                code: `1. Swagger UI 접속
2. 우상단 "Authorize" 버튼 클릭
3. api-key 섹션에서 "Authorize" 클릭
4. API 키 입력 (예: sk-1234567890abcdef)
5. "Authorize" 클릭
6. API 테스트`,
              },
            ],
          },
        },
      },
      timestamp: new Date().toISOString(),
    };
  }
}
