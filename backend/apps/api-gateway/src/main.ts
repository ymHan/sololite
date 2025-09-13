import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { 
  bootstrapApp,
  CommonLoggerModule,
  AllExceptionsFilter,
  RequestIdMiddleware 
} from '@libs/common';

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
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // 공통 로거 모듈 적용
  const loggerModule = app.get(CommonLoggerModule);
  
  // 글로벌 파이프 설정
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 공통 예외 필터 적용
  const allExceptionsFilter = app.get(AllExceptionsFilter);
  app.useGlobalFilters(allExceptionsFilter);

  // 공통 미들웨어 적용
  const requestIdMiddleware = app.get(RequestIdMiddleware);
  app.use(requestIdMiddleware.use.bind(requestIdMiddleware));

  // 헬스 체크 엔드포인트
  app.getHttpAdapter().get('/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'api-gateway',
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  });

  // 공통 부트스트랩 유틸리티 사용
  await bootstrapApp({
    app,
    serviceName: 'SoliLite API Gateway',
    defaultPort: 3000,
    swaggerTitle: 'SoliLite API Gateway',
    swaggerDescription: 'SoliLite 마이크로서비스 API 게이트웨이',
    swaggerTags: [
      { name: 'Gateway', description: '게이트웨이 관련 API' },
      { name: 'Partner', description: '파트너 관련 API' },
      { name: 'Queue', description: '큐 관리 API' },
      { name: 'Auth', description: '인증 관련 API' },
      { name: 'Health', description: '헬스체크 API' },
    ],
    enableCors: true,
  });
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start API Gateway:', error);
  process.exit(1);
});
