import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerPermission } from '@libs/entities/partner-service';
import { PartnerPermissionService } from '../services/partner-permission.service';
import { PartnerPermissionController } from '../controllers/partner-permission.controller';

/**
 * Partner Permission Module
 * 
 * @description
 * - 파트너 권한 관리 모듈
 * - 파트너별 세부 권한 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 모듈 구조
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([PartnerPermission]),
  ],
  controllers: [PartnerPermissionController],
  providers: [PartnerPermissionService],
  exports: [PartnerPermissionService],
})
export class PartnerPermissionModule {}
