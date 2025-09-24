import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PartnerEntity,
  PartnerSettingEntity,
  PartnerPermissionEntity,
  PartnerUsageEntity,
  PartnerAuditLogEntity,
} from '@libs/entities/partner-service';
import { SagaModule } from '@libs/saga';
import { PartnerService } from '../services/partner.service';
import { PartnerController } from '../controllers/partner.controller';

@Module({
  imports: [
    SagaModule,
    TypeOrmModule.forFeature(
      [
        PartnerEntity,
        PartnerSettingEntity,
        PartnerPermissionEntity,
        PartnerUsageEntity,
        PartnerAuditLogEntity,
      ],
      'write',
    ),
    TypeOrmModule.forFeature(
      [
        PartnerEntity,
        PartnerSettingEntity,
        PartnerPermissionEntity,
        PartnerUsageEntity,
        PartnerAuditLogEntity,
      ],
      'read',
    ),
  ],
  controllers: [PartnerController],
  providers: [PartnerService],
  exports: [PartnerService],
})
export class PartnerModule {}
