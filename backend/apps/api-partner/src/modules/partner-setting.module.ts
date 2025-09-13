import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerSetting } from '@libs/entities/partner-service';
import { PartnerSettingService } from '../services/partner-setting.service';
import { PartnerSettingController } from '../controllers/partner-setting.controller';

/**
 * Partner Setting Module
 * 
 * @description
 * - 파트너 설정 관리 모듈
 * - 파트너별 개별 설정값 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 모듈 구조
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([PartnerSetting]),
  ],
  controllers: [PartnerSettingController],
  providers: [PartnerSettingService],
  exports: [PartnerSettingService],
})
export class PartnerSettingModule {}
