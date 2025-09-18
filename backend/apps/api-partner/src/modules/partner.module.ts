import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerController } from '../controllers/partner.controller';
import { PartnerService } from '../services/partner.service';
import { PartnerSeedService } from '../seeds/partner.seed';
import { SeedPartnerCommand, ResetPartnerSeedCommand } from '../commands/seed.command';
import { 
  Partner,
  PartnerSetting,
  PartnerPermission,
  PartnerUsage,
  PartnerAuditLog,
} from '@libs/entities/partner-service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Partner,
      PartnerSetting,
      PartnerPermission,
      PartnerUsage,
      PartnerAuditLog,
    ]),
  ],
  controllers: [PartnerController],
  providers: [
    PartnerService,
    PartnerSeedService,
    SeedPartnerCommand,
    ResetPartnerSeedCommand,
  ],
  exports: [PartnerService, PartnerSeedService],
})
export class PartnerModule {}
