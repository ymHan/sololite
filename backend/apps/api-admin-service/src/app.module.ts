import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { AppConfigModule } from './config/config.module';
import { AdminModule } from './admin/admin.module';
import { 
  CommonLoggerModule, 
  LoggingInterceptor, 
  AllExceptionsFilter 
} from '@logger/index';
import { GrpcLoggingInterceptor } from './interceptors/grpc-logging.interceptor';

@Module({
  imports: [
    CommonLoggerModule,
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cs: ConfigService) => {
        const host = cs.get<string>('DB_WRITE_HOST')!;
        const port = cs.get<number>('DB_WRITE_PORT')!;
        const username = cs.get<string>('DB_USER')!;
        const password = cs.get<string>('DB_PASS')!;
        const database = cs.get<string>('DB_NAME')!;

        return {
          type: 'postgres',
          host,
          port,
          username,
          password,
          database,
          entities: [],
          synchronize: false,
          autoLoadEntities: true,
          logging: false,
        };
      },
    }),
    AdminModule,
  ],
  providers: [
    // gRPC 전용 로깅 인터셉터 (우선순위 높음)
    {
      provide: APP_INTERCEPTOR,
      useClass: GrpcLoggingInterceptor,
    },
    // 전역 예외 필터
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
