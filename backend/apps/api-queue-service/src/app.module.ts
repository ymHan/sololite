import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { CommonConfigModule } from '@libs/config';
import { CommonLoggerModule, RequestIdMiddleware } from '@libs/logger';
import { CommonDatabaseModule } from '@libs/database';
import { CommmonQueueModule } from '@libs/queue';
import { QueueModule } from './queue.module';

@Module({
  imports: [
    CommonConfigModule,
    CommonLoggerModule,
    CommonDatabaseModule,
    CommmonQueueModule,
    QueueModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('*'); // x-request-id 부여 + ALS 저장
  }
}
