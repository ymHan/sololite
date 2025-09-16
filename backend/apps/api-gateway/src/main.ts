import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';

/**
 * API Gateway 애플리케이션 진입점
 * 
 * @description
 * - 모든 마이크로서비스의 진입점 역할
 * - 공통 라이브러리를 활용한 표준화된 부트스트랩
 * - 요청 라우팅 및 프록시 처리
 * - 인증 및 인가 처리
 */
async function bootstrap() {
  const logger = new Logger('Bootstrap');
  
  try {
    const app = await NestFactory.create(AppModule, {
      logger: ['error', 'warn', 'log', 'debug', 'verbose'],
    });

    // 글로벌 파이프 설정
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    // CORS 설정
    app.enableCors({
      origin: true,
      credentials: true,
    });

    // 헬스 체크 엔드포인트
    app.getHttpAdapter().get('/health', (req, res) => {
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'api-gateway',
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    });

    const port = process.env.PORT || 3000;
    await app.listen(port);
    
    logger.log(`🚀 API Gateway started on port ${port}`);
    logger.log(`📊 Health check: http://localhost:${port}/health`);
    
  } catch (error) {
    logger.error('❌ Failed to start API Gateway:', error);
    process.exit(1);
  }
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start API Gateway:', error);
  process.exit(1);
});
