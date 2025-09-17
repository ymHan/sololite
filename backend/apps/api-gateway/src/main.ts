import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { readFileSync } from 'fs';

import { AppModule } from './app.module';
import { GatewayExceptionFilter } from './filters/gateway-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Global prefix - removed to use v1/ directly
  // const apiPrefix = configService.get('API_PREFIX', 'api');
  // app.setGlobalPrefix(apiPrefix);

  // Serve favicon
  app.useStaticAssets(join(__dirname, '..', 'public'), {
    prefix: '/',
  });

  // Enable CORS
  app.enableCors({
    origin: configService.get('ALLOWED_ORIGINS')?.split(',') || ['http://localhost:3000'],
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new GatewayExceptionFilter());

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Solo Lite API Gateway')
    .setDescription('Unified entry point for all Solo Lite microservices')
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('Gateway', 'Gateway management endpoints')
    .addTag('Admin Service Proxy', 'Admin service proxy endpoints')
    .addTag('Camera Service Proxy', 'Camera service proxy endpoints')
    .addTag('Partner Service Proxy', 'Partner service proxy endpoints')
    .addTag('WZA Monitor Service Proxy', 'WZA Monitor service proxy endpoints')
    .addTag('Auth Service Proxy', 'Authentication service proxy endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: (controllerKey: string, methodKey: string) => methodKey,
  });
  
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      tryItOutEnabled: true,
      filter: true,
      showRequestHeaders: true,
      showCommonExtensions: true,
    },
    customSiteTitle: 'Solo Lite API Gateway Documentation',
    customfavIcon: '/favicon.ico',
    customCss: '.swagger-ui .topbar { display: none }',
    customJs: [
      'https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-bundle.js',
      'https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-standalone-preset.js',
    ],
    customCssUrl: 'https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui.css',
    customJsStr: `
      window.onload = function() {
        const ui = SwaggerUIBundle({
          url: '/docs-json',
          dom_id: '#swagger-ui',
          deepLinking: true,
          presets: [
            SwaggerUIBundle.presets.apis,
            SwaggerUIStandalonePreset
          ],
          plugins: [
            SwaggerUIBundle.plugins.DownloadUrl
          ],
          layout: "StandaloneLayout",
          persistAuthorization: true,
          displayRequestDuration: true,
          tryItOutEnabled: true,
          filter: true,
          showRequestHeaders: true,
          showCommonExtensions: true
        });
      };
    `,
  });

  // Start server
  const port = configService.get('GATEWAY_PORT', 3000);
  const host = configService.get('GATEWAY_HOST', '0.0.0.0');

  await app.listen(port, host);

  logger.log(`🚀 API Gateway is running on: http://${host}:${port}`);
  logger.log(`📚 Swagger documentation: http://${host}:${port}/docs`);
  logger.log(`🔍 Health check: http://${host}:${port}/v1/gateway/health`);
}

bootstrap().catch((error) => {
  console.error('Failed to start API Gateway:', error);
  process.exit(1);
});
