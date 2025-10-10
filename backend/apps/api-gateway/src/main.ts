import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import basicAuth from 'express-basic-auth';
import {
  SWAGGER_V1_DESCRIPTION,
  SWAGGER_TAGS,
  SWAGGER_SERVERS,
  SWAGGER_CUSTOM_CSS,
  SWAGGER_UI_OPTIONS,
  SWAGGER_DEFAULT_CONFIG,
} from './config/swagger.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // 보안 미들웨어 설정 (환경변수 기반)
  const helmetCspEnabled = configService.get('HELMET_CSP_ENABLED', true);
  const helmetHstsMaxAge = configService.get('HELMET_HSTS_MAX_AGE', 31536000);
  const helmetHstsIncludeSubdomains = configService.get('HELMET_HSTS_INCLUDE_SUBDOMAINS', true);
  const helmetHstsPreload = configService.get('HELMET_HSTS_PRELOAD', true);

  app.use(
    helmet({
      contentSecurityPolicy: helmetCspEnabled
        ? {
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
          }
        : false,
      crossOriginEmbedderPolicy: false,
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

  // Swagger 설정 - V1 API (설정 파일에서 가져오기)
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
    );

  // 서버 추가
  SWAGGER_SERVERS.forEach((server) => {
    configV1Builder = configV1Builder.addServer(server.url, server.description);
  });

  const configV1 = configV1Builder.build();

  // Swagger 문서 보안 설정 (.env 파일 또는 기본값 사용)
  const swaggerUser = configService.get('SWAGGER_USER', SWAGGER_DEFAULT_CONFIG.USER);
  const swaggerPassword = configService.get('SWAGGER_PASSWORD', SWAGGER_DEFAULT_CONFIG.PASSWORD);
  const swaggerEnabled = configService.get('SWAGGER_ENABLED', SWAGGER_DEFAULT_CONFIG.ENABLED);
  const swaggerAuthEnabled = configService.get(
    'SWAGGER_AUTH_ENABLED',
    SWAGGER_DEFAULT_CONFIG.AUTH_ENABLED,
  );

  if (!swaggerEnabled) {
    logger.warn('⚠️  Swagger UI is DISABLED');
  } else {
    logger.log(`📚 Swagger UI is enabled`);
    if (swaggerAuthEnabled) {
      logger.log(`🔐 Swagger authentication enabled (user: ${swaggerUser})`);
    }
  }

  // V1 API 문서 생성
  const documentV1 = SwaggerModule.createDocument(app, configV1);

  // V1 문서 경로: /api/v1/docs
  if (swaggerEnabled) {
    // 인증이 활성화된 경우에만 미들웨어 적용
    if (swaggerAuthEnabled) {
      const swaggerAuthMiddleware = basicAuth({
        users: { [swaggerUser]: swaggerPassword },
        challenge: true,
        realm: 'SoloLite API Documentation',
      });
      app.use(['/api/v1/docs', '/api/v1/docs-json'], swaggerAuthMiddleware);
    }

    SwaggerModule.setup('api/v1/docs', app, documentV1, {
      swaggerOptions: SWAGGER_UI_OPTIONS,
      customSiteTitle: 'SoloLite API Documentation v1',
      customfavIcon: '/favicon.ico',
      customCss: SWAGGER_CUSTOM_CSS,
    });

    // 기본 문서 경로도 v1 문서로 설정 (하위 호환성)
    if (swaggerAuthEnabled) {
      const swaggerAuthMiddleware = basicAuth({
        users: { [swaggerUser]: swaggerPassword },
        challenge: true,
        realm: 'SoloLite API Documentation',
      });
      app.use(['/api/docs', '/api/docs-json'], swaggerAuthMiddleware);
    }

    SwaggerModule.setup('api/docs', app, documentV1, {
      swaggerOptions: SWAGGER_UI_OPTIONS,
      customSiteTitle: 'SoloLite API Documentation',
      customfavIcon: '/favicon.ico',
      customCss: SWAGGER_CUSTOM_CSS,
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

    if (swaggerEnabled) {
      logger.log(`📚 Swagger UI (v1) available at http://localhost:${port}/api/v1/docs`);
      logger.log(`📚 Swagger UI (legacy) available at http://localhost:${port}/api/docs`);
      if (swaggerAuthEnabled) {
        logger.log(`🔐 Swagger credentials: ${swaggerUser} / ${swaggerPassword}`);
      } else {
        logger.log(`🔓 Swagger authentication is DISABLED`);
      }
    } else {
      logger.log(`📚 Swagger UI is disabled in ${nodeEnv} environment`);
    }
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && error.code === 'EADDRINUSE') {
      const nextPort = port + 1;
      logger.error(`Port ${port} is already in use. Trying port ${nextPort}`);
      await app.listen(nextPort);
      logger.log(`🚀 API Gateway is running on port ${nextPort}`);

      if (swaggerEnabled) {
        logger.log(`📚 Swagger UI (v1) available at http://localhost:${nextPort}/api/v1/docs`);
        logger.log(`📚 Swagger UI (legacy) available at http://localhost:${nextPort}/api/docs`);
        if (swaggerAuthEnabled) {
          logger.log(`🔐 Swagger credentials: ${swaggerUser} / ${swaggerPassword}`);
        } else {
          logger.log(`🔓 Swagger authentication is DISABLED`);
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
