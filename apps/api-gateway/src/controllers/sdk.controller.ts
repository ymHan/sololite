import { Controller, Get, Res, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { SdkGenerationService } from '../services/sdk-generation.service';

@ApiTags('SDK - 클라이언트 SDK')
@Controller('api/docs')
export class SdkController {
  constructor(private readonly sdkGenerationService: SdkGenerationService) {}

  @Get('sdk')
  @ApiOperation({
    summary: '클라이언트 SDK 다운로드',
    description:
      'SoloLite API의 클라이언트 SDK를 다운로드합니다. JavaScript, TypeScript, Python, Java 등 다양한 언어를 지원합니다.',
  })
  @ApiQuery({
    name: 'language',
    required: false,
    enum: ['javascript', 'typescript', 'python', 'java', 'csharp', 'go', 'php'],
    description: 'SDK 언어 (기본값: typescript)',
    example: 'typescript',
  })
  @ApiQuery({
    name: 'package',
    required: false,
    type: 'string',
    description: '패키지 이름 (기본값: sololite-api-client)',
    example: 'sololite-api-client',
  })
  @ApiQuery({
    name: 'version',
    required: false,
    type: 'string',
    description: 'SDK 버전 (기본값: 1.0.0)',
    example: '1.0.0',
  })
  @ApiResponse({
    status: 200,
    description: 'SDK 다운로드 성공',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          description: 'SDK 정보 JSON 파일',
        },
      },
    },
  })
  async generateSdk(
    @Res() res: Response,
    @Query('language') language: string = 'typescript',
    @Query('package') packageName: string = 'sololite-api-client',
    @Query('version') version: string = '1.0.0',
  ) {
    const sdkPackage = await this.sdkGenerationService.generateSdk({
      language,
      packageName,
      version,
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${packageName}-${language}-${version}.json"`,
    );
    res.send(sdkPackage);
  }

  @Get('sdk/javascript')
  @ApiOperation({
    summary: 'JavaScript SDK 다운로드',
    description: 'SoloLite API의 JavaScript SDK를 다운로드합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'JavaScript SDK 다운로드 성공',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          description: 'JavaScript SDK 정보 JSON 파일',
        },
      },
    },
  })
  async generateJavaScriptSdk(@Res() res: Response) {
    const sdkPackage = await this.sdkGenerationService.generateSdk({
      language: 'javascript',
      packageName: 'sololite-api-client-js',
      version: '1.0.0',
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="sololite-api-client-js-1.0.0.json"',
    );
    res.send(sdkPackage);
  }

  @Get('sdk/typescript')
  @ApiOperation({
    summary: 'TypeScript SDK 다운로드',
    description: 'SoloLite API의 TypeScript SDK를 다운로드합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'TypeScript SDK 다운로드 성공',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          description: 'TypeScript SDK 정보 JSON 파일',
        },
      },
    },
  })
  async generateTypeScriptSdk(@Res() res: Response) {
    const sdkPackage = await this.sdkGenerationService.generateSdk({
      language: 'typescript',
      packageName: 'sololite-api-client-ts',
      version: '1.0.0',
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="sololite-api-client-ts-1.0.0.json"',
    );
    res.send(sdkPackage);
  }

  @Get('sdk/python')
  @ApiOperation({
    summary: 'Python SDK 다운로드',
    description: 'SoloLite API의 Python SDK를 다운로드합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'Python SDK 다운로드 성공',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          description: 'Python SDK 정보 JSON 파일',
        },
      },
    },
  })
  async generatePythonSdk(@Res() res: Response) {
    const sdkPackage = await this.sdkGenerationService.generateSdk({
      language: 'python',
      packageName: 'sololite-api-client-py',
      version: '1.0.0',
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="sololite-api-client-py-1.0.0.json"',
    );
    res.send(sdkPackage);
  }

  @Get('sdk/java')
  @ApiOperation({
    summary: 'Java SDK 다운로드',
    description: 'SoloLite API의 Java SDK를 다운로드합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'Java SDK 다운로드 성공',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          description: 'Java SDK 정보 JSON 파일',
        },
      },
    },
  })
  async generateJavaSdk(@Res() res: Response) {
    const sdkPackage = await this.sdkGenerationService.generateSdk({
      language: 'java',
      packageName: 'sololite-api-client-java',
      version: '1.0.0',
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="sololite-api-client-java-1.0.0.json"',
    );
    res.send(sdkPackage);
  }

  @Get('sdk/info')
  @ApiOperation({
    summary: 'SDK 정보 조회',
    description: '지원되는 SDK 언어와 버전 정보를 조회합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'SDK 정보 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'SDK 정보를 성공적으로 조회했습니다.' },
        data: {
          type: 'object',
          properties: {
            supportedLanguages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  language: { type: 'string', example: 'typescript' },
                  name: { type: 'string', example: 'TypeScript' },
                  description: { type: 'string', example: 'TypeScript SDK for SoloLite API' },
                  version: { type: 'string', example: '1.0.0' },
                  downloadUrl: { type: 'string', example: '/api/docs/sdk/typescript' },
                },
              },
            },
            defaultPackage: { type: 'string', example: 'sololite-api-client' },
            latestVersion: { type: 'string', example: '1.0.0' },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  getSdkInfo() {
    return {
      success: true,
      message: 'SDK 정보를 성공적으로 조회했습니다.',
      data: {
        supportedLanguages: [
          {
            language: 'typescript',
            name: 'TypeScript',
            description: 'TypeScript SDK for SoloLite API',
            version: '1.0.0',
            downloadUrl: '/api/docs/sdk/typescript',
          },
          {
            language: 'javascript',
            name: 'JavaScript',
            description: 'JavaScript SDK for SoloLite API',
            version: '1.0.0',
            downloadUrl: '/api/docs/sdk/javascript',
          },
          {
            language: 'python',
            name: 'Python',
            description: 'Python SDK for SoloLite API',
            version: '1.0.0',
            downloadUrl: '/api/docs/sdk/python',
          },
          {
            language: 'java',
            name: 'Java',
            description: 'Java SDK for SoloLite API',
            version: '1.0.0',
            downloadUrl: '/api/docs/sdk/java',
          },
        ],
        defaultPackage: 'sololite-api-client',
        latestVersion: '1.0.0',
      },
      timestamp: new Date().toISOString(),
    };
  }
}
