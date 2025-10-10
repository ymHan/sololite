import { Controller, Get, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { PostmanCollectionService } from '../services/postman-collection.service';

@ApiTags('Postman - API 테스트')
@Controller('api/docs')
export class PostmanController {
  // ESLint가 constructor parameter property를 사용으로 인식하지 못하는 경우 방지

  constructor(private readonly postmanCollectionService: PostmanCollectionService) {}

  @Get('postman')
  @ApiOperation({
    summary: 'Postman 컬렉션 다운로드',
    description:
      'SoloLite API의 Postman 컬렉션을 다운로드합니다. 모든 API 엔드포인트와 인증 설정이 포함되어 있습니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'Postman 컬렉션 다운로드 성공',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          description: 'Postman 컬렉션 JSON 파일',
        },
      },
    },
  })
  async getPostmanCollection(@Res() res: Response) {
    // Postman 컬렉션 생성
    const postmanCollection = this.postmanCollectionService.generatePostmanCollection();

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="SoloLite-API-Collection.json"');
    res.json(postmanCollection);
  }

  @Get('openapi.json')
  @ApiOperation({
    summary: 'OpenAPI 스펙 다운로드',
    description: 'SoloLite API의 OpenAPI 3.0 스펙을 JSON 형식으로 다운로드합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'OpenAPI 스펙 다운로드 성공',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          description: 'OpenAPI 3.0 스펙 JSON 파일',
        },
      },
    },
  })
  async getOpenApiSpec(@Res() res: Response) {
    // OpenAPI 스펙을 JSON으로 반환
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="SoloLite-API-OpenAPI.json"');

    // 실제 OpenAPI 스펙은 SwaggerModule에서 생성되므로 여기서는 기본 구조만 제공
    const openApiSpec = {
      openapi: '3.0.0',
      info: {
        title: 'SoloLite API Gateway',
        description: 'SoloLite 마이크로서비스 통합 API 문서',
        version: '1.0.0',
        contact: {
          name: 'SoloLite API Support',
          email: 'support@sololite.com',
        },
      },
      servers: [
        {
          url: 'http://localhost:3000',
          description: '개발 환경',
        },
        {
          url: 'https://api.aisportstv.co.kr',
          description: '프로덕션 환경',
        },
      ],
      security: [
        {
          bearerAuth: [],
        },
        {
          apiKey: [],
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
          apiKey: {
            type: 'apiKey',
            in: 'header',
            name: 'X-API-Key',
          },
        },
      },
      paths: {
        '/api/docs/postman': {
          get: {
            summary: 'Postman 컬렉션 다운로드',
            description: 'SoloLite API의 Postman 컬렉션을 다운로드합니다.',
            responses: {
              '200': {
                description: 'Postman 컬렉션 다운로드 성공',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                    },
                  },
                },
              },
            },
          },
        },
      },
    };

    res.json(openApiSpec);
  }
}
