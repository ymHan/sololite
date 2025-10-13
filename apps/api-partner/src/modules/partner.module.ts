import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PartnerEntity,
  PartnerSettingEntity,
  PartnerPermissionEntity,
  PartnerUsageEntity,
  PartnerAuditLogEntity,
} from '@libs/entities/partner-service';
import { PartnerService } from '../services/partner.service';
import { PartnerController } from '../controllers/partner.controller';
import { HealthController } from '../controllers/health.controller';
import { HealthService } from '../services/health.service';

@Module({
  imports: [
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
  controllers: [PartnerController, HealthController],
  providers: [PartnerService, HealthService],
  exports: [PartnerService],
})
export class PartnerModule {}
