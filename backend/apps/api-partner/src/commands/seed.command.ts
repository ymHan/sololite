import { Injectable } from '@nestjs/common';
import { PartnerSeedService } from '../seeds/partner.seed';

/**
 * 파트너 서비스 시드 데이터 실행 서비스
 * 간단한 NestJS 서비스로 구현
 */
@Injectable()
export class SeedPartnerCommand {
  constructor(private readonly partnerSeedService: PartnerSeedService) {}

  async run(): Promise<void> {
    console.log('🚀 파트너 서비스 시드 데이터 생성 시작...');
    
    try {
      await this.partnerSeedService.runSeeds();
      console.log('✅ 시드 데이터 생성 완료!');
    } catch (error) {
      console.error('❌ 시드 데이터 생성 실패:', error);
      throw error;
    }
  }
}

/**
 * 파트너 서비스 시드 데이터 초기화 서비스
 */
@Injectable()
export class ResetPartnerSeedCommand {
  constructor(private readonly partnerSeedService: PartnerSeedService) {}

  async run(): Promise<void> {
    console.log('🔄 파트너 서비스 시드 데이터 초기화 시작...');
    
    try {
      await this.partnerSeedService.resetSeeds();
      console.log('✅ 시드 데이터 초기화 완료!');
    } catch (error) {
      console.error('❌ 시드 데이터 초기화 실패:', error);
      throw error;
    }
  }
}
