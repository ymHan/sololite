import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PartnerSetting } from '@libs/entities/partner-service';
import { 
  SetPartnerSettingDto, 
  GetPartnerSettingsDto, 
  DeletePartnerSettingDto 
} from '../dto/partner-setting.dto';
import { PartnerAuditLogService } from './partner-audit-log.service';

/**
 * Partner Setting Service
 * 
 * @description
 * - 파트너 설정 관리 서비스
 * - 파트너별 개별 설정값 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 서비스 구조
 */
@Injectable()
export class PartnerSettingService {
  constructor(
    @InjectRepository(PartnerSetting)
    private readonly partnerSettingRepository: Repository<PartnerSetting>,
    private readonly auditLogService: PartnerAuditLogService,
  ) {}

  /**
   * 파트너 설정 생성/수정
   * @param setPartnerSettingDto - 파트너 설정 DTO
   * @returns 설정 정보
   */
  async setSetting(setPartnerSettingDto: SetPartnerSettingDto): Promise<PartnerSetting> {
    const { partner_id, setting_key, setting_value } = setPartnerSettingDto;

    // 기존 설정 조회
    const existingSetting = await this.partnerSettingRepository.findOne({
      where: { partner_id, setting_key, deleted_at: IsNull() },
    });

    if (existingSetting) {
      // 기존 설정 업데이트
      const oldValue = existingSetting.setting_value;
      existingSetting.setting_value = setting_value;
      
      const updatedSetting = await this.partnerSettingRepository.save(existingSetting);

      // 감사 로그 기록
      await this.auditLogService.create({
        partner_id,
        action: 'setting_updated',
        old_values: { [setting_key]: oldValue },
        new_values: { [setting_key]: setting_value },
      });

      return updatedSetting;
    } else {
      // 새 설정 생성
      const newSetting = this.partnerSettingRepository.create({
        partner_id,
        setting_key,
        setting_value,
      });

      const savedSetting = await this.partnerSettingRepository.save(newSetting);

      // 감사 로그 기록
      await this.auditLogService.create({
        partner_id,
        action: 'setting_created',
        new_values: { [setting_key]: setting_value },
      });

      return savedSetting;
    }
  }

  /**
   * 파트너 설정 조회
   * @param getPartnerSettingsDto - 파트너 설정 조회 DTO
   * @returns 설정 목록
   */
  async getSettings(getPartnerSettingsDto: GetPartnerSettingsDto): Promise<PartnerSetting[]> {
    const { partner_id } = getPartnerSettingsDto;

    const settings = await this.partnerSettingRepository.find({
      where: { partner_id, deleted_at: IsNull() },
      order: { setting_key: 'ASC' },
    });

    return settings;
  }

  /**
   * 특정 설정 조회
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키
   * @returns 설정 정보
   */
  async getSetting(partnerId: string, settingKey: string): Promise<PartnerSetting> {
    const setting = await this.partnerSettingRepository.findOne({
      where: { partner_id: partnerId, setting_key: settingKey, deleted_at: IsNull() },
    });

    if (!setting) {
      throw new NotFoundException(`설정 '${settingKey}'를 찾을 수 없습니다.`);
    }

    return setting;
  }

  /**
   * 파트너 설정 삭제
   * @param deletePartnerSettingDto - 파트너 설정 삭제 DTO
   */
  async deleteSetting(deletePartnerSettingDto: DeletePartnerSettingDto): Promise<void> {
    const { partner_id, setting_key } = deletePartnerSettingDto;

    const setting = await this.getSetting(partner_id, setting_key);

    // 변경 전 값 저장
    const oldValue = setting.setting_value;

    // Soft Delete 실행
    await this.partnerSettingRepository.softDelete(setting.id);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id,
      action: 'setting_deleted',
      old_values: { [setting_key]: oldValue },
      new_values: { [setting_key]: null },
    });
  }

  /**
   * 여러 설정을 한 번에 설정
   * @param partnerId - 파트너 ID
   * @param settings - 설정 객체
   * @returns 설정된 설정 목록
   */
  async setMultipleSettings(partnerId: string, settings: Record<string, any>): Promise<PartnerSetting[]> {
    const results: PartnerSetting[] = [];

    for (const [key, value] of Object.entries(settings)) {
      const setting = await this.setSetting({
        partner_id: partnerId,
        setting_key: key,
        setting_value: value,
      });
      results.push(setting);
    }

    return results;
  }

  /**
   * 설정 값을 문자열로 반환
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키
   * @returns 설정 값 문자열
   */
  async getSettingAsString(partnerId: string, settingKey: string): Promise<string> {
    const setting = await this.getSetting(partnerId, settingKey);
    return setting.getValueAsString();
  }

  /**
   * 설정 값을 숫자로 반환
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키
   * @returns 설정 값 숫자
   */
  async getSettingAsNumber(partnerId: string, settingKey: string): Promise<number | null> {
    const setting = await this.getSetting(partnerId, settingKey);
    return setting.getValueAsNumber();
  }

  /**
   * 설정 값을 불린으로 반환
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키
   * @returns 설정 값 불린
   */
  async getSettingAsBoolean(partnerId: string, settingKey: string): Promise<boolean | null> {
    const setting = await this.getSetting(partnerId, settingKey);
    return setting.getValueAsBoolean();
  }

  /**
   * 설정 값을 객체로 반환
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키
   * @returns 설정 값 객체
   */
  async getSettingAsObject(partnerId: string, settingKey: string): Promise<any> {
    const setting = await this.getSetting(partnerId, settingKey);
    return setting.getValueAsObject();
  }

  /**
   * 설정 값을 배열로 반환
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키
   * @returns 설정 값 배열
   */
  async getSettingAsArray(partnerId: string, settingKey: string): Promise<any[] | null> {
    const setting = await this.getSetting(partnerId, settingKey);
    return setting.getValueAsArray();
  }

  /**
   * 기본 설정값으로 초기화
   * @param partnerId - 파트너 ID
   * @returns 초기화된 설정 목록
   */
  async initializeDefaultSettings(partnerId: string): Promise<PartnerSetting[]> {
    const defaultSettings = {
      max_video_duration_minutes: 120,
      allowed_formats: ['mp4', 'webm', 'avi', 'mov'],
      auto_thumbnail_generation: true,
      max_file_size_gb: 10,
      webhook_enabled: false,
      notification_email: '',
      notification_sms: '',
      timezone: 'Asia/Seoul',
      language: 'ko',
    };

    return this.setMultipleSettings(partnerId, defaultSettings);
  }

  /**
   * 설정 검증
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키
   * @param value - 검증할 값
   * @returns 검증 결과
   */
  async validateSetting(partnerId: string, settingKey: string, value: any): Promise<boolean> {
    try {
      const setting = await this.getSetting(partnerId, settingKey);
      return setting.isValueEqual(value);
    } catch {
      return false;
    }
  }

  /**
   * 파트너별 설정 통계 조회
   * @param partnerId - 파트너 ID
   * @returns 설정 통계
   */
  async getSettingStatistics(partnerId: string): Promise<{
    total: number;
    categories: Record<string, number>;
  }> {
    const settings = await this.getSettings({ partner_id: partnerId });
    
    const categories: Record<string, number> = {};
    settings.forEach(setting => {
      const category = setting.setting_key.split('.')[0];
      categories[category] = (categories[category] || 0) + 1;
    });

    return {
      total: settings.length,
      categories,
    };
  }

  /**
   * 설정 백업
   * @param partnerId - 파트너 ID
   * @returns 백업된 설정 데이터
   */
  async backupSettings(partnerId: string): Promise<Record<string, any>> {
    const settings = await this.getSettings({ partner_id: partnerId });
    
    const backup: Record<string, any> = {};
    settings.forEach(setting => {
      backup[setting.setting_key] = setting.setting_value;
    });

    return backup;
  }

  /**
   * 설정 복원
   * @param partnerId - 파트너 ID
   * @param backup - 복원할 설정 데이터
   * @returns 복원된 설정 목록
   */
  async restoreSettings(partnerId: string, backup: Record<string, any>): Promise<PartnerSetting[]> {
    return this.setMultipleSettings(partnerId, backup);
  }
}
