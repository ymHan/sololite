import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../config/cors.config';

export interface BootstrapOptions {
  app: any;
  serviceName: string;
  defaultPort: number;
  swaggerTitle: string;
  swaggerDescription: string;
  swaggerTags?: Array<{ name: string; description: string }>;
  enableCors?: boolean;
}

export async function bootstrapApp(options: BootstrapOptions) {
  const { app, serviceName, defaultPort, swaggerTitle, swaggerDescription, swaggerTags = [], enableCors = true } = options;
  
  const configService = app.get(ConfigService);
  const port = configService.get('PORT') || defaultPort;
  const environment = configService.get('NODE_ENV') || 'development';
  const logLevel = configService.get('LOG_LEVEL') || 'info';

  // CORS 설정
  if (enableCors) {
    const corsConfig = getCorsConfig(configService);
    if (corsConfig.enabled) {
      app.enableCors(corsConfig);
      Logger.log('CORS enabled', 'Bootstrap');
    } else {
      Logger.log('CORS disabled', 'Bootstrap');
    }
  }

  // Swagger 설정
  const config = new DocumentBuilder()
    .setTitle(swaggerTitle)
    .setDescription(swaggerDescription)
    .setVersion('1.0');

  swaggerTags.forEach(tag => {
    config.addTag(tag.name, tag.description);
  });

  config.addBearerAuth();

  const document = SwaggerModule.createDocument(app, config.build());
  SwaggerModule.setup('api-docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  Logger.log(`Starting ${serviceName} in ${environment} mode`, 'Bootstrap');
  Logger.log(`Log level: ${logLevel}`, 'Bootstrap');

  await app.listen(port);

  Logger.log(`🚀 ${serviceName} is running on: http://localhost:${port}`, 'Bootstrap');
  Logger.log(`Environment: ${environment}`, 'Bootstrap');
  Logger.log(`Port: ${port}`, 'Bootstrap');
  Logger.log(`📚 Swagger API Docs: http://localhost:${port}/api-docs`, 'Bootstrap');
}
