import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

/**
 * 📹 카메라 제어 서비스 메인 앱
 * 카메라 제어 및 명령 처리를 위한 마이크로서비스
 */
async function bootstrap() {
  const logger = new Logger('Camera Control Service');
  
  // Winston 로거 설정 (한글화)
  const app = await NestFactory.create(AppModule, {
    logger: WinstonModule.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, context }) => {
          return `${timestamp} [${level}] ${context ? `[${context}] ` : ''}${message}`;
        }),
      ),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message, context }) => {
              return `🗓️ ${timestamp} 🔵 [${level}] 📹 ${context ? `[${context}] ` : ''}${message}`;
            }),
          ),
        }),
      ],
    }),
  });

  const globalPrefix = 'api/v1';
  app.setGlobalPrefix(globalPrefix);

  // 🔒 보안 미들웨어 설정
  app.use(helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
  }));

  // 🚦 속도 제한 설정 (카메라 제어는 실시간 성능이 중요하므로 상대적으로 높은 제한)
  app.use(
    rateLimit({
      windowMs: 1 * 60 * 1000, // 1분 윈도우
      max: 1000, // 디바이스당 1분에 1000 요청 제한 (카메라 제어는 빈번할 수 있음)
      message: '요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.',
      skipSuccessfulRequests: false,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  // 🌐 CORS 설정
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: process.env.CORS_CREDENTIALS === 'true',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin'],
    exposedHeaders: ['X-Rate-Limit-Remaining', 'X-Rate-Limit-Reset'],
  });

  // 📝 전역 파이프 설정 (검증 및 변환)
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      disableErrorMessages: process.env.NODE_ENV === 'production',
      validateCustomDecorators: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // 📋 서비스 정보 설정
  const port = process.env.CAMERA_CONTROL_PORT || 3090;
  
  logger.log('🚀 카메라 제어 서비스 준비 중...');
  logger.log(`📹 서비스 포트: ${port}`);
  logger.log(`🔧 모드: ${process.env.NODE_ENV || 'development'}`);
  logger.log(`📋 로그 레벨: ${process.env.LOG_LEVEL || 'info'}`);
  logger.log(`📍 글로벌 접두사: ${globalPrefix}`);
  
  await app.listen(port, '0.0.0.0');
  
  logger.log(`✅ 카메라 제어 서비스가 성공적으로 시작되었습니다! (포트: ${port})`);
  logger.log(`🌐 접속 URL: http://localhost:${port}/${globalPrefix}`);
  logger.log(`📊 헬스 체크: http://localhost:${port}/${globalPrefix}/camera-control/health`);
  
  // 🤝 우아한 종료 처리
  process.on('SIGTERM', async () => {
    logger.log('📤 SIGTERM 받음 - 카메라 제어 서비스 종료 중...');
    await app.close();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    logger.log('📤 SIGINT 받음 - 카메라 제어 서비스 종료 중...');
    await app.close();
    process.exit(0);
  });
}

// 🎯 애플리케이션 시작
bootstrap().catch((error) => {
  const logger = new Logger('Bootstrap');
  logger.error('❌ 카메라 제어 서비스 시작 실패:', error);
  process.exit(1);
});
