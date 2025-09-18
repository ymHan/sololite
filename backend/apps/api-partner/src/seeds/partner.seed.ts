import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Partner } from '@libs/entities/partner-service';
import { PartnerSetting } from '@libs/entities/partner-service';
import { PartnerPermission } from '@libs/entities/partner-service';

/**
 * 파트너 서비스 시드 데이터
 * SQL의 기본 데이터 삽입 부분을 NestJS로 구현
 */
@Injectable()
export class PartnerSeedService {
  constructor(
    @InjectRepository(Partner)
    private partnerRepository: Repository<Partner>,
    @InjectRepository(PartnerSetting)
    private partnerSettingRepository: Repository<PartnerSetting>,
    @InjectRepository(PartnerPermission)
    private partnerPermissionRepository: Repository<PartnerPermission>,
  ) {}

  /**
   * 시스템 파트너 생성 (SQL의 기본 데이터 삽입 대체)
   */
  async seedSystemPartner(): Promise<void> {
    const systemPartnerId = '00000000-0000-0000-0000-000000000000';
    
    // 시스템 파트너가 이미 존재하는지 확인
    const existingPartner = await this.partnerRepository.findOne({
      where: { id: systemPartnerId },
    });

    if (!existingPartner) {
      // 시스템 파트너 생성
      const systemPartner = this.partnerRepository.create({
        id: systemPartnerId,
        name: 'Solo Lite System',
        api_key: 'system-api-key-64-chars-long-for-internal-use-only',
        is_active: true,
        created_by: systemPartnerId, // 자기 자신이 생성자
      });

      await this.partnerRepository.save(systemPartner);
      console.log('✅ 시스템 파트너 생성 완료');
    } else {
      console.log('ℹ️  시스템 파트너가 이미 존재합니다');
    }
  }

  /**
   * 기본 권한 생성 (SQL의 기본 권한 정의 대체)
   */
  async seedDefaultPermissions(): Promise<void> {
    const systemPartnerId = '00000000-0000-0000-0000-000000000000';
    
    const defaultPermissions = [
      { key: 'video.upload', granted: true },
      { key: 'video.download', granted: true },
      { key: 'clip.create', granted: true },
      { key: 'thumbnail.generate', granted: true },
      { key: 'api.unlimited', granted: true },
    ];

    for (const perm of defaultPermissions) {
      const existingPermission = await this.partnerPermissionRepository.findOne({
        where: {
          partner_id: systemPartnerId,
          permission_key: perm.key,
        },
      });

      if (!existingPermission) {
        const permission = this.partnerPermissionRepository.create({
          partner_id: systemPartnerId,
          permission_key: perm.key,
          is_granted: perm.granted,
        });

        await this.partnerPermissionRepository.save(permission);
      }
    }

    console.log('✅ 기본 권한 생성 완료');
  }

  /**
   * 기본 설정값 생성 (SQL의 기본 설정값 정의 대체)
   */
  async seedDefaultSettings(): Promise<void> {
    const systemPartnerId = '00000000-0000-0000-0000-000000000000';
    
    const defaultSettings = [
      { key: 'max_video_duration_minutes', value: 120 },
      { key: 'allowed_formats', value: ['mp4', 'webm', 'avi', 'mov'] },
      { key: 'auto_thumbnail_generation', value: true },
      { key: 'max_file_size_gb', value: 10 },
      { key: 'webhook_enabled', value: false },
    ];

    for (const setting of defaultSettings) {
      const existingSetting = await this.partnerSettingRepository.findOne({
        where: {
          partner_id: systemPartnerId,
          setting_key: setting.key,
        },
      });

      if (!existingSetting) {
        const partnerSetting = this.partnerSettingRepository.create({
          partner_id: systemPartnerId,
          setting_key: setting.key,
          setting_value: setting.value,
        });

        await this.partnerSettingRepository.save(partnerSetting);
      }
    }

    console.log('✅ 기본 설정값 생성 완료');
  }

  /**
   * 모든 시드 데이터 실행
   */
  async runSeeds(): Promise<void> {
    console.log('🌱 파트너 서비스 시드 데이터 시작...');
    
    try {
      await this.seedSystemPartner();
      await this.seedDefaultPermissions();
      await this.seedDefaultSettings();
      
      console.log('🎉 파트너 서비스 시드 데이터 완료!');
    } catch (error) {
      console.error('❌ 시드 데이터 실행 중 오류:', error);
      throw error;
    }
  }

  /**
   * 시드 데이터 초기화 (개발용)
   */
  async resetSeeds(): Promise<void> {
    console.log('🔄 파트너 서비스 시드 데이터 초기화...');
    
    try {
      // 기본 설정 삭제
      await this.partnerSettingRepository.delete({
        partner_id: '00000000-0000-0000-0000-000000000000',
      });

      // 기본 권한 삭제
      await this.partnerPermissionRepository.delete({
        partner_id: '00000000-0000-0000-0000-000000000000',
      });

      // 시스템 파트너 삭제
      await this.partnerRepository.delete({
        id: '00000000-0000-0000-0000-000000000000',
      });

      console.log('✅ 시드 데이터 초기화 완료');
    } catch (error) {
      console.error('❌ 시드 데이터 초기화 중 오류:', error);
      throw error;
    }
  }
}
