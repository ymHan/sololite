import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerAuditLog } from '@libs/entities/partner-service';
import { PartnerAuditLogService } from '../services/partner-audit-log.service';
import { PartnerAuditLogController } from '../controllers/partner-audit-log.controller';

/**
 * Partner Audit Log Module
 * 
 * @description
 * - 파트너 감사 로그 관리 모듈
 * - 파트너 관련 모든 작업의 감사 로그 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 모듈 구조
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([PartnerAuditLog]),
  ],
  controllers: [PartnerAuditLogController],
  providers: [PartnerAuditLogService],
  exports: [PartnerAuditLogService],
})
export class PartnerAuditLogModule {}
