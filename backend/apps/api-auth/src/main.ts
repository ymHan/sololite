import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WinstonLoggerService } from '@libs/shared';
import { GrpcServerService } from '@libs/grpc';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

/**
 * 애플리케이션 부트스트랩 함수
 * 
 * 인증 서비스의 초기화 및 설정을 담당합니다.
 * - 보안 미들웨어 설정 (Helmet, Rate Limiting)
 * - gRPC 서버 설정 및 마이크로서비스 연결
 * - HTTP 서버 시작
 */
async function bootstrap() {
  // NestJS 애플리케이션 인스턴스 생성
  const app = await NestFactory.create(AppModule);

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

  // 인증 API Rate Limiting (환경변수 기반)
  const rateLimitWindowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10);
  const authRateLimitMax = parseInt(process.env.AUTH_RATE_LIMIT_MAX_REQUESTS || '5', 10);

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

  app.use(authRateLimit);

  // gRPC 서버 설정 (libs/grpc 사용)
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createAuthServerOptions();

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 글로벌 파이프 및 인터셉터 설정
  app.useGlobalPipes();
  app.useGlobalInterceptors();

  // 모든 마이크로서비스 시작
  await app.startAllMicroservices();
  await app.listen(process.env.HTTP_PORT || 3001);

  // Winston 로거 사용
  const logger = app.get(WinstonLoggerService);
  const grpcPort = process.env.AUTH_SERVICE_PORT || 50051;
  const httpPort = process.env.HTTP_PORT || 3001;

  logger.log(
    `🚀 Auth Service is running on gRPC port ${grpcPort} and HTTP port ${httpPort}`,
    'Bootstrap',
  );
}

bootstrap().catch((error) => {
  console.error('Failed to start Auth Service:', error);
  process.exit(1);
});
