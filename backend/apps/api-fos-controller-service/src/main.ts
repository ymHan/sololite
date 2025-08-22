/**
 * FOS Controller Service - 메인 애플리케이션 진입점
 * 
 * 이 서비스는 overlay 서비스를 담당하는 fos-worker와 4대의 미디어 서버 간의 
 * 영상 배분을 판단하는 핵심 서비스입니다.
 * 
 * 주요 기능:
 * - 미디어 서버 로드 밸런싱
 * - FOS Worker 작업 분배
 * - 스트림 배분 전략 관리
 * - 시스템 상태 모니터링
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { getConfig } from './config/environment.config';

/**
 * 애플리케이션 부트스트랩 함수
 * 
 * NestJS 애플리케이션을 초기화하고 설정을 적용합니다.
 * - 환경 설정 로드
 * - 로깅 설정
 * - 전역 파이프 및 미들웨어 설정
 * - CORS 설정
 * - Swagger API 문서 설정
 * - 서버 시작
 */
async function bootstrap() {
  // 환경변수 설정 로드
  const config = getConfig();
  
  // 환경별 로그 레벨 설정
  // 프로덕션: error, warn, log만
  // 개발: debug, verbose 포함
  const loggerLevels = config.nodeEnv === 'production' 
    ? ['error', 'warn', 'log']
    : ['error', 'warn', 'log', 'debug', 'verbose'];

  const app = await NestFactory.create(AppModule, {
    logger: loggerLevels as any,
  });

  // 전역 파이프 설정 - 요청 데이터 검증 및 변환
  app.useGlobalPipes(new ValidationPipe({ 
    whitelist: config.validationWhitelist,        // DTO에 정의된 속성만 허용
    transform: config.validationTransform,         // 자동 타입 변환
    forbidNonWhitelisted: config.validationForbidNonWhitelisted,  // 정의되지 않은 속성 금지
    forbidUnknownValues: config.validationForbidUnknownValues,     // 알 수 없는 값 금지
  }));

  // CORS 설정 - Cross-Origin Resource Sharing 허용
  if (config.corsOrigin.length > 0) {
    app.enableCors({
      origin: config.corsOrigin,        // 허용할 도메인 목록
      credentials: config.corsCredentials, // 쿠키/인증 정보 포함 허용
    });
  }

  // Swagger API 문서 설정
  if (config.swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle(config.swaggerTitle)                    // API 문서 제목
      .setDescription(config.swaggerDescription)         // API 설명
      .setVersion(config.swaggerVersion)                 // API 버전
      .addTag('fos-controller', 'FOS Controller 서비스 API')      // FOS Controller 관련 API 그룹
      .addTag('media-distribution', '미디어 배분 관리 API')        // 미디어 배분 관련 API 그룹
      .addTag('fos-worker', 'FOS Worker 관리 API')               // FOS Worker 관련 API 그룹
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
    SwaggerModule.setup(config.swaggerPath, app, document);
  }

  // 서버 시작 - 지정된 포트와 호스트에서 리스닝
  await app.listen(config.port, config.host);
  
  // 서비스 시작 완료 로그 출력
  console.log(`🚀 ${config.serviceName} is running on port ${config.port} in ${config.nodeEnv} mode`);
  console.log(`📚 API Documentation: http://localhost:${config.port}/api-docs`);
  console.log(`🔍 Log Level: ${config.logLevel}`);
}

bootstrap();

