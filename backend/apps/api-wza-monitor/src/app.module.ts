import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { WzaMonitorController } from './grpc/monitor.controller';
import { BestNodeService } from './services/best-node.services';
import { MetricCollectorService } from './services/metric-collector.service';
import { RouterScoreService } from './services/router-score.service';
import { MetricCollectorProcessor } from './processors/metric-collector.processor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
      },
    }),
    BullModule.registerQueue({
      name: 'wowza-metrics',
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL, // postgres://user:pass@vip:5432/wza_monitor
        autoLoadEntities: false,
        synchronize: false,
        ssl: false,
      }),
    }),
  ],
  controllers: [WzaMonitorController],
  providers: [
    BestNodeService,
    MetricCollectorService,
    RouterScoreService,
    MetricCollectorProcessor,
  ],
})
export class AppModule {}
