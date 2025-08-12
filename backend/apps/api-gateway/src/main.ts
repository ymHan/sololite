import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { WinstonLogger } from '@libs/common/config/logger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: WinstonLogger });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('Sololite API')
    .setDescription('API documentation for Sololite')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-doces', app, document);

  await app.listen(process.env.PORT || 3000);
  WinstonLogger.log('info', `API Gateway is running on port ${process.env.PORT || 3000}`);
}

bootstrap();
