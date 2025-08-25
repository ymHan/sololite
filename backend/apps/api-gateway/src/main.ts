import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { getConfig } from './config/environment.config';

async function bootstrap() {
  // 환경변수 설정 로드
  const config = getConfig();
  
  // 환경별 로그 레벨 설정
  const loggerLevels = config.nodeEnv === 'production' 
    ? ['error', 'warn', 'log']
    : ['error', 'warn', 'log', 'debug', 'verbose'];

  const app = await NestFactory.create(AppModule, {
    logger: loggerLevels as any,
  });

  // 전역 파이프 설정
  app.useGlobalPipes(new ValidationPipe({ 
    whitelist: config.validationWhitelist,
    transform: config.validationTransform,
    forbidNonWhitelisted: config.validationForbidNonWhitelisted,
    forbidUnknownValues: config.validationForbidUnknownValues,
  }));

  // CORS 설정
  if (config.corsOrigin.length > 0) {
    app.enableCors({
      origin: config.corsOrigin,
      credentials: config.corsCredentials,
    });
  }

  // Swagger 설정
  if (config.swaggerEnabled) {
    console.log('🔧 Swagger 설정 시작...');
    
    const swaggerConfig = new DocumentBuilder()
      .setTitle(config.swaggerTitle)
      .setDescription(config.swaggerDescription)
      .setVersion(config.swaggerVersion)
      .addTag('admin', '관리자 서비스 API')
      .addTag('auth', '인증 서비스 API')
      .addTag('partner', '파트너 서비스 API')
      .addTag('camera', '카메라 서비스 API')
      .addTag('media', '미디어 서비스 API')
      .addTag('queue', '큐 서비스 API')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: 'Enter JWT token',
          in: 'header',
        },
        'JWT-auth',
      )
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    
    // 스웨거 문서 생성 후 태그 확인
    console.log('📋 생성된 스웨거 태그들:', Object.keys(document.tags || {}));
    console.log('🔄 생성된 스웨거 경로들:', Object.keys(document.paths || {}));
    
    // Partner 관련 경로가 있는지 확인
    const partnerPaths = Object.keys(document.paths || {}).filter(path => path.includes('partner'));
    console.log('🤝 Partner 관련 경로들:', partnerPaths);
    
    // Partner 태그가 있는지 확인
    if (document.tags) {
      const partnerTag = document.tags.find(tag => tag.name === 'Partner');
      console.log('🏷️ Partner 태그 정보:', partnerTag);
    }
    
    SwaggerModule.setup(config.swaggerPath, app, document);
    console.log(`✅ Swagger 설정 완료: http://localhost:${config.port}/${config.swaggerPath}`);
  } else {
    console.log('⚠️ Swagger가 비활성화되어 있습니다.');
  }

  await app.listen(config.port, config.host);
  
  // 로거 초기화 완료 로그
  console.log(`🚀 ${config.serviceName} is running on port ${config.port} in ${config.nodeEnv} mode`);
  console.log(`📚 API Documentation: http://localhost:3000/api-docs`);
  console.log(`🔍 Log Level: ${config.logLevel}`);
}

bootstrap();
