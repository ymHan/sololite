import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerUsage } from '@libs/entities/partner-service';
import { PartnerUsageService } from '../services/partner-usage.service';
import { PartnerUsageController } from '../controllers/partner-usage.controller';

/**
 * Partner Usage Module
 * 
 * @description
 * - 파트너 사용량 관리 모듈
 * - 파트너별 사용량 추적 및 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 모듈 구조
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([PartnerUsage]),
  ],
  controllers: [PartnerUsageController],
  providers: [PartnerUsageService],
  exports: [PartnerUsageService],
})
export class PartnerUsageModule {}
