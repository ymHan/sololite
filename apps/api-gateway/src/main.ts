import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { apiReference } from '@scalar/nestjs-api-reference';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import basicAuth from 'express-basic-auth';
import * as express from 'express';
import {
  SWAGGER_V1_DESCRIPTION,
  SWAGGER_TAGS,
  SWAGGER_SERVERS,
  SWAGGER_DEFAULT_CONFIG,
  SWAGGER_CUSTOM_CSS,
  SWAGGER_UI_OPTIONS,
} from './config/swagger.config';
import { SCALAR_CUSTOM_CSS } from './config/scalar.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Body parser 설정 (한글 처리를 위한 큰 limit)
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // 보안 미들웨어 설정 (환경변수 기반)
  const helmetCspEnabled = configService.get('HELMET_CSP_ENABLED', false); // 개발 환경에서는 false로 기본 설정
  const helmetHstsMaxAge = configService.get('HELMET_HSTS_MAX_AGE', 31536000);
  const helmetHstsIncludeSubdomains = configService.get('HELMET_HSTS_INCLUDE_SUBDOMAINS', true);
  const helmetHstsPreload = configService.get('HELMET_HSTS_PRELOAD', true);

  app.use(
    helmet({
      contentSecurityPolicy: helmetCspEnabled
        ? {
            directives: {
              defaultSrc: ["'self'"],
              styleSrc: [
                "'self'",
                "'unsafe-inline'",
                'https://cdn.jsdelivr.net',
                'https://fonts.googleapis.com',
                'https://unpkg.com',
                'blob:',
              ],
              scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                "'unsafe-eval'", // Scalar 필요
                'https://cdn.jsdelivr.net',
                'https://unpkg.com',
                'blob:',
              ],
              imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
              connectSrc: [
                "'self'",
                'https://cdn.jsdelivr.net',
                'https://unpkg.com',
                'https:',
                'wss:',
              ],
              fontSrc: [
                "'self'",
                'data:',
                'https://cdn.jsdelivr.net',
                'https://fonts.googleapis.com',
                'https://fonts.gstatic.com',
                'https://fonts.scalar.com',
                'https://unpkg.com',
              ],
              objectSrc: ["'none'"],
              mediaSrc: ["'self'", 'blob:'],
              frameSrc: ["'self'", 'blob:'],
              workerSrc: ["'self'", 'blob:'],
              childSrc: ["'self'", 'blob:'],
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: false, // Scalar에 필요
      hsts: {
        maxAge: helmetHstsMaxAge,
        includeSubDomains: helmetHstsIncludeSubdomains,
        preload: helmetHstsPreload,
      },
    }),
  );

  // Rate Limiting 설정 (환경변수 기반)
  const nodeEnv = configService.get('NODE_ENV', 'development');
  const rateLimitWindowMs = configService.get('RATE_LIMIT_WINDOW_MS', 900000); // 기본 15분

  // 개발 환경에서는 더 관대한 제한, 프로덕션에서는 엄격한 제한
  const authRateLimitMax = configService.get(
    'AUTH_RATE_LIMIT_MAX_REQUESTS',
    nodeEnv === 'production' ? 5 : 1000,
  );
  const apiRateLimitMax = configService.get(
    'RATE_LIMIT_MAX_REQUESTS',
    nodeEnv === 'production' ? 100 : 10000,
  );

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

  // 개발 환경에서는 rate limiting 비활성화 옵션
  if (nodeEnv !== 'production' && configService.get('DISABLE_RATE_LIMIT', false)) {
    logger.log('⚠️  Rate limiting is DISABLED in development mode');
  } else {
    app.use('/auth', authRateLimit); // 인증 API는 더 엄격한 제한
    app.use(apiRateLimit); // 일반 API 제한
    logger.log(
      `✅ Rate limiting enabled: ${apiRateLimitMax} requests per ${Math.ceil(rateLimitWindowMs / 60000)} minutes`,
    );
  }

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
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // 기존 CORS_ORIGIN과 새로운 CORS_ORIGINS 모두 지원
      const legacyOrigin = configService.get('CORS_ORIGIN');
      const newOrigins = configService.get('CORS_ORIGINS')?.split(',');
      const allowedOrigins =
        newOrigins || (legacyOrigin ? [legacyOrigin] : ['http://localhost:3000']);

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

  // Scalar API Reference 설정
  let configV1Builder = new DocumentBuilder()
    .setTitle('SoloLite API Gateway v1')
    .setDescription(SWAGGER_V1_DESCRIPTION)
    .setVersion('1.0.0');

  // 태그 추가
  SWAGGER_TAGS.forEach((tag) => {
    configV1Builder = configV1Builder.addTag(tag.name, tag.description);
  });

  // 인증 방식 추가
  configV1Builder = configV1Builder
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'JWT 토큰을 입력하세요',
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
    );

  // 서버 추가
  SWAGGER_SERVERS.forEach((server) => {
    configV1Builder = configV1Builder.addServer(server.url, server.description);
  });

  const configV1 = configV1Builder.build();

  // API 문서 보안 설정
  const apiDocsUser = configService.get('SWAGGER_USER', SWAGGER_DEFAULT_CONFIG.USER);
  const apiDocsPassword = configService.get('SWAGGER_PASSWORD', SWAGGER_DEFAULT_CONFIG.PASSWORD);
  const apiDocsEnabled = configService.get('SWAGGER_ENABLED', SWAGGER_DEFAULT_CONFIG.ENABLED);
  const apiDocsAuthEnabled = configService.get(
    'SWAGGER_AUTH_ENABLED',
    SWAGGER_DEFAULT_CONFIG.AUTH_ENABLED,
  );

  if (!apiDocsEnabled) {
    logger.warn('⚠️  API Documentation is DISABLED');
  } else {
    logger.log(`📚 Scalar API Reference is enabled`);
    if (apiDocsAuthEnabled) {
      logger.log(`🔐 API Docs authentication enabled (user: ${apiDocsUser})`);
    }
  }

  // OpenAPI 문서 생성 (Scalar가 사용)
  const documentV1 = SwaggerModule.createDocument(app, configV1);

  // Scalar API Reference 설정
  if (apiDocsEnabled) {
    // 인증이 활성화된 경우에만 미들웨어 적용
    if (apiDocsAuthEnabled) {
      const apiDocsAuthMiddleware = basicAuth({
        users: { [apiDocsUser]: apiDocsPassword },
        challenge: true,
        realm: 'SoloLite API Documentation',
      });
      app.use(
        ['/api/v1/docs', '/api/docs', '/api/v1/reference', '/api/reference'],
        apiDocsAuthMiddleware,
      );
    }

    // Scalar API Reference (v1) - Enhanced UI
    app.use(
      '/api/v1/reference',
      apiReference({
        spec: {
          content: documentV1,
        },
        theme: 'purple',
        layout: 'modern',
        darkMode: true,
        showSidebar: true,
        searchHotkey: 'k',
        metaData: {
          title: 'SoloLite API Reference v1 ✨',
          description: '현대적이고 아름다운 API 문서',
          favicon: '/favicon.ico',
        },
        customCss: SCALAR_CUSTOM_CSS,
      }),
    );

    // Scalar API Reference (레거시 경로) - Enhanced UI
    app.use(
      '/api/reference',
      apiReference({
        spec: {
          content: documentV1,
        },
        theme: 'purple',
        layout: 'modern',
        darkMode: true,
        showSidebar: true,
        searchHotkey: 'k',
        metaData: {
          title: 'SoloLite API Reference ✨',
          description: '현대적이고 아름다운 API 문서',
          favicon: '/favicon.ico',
        },
        customCss: SCALAR_CUSTOM_CSS,
      }),
    );

    // Swagger UI 설정 (Classic UI with Modern Theme)
    SwaggerModule.setup('api/v1/docs', app, documentV1, {
      customCss: SWAGGER_CUSTOM_CSS,
      customSiteTitle: 'SoloLite API Docs ✨',
      customfavIcon: '/favicon.ico',
      swaggerOptions: SWAGGER_UI_OPTIONS,
    });

    SwaggerModule.setup('api/docs', app, documentV1, {
      customCss: SWAGGER_CUSTOM_CSS,
      customSiteTitle: 'SoloLite API Docs ✨',
      customfavIcon: '/favicon.ico',
      swaggerOptions: SWAGGER_UI_OPTIONS,
    });

    // OpenAPI JSON 제공 (하위 호환성)
    app.use('/api/v1/docs-json', (_req, res) => {
      res.json(documentV1);
    });
    app.use('/api/docs-json', (_req, res) => {
      res.json(documentV1);
    });
  }

  // TODO: V2 API 추가 시 아래 코드 추가
  // const configV2 = new DocumentBuilder()
  //   .setTitle('SoloLite API Gateway v2')
  //   .setDescription('SoloLite 마이크로서비스 통합 API 문서 (v2.0.0)')
  //   .setVersion('2.0.0')
  //   .addBearerAuth()
  //   .addApiKey()
  //   .build();
  // const documentV2 = SwaggerModule.createDocument(app, configV2);
  // SwaggerModule.setup('api/v2/docs', app, documentV2, { ... });

  const port = configService.get('GATEWAY_PORT', 3000);

  // 포트 충돌 방지
  try {
    await app.listen(port);
    logger.log(`🚀 API Gateway is running on port ${port}`);

    if (apiDocsEnabled) {
      logger.log('');
      logger.log('✨ ===================================');
      logger.log('✨   API 문서 (Enhanced UI)');
      logger.log('✨ ===================================');
      logger.log(`✨ Scalar (Modern): http://localhost:${port}/api/v1/reference`);
      logger.log(`📚 Swagger (Classic): http://localhost:${port}/api/v1/docs`);
      logger.log(`📄 OpenAPI JSON: http://localhost:${port}/api/v1/docs-json`);
      if (apiDocsAuthEnabled) {
        logger.log(`🔐 인증: ${apiDocsUser} / ${apiDocsPassword}`);
      } else {
        logger.log(`🔓 인증 비활성화`);
      }
      logger.log('✨ ===================================');
      logger.log('');
    } else {
      logger.log(`📚 API Documentation is disabled in ${nodeEnv} environment`);
    }
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && error.code === 'EADDRINUSE') {
      const nextPort = port + 1;
      logger.error(`Port ${port} is already in use. Trying port ${nextPort}`);
      await app.listen(nextPort);
      logger.log(`🚀 API Gateway is running on port ${nextPort}`);

      if (apiDocsEnabled) {
        logger.log(
          `📚 Scalar API Reference (v1) available at http://localhost:${nextPort}/api/v1/reference`,
        );
        logger.log(
          `📚 Scalar API Reference (legacy) available at http://localhost:${nextPort}/api/reference`,
        );
        logger.log(`📄 OpenAPI JSON available at http://localhost:${nextPort}/api/v1/docs-json`);
        if (apiDocsAuthEnabled) {
          logger.log(`🔐 API Docs credentials: ${apiDocsUser} / ${apiDocsPassword}`);
        } else {
          logger.log(`🔓 API Docs authentication is DISABLED`);
        }
      }
    } else {
      throw error;
    }
  }
}

bootstrap().catch((error) => {
  console.error('Failed to start API Gateway:', error);
  process.exit(1);
});
