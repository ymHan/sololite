// libs/common/logger/index.ts
import { Module } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import { winstonLoggerOptions } from './winston.logger';
import { LoggingInterceptor } from './logging.interceptor';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { RequestIdMiddleware } from './request-id.middleware';

@Module({
  imports: [WinstonModule.forRoot(winstonLoggerOptions)],
  providers: [LoggingInterceptor, AllExceptionsFilter, RequestIdMiddleware],
  exports: [WinstonModule, LoggingInterceptor, AllExceptionsFilter, RequestIdMiddleware],
})
export class CommonLoggerModule {}

// 유틸 재노출
export * from './winston.logger';
export * from './request-context';
export * from './logging.interceptor';
export * from './all-exceptions.filter';
export * from './request-id.middleware';

// 추가 유틸리티 함수들
export { getWinstonLoggerOptions } from './winston.logger';
export * from './config/environment.config';
