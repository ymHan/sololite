import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Partner } from '@libs/entities/partner-service';
import { PartnerService } from '../services/partner.service';
import { PartnerController } from '../controllers/partner.controller';

/**
 * Partner Module
 * 
 * @description
 * - 파트너 기본 관리 모듈
 * - 파트너 CRUD 작업 및 API Key 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 모듈 구조
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Partner]),
  ],
  controllers: [PartnerController],
  providers: [PartnerService],
  exports: [PartnerService],
})
export class PartnerModule {}
