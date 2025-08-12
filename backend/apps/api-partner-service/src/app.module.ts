import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Partner } from './partner/partner.entity';
import { ApiKey } from './partner/api-key.entity';
import { ApiKeyHistory } from './partner/api-key-history.entity';
import { PartnerService } from './partner/partner.service';
import { PartnerGrpcController } from './partner/partner.controller';
import { getDatabaseReplicationConfig } from './config/database.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: './.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        replication: getDatabaseReplicationConfig(config),
        synchronize: false,
        logging: true,
      }),
    }),
    TypeOrmModule.forFeature([Partner, ApiKey, ApiKeyHistory]),
  ],
  controllers: [PartnerGrpcController],
  providers: [PartnerService],
})
export class AppModule {}
