import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // 보안 미들웨어 설정 (환경변수 기반)
  const helmetCspEnabled = process.env.HELMET_CSP_ENABLED === 'true';
  const helmetHstsMaxAge = parseInt(process.env.HELMET_HSTS_MAX_AGE || '31536000', 10);
  const helmetHstsIncludeSubdomains = process.env.HELMET_HSTS_INCLUDE_SUBDOMAINS === 'true';
  const helmetHstsPreload = process.env.HELMET_HSTS_PRELOAD === 'true';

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
  const rateLimitWindowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10); // 기본 15분
  const authRateLimitMax = parseInt(process.env.AUTH_RATE_LIMIT_MAX_REQUESTS || '5', 10);
  const apiRateLimitMax = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10);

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

  // 글로벌 파이프 설정
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // CORS 설정 강화 (기존 CORS_ORIGIN과 호환)
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // 기존 CORS_ORIGIN과 새로운 CORS_ORIGINS 모두 지원
      const legacyOrigin = process.env.CORS_ORIGIN;
      const newOrigins = process.env.CORS_ORIGINS?.split(',');
      const allowedOrigins = newOrigins || (legacyOrigin ? [legacyOrigin] : ['http://localhost:3000']);
      
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'), false);
      }
    },
    credentials: process.env.CORS_CREDENTIALS === 'true' || true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
  });

  // Swagger 설정
  const config = new DocumentBuilder()
    .setTitle('SoloLite API Gateway')
    .setDescription('SoloLite 마이크로서비스 API Gateway 문서')
    .setVersion('1.0')
    .addTag('auth', '인증 관련 API')
    .addTag('health', '헬스체크 API')
    .addTag('camera', '카메라 관리 API')
    .addTag('wza-monitor', 'WZA 모니터링 API')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = parseInt(process.env.GATEWAY_PORT || '3000', 10);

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
