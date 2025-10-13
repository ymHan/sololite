import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

// libs 공통 라이브러리 import
import { redisConfig, jwtConfig, envValidation } from '@libs/config';
import { LoggerModule } from '@libs/shared';
import { GrpcModule, GrpcServerModule } from '@libs/grpc';
import { FileUploadDatabaseModule } from '@libs/database';
import { SecurityModule } from '@libs/common/security';

// 로컬 모듈들
import { FileUploadModule } from '../modules/file-upload.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.production', '.env.local'],
      load: [redisConfig, jwtConfig],
      validationSchema: envValidation,
    }),
    LoggerModule,
    GrpcModule,
    GrpcServerModule,
    FileUploadDatabaseModule,
    SecurityModule, // Rate Limiting 및 보안 기능
    FileUploadModule,
  ],
})
export class AppModule {}
