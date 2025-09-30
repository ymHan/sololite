import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // 보안 미들웨어 설정 (환경변수 기반)
  const helmetCspEnabled = configService.get('HELMET_CSP_ENABLED', true);
  const helmetHstsMaxAge = configService.get('HELMET_HSTS_MAX_AGE', 31536000);
  const helmetHstsIncludeSubdomains = configService.get('HELMET_HSTS_INCLUDE_SUBDOMAINS', true);
  const helmetHstsPreload = configService.get('HELMET_HSTS_PRELOAD', true);

  app.use(helmet({
    contentSecurityPolicy: helmetCspEnabled ? {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    } : false,
    crossOriginEmbedderPolicy: false,
    hsts: {
      maxAge: helmetHstsMaxAge,
      includeSubDomains: helmetHstsIncludeSubdomains,
      preload: helmetHstsPreload,
    },
  }));

  // Rate Limiting 설정 (환경변수 기반)
  const rateLimitWindowMs = configService.get('RATE_LIMIT_WINDOW_MS', 900000); // 기본 15분
  const authRateLimitMax = configService.get('AUTH_RATE_LIMIT_MAX_REQUESTS', 5);
  const apiRateLimitMax = configService.get('RATE_LIMIT_MAX_REQUESTS', 100);

  const authRateLimit = rateLimit({
    windowMs: rateLimitWindowMs,
    max: authRateLimitMax,
    message: {
      error: 'Too many authentication attempts, please try again later.',
      retryAfter: `${Math.ceil(rateLimitWindowMs / 60000)} minutes`,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true, // 성공한 요청은 카운트하지 않음
  });

  const apiRateLimit = rateLimit({
    windowMs: rateLimitWindowMs,
    max: apiRateLimitMax,
    message: {
      error: 'Too many requests from this IP, please try again later.',
      retryAfter: `${Math.ceil(rateLimitWindowMs / 60000)} minutes`,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // 헬스체크 엔드포인트는 제외
      return req.path === '/health' || req.path.startsWith('/health/');
    },
  });

  app.use('/auth', authRateLimit); // 인증 API는 더 엄격한 제한
  app.use(apiRateLimit); // 일반 API 제한

  // 글로벌 파이프, 인터셉터, 필터 설정
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // CORS 설정 강화 (기존 CORS_ORIGIN과 호환)
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // 기존 CORS_ORIGIN과 새로운 CORS_ORIGINS 모두 지원
      const legacyOrigin = configService.get('CORS_ORIGIN');
      const newOrigins = configService.get('CORS_ORIGINS')?.split(',');
      const allowedOrigins = newOrigins || (legacyOrigin ? [legacyOrigin] : ['http://localhost:3000']);
      
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'), false);
      }
    },
    credentials: configService.get('CORS_CREDENTIALS', true),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
  });

  // Swagger 설정 - V1 API
  const configV1 = new DocumentBuilder()
    .setTitle('SoloLite API Gateway v1')
    .setDescription(`
      SoloLite 마이크로서비스 통합 API 문서 (v1.0.0)
      
      ## 서비스 개요
      - **인증 서비스**: 사용자 인증, API 키 관리
      - **관리자 서비스**: 시스템 관리, 사용자 관리
      - **카메라 서비스**: 카메라 모델 및 디바이스 관리
      - **파트너 서비스**: 파트너 관리 및 권한 설정
      - **파일 업로드 서비스**: 파일 업로드 및 관리
      - **미디어 라우터 서비스**: 미디어 스트림 라우팅
      - **WZA 모니터 서비스**: Wowza 서버 모니터링
      - **BullMQ 서비스**: 큐 관리 및 작업 처리
      
      ## 인증 방식
      - **Bearer Token**: JWT 토큰 기반 인증
      - **API Key**: X-API-Key 헤더를 통한 API 키 인증
      
      ## API 버전 정보
      - **현재 버전**: v1.0.0
      - **상태**: 안정 (Stable)
      - **출시일**: 2024-01-01
      - **보안 업데이트**: 지원
      - **기능 업데이트**: 지원 안함
    `)
    .setVersion('1.0.0')
    .addTag('auth', '인증 관련 API - 사용자 인증, API 키 관리')
    .addTag('admin', '관리자 API - 시스템 관리, 사용자 관리')
    .addTag('camera', '카메라 관리 API - 카메라 모델 및 디바이스 관리')
    .addTag('partner', '파트너 관리 API - 파트너 관리 및 권한 설정')
    .addTag('file-upload', '파일 업로드 API - 파일 업로드 및 관리')
    .addTag('media-router', '미디어 라우터 API - 미디어 스트림 라우팅')
    .addTag('wza-monitor', 'WZA 모니터링 API - Wowza 서버 모니터링')
    .addTag('bullmq', 'BullMQ 큐 관리 API - 큐 관리 및 작업 처리')
    .addTag('health', '헬스체크 API - 서비스 상태 확인')
    .addTag('version', 'API 버전 관리 - 버전 정보 및 호환성')
    .addTag('auth-guide', '인증 가이드 - JWT 및 API 키 사용법')
    .addTag('postman', 'Postman 컬렉션 - API 테스트 도구')
    .addTag('sdk', '클라이언트 SDK - 다양한 언어 지원')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'JWT 토큰을 입력하세요. 예: Bearer <token>',
        in: 'header',
      },
      'JWT-auth',
    )
    .addApiKey(
      {
        type: 'apiKey',
        name: 'X-API-Key',
        in: 'header',
        description: 'API 키를 입력하세요',
      },
      'api-key',
    )
    .addServer('http://localhost:3000', '개발 환경')
    .addServer('https://api.aisportstv.co.kr', '프로덕션 환경')
    .build();

  // V1 API 문서 생성
  const documentV1 = SwaggerModule.createDocument(app, configV1);
  SwaggerModule.setup('api/docs/v1', app, documentV1, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'none',
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
      tryItOutEnabled: true,
    },
    customSiteTitle: 'SoloLite API Documentation v1',
    customfavIcon: '/favicon.ico',
    customCss: `
      .swagger-ui .topbar { display: none; }
      .swagger-ui .info { margin: 20px 0; }
      .swagger-ui .info .title { color: #3b82f6; }
      .swagger-ui .info .description { margin: 20px 0; }
    `,
  });

  // 기본 문서 (V1로 리다이렉트)
  SwaggerModule.setup('api/docs', app, documentV1, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'none',
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
      tryItOutEnabled: true,
    },
    customSiteTitle: 'SoloLite API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: `
      .swagger-ui .topbar { display: none; }
      .swagger-ui .info { margin: 20px 0; }
      .swagger-ui .info .title { color: #3b82f6; }
      .swagger-ui .info .description { margin: 20px 0; }
    `,
  });

  const port = configService.get('GATEWAY_PORT', 3000);

  // 포트 충돌 방지
  try {
    await app.listen(port);
    logger.log(`🚀 API Gateway is running on port ${port}`);
    logger.log(`📚 Swagger UI available at http://localhost:${port}/api/docs`);
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && error.code === 'EADDRINUSE') {
      const nextPort = port + 1;
      logger.error(`Port ${port} is already in use. Trying port ${nextPort}`);
      await app.listen(nextPort);
      logger.log(`🚀 API Gateway is running on port ${nextPort}`);
      logger.log(`📚 Swagger UI available at http://localhost:${nextPort}/api/docs`);
    } else {
      throw error;
    }
  }
}

bootstrap().catch((error) => {
  console.error('Failed to start API Gateway:', error);
  process.exit(1);
});
