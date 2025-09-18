import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, Between } from 'typeorm';
import { Partner } from '@libs/entities/partner-service';
import { PartnerSetting } from '@libs/entities/partner-service';
import { PartnerPermission } from '@libs/entities/partner-service';
import { PartnerUsage } from '@libs/entities/partner-service';
import { PartnerAuditLog } from '@libs/entities/partner-service';
import { CreatePartnerDto, UpdatePartnerDto, PartnerQueryDto } from '../dto/partner.dto';

@Injectable()
export class PartnerService {
  constructor(
    @InjectRepository(Partner)
    private partnerRepository: Repository<Partner>,
    @InjectRepository(PartnerSetting)
    private partnerSettingRepository: Repository<PartnerSetting>,
    @InjectRepository(PartnerPermission)
    private partnerPermissionRepository: Repository<PartnerPermission>,
    @InjectRepository(PartnerUsage)
    private partnerUsageRepository: Repository<PartnerUsage>,
    @InjectRepository(PartnerAuditLog)
    private partnerAuditLogRepository: Repository<PartnerAuditLog>,
  ) {}

  async getPartners(query: PartnerQueryDto) {
    const { page = 1, limit = 10, search, status, sortBy = 'createdAt', sortOrder = 'DESC' } = query;
    const skip = (page - 1) * limit;

    const whereConditions: any = { deleted_at: null };

    if (search) {
      whereConditions.name = Like(`%${search}%`);
    }

    if (status) {
      whereConditions.status = status;
    }

    const [partners, total] = await this.partnerRepository.findAndCount({
      where: whereConditions,
      skip,
      take: limit,
      order: { [sortBy]: sortOrder },
    });

    return {
      partners,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getPartner(id: string) {
    const partner = await this.partnerRepository.findOne({
      where: { id, deleted_at: null },
    });

    if (!partner) {
      throw new NotFoundException(`Partner with ID ${id} not found`);
    }

    return partner;
  }

  async createPartner(createPartnerDto: CreatePartnerDto, createdBy?: string) {
    // Check if partner with same name already exists
    const existingPartner = await this.partnerRepository.findOne({
      where: { name: createPartnerDto.name, deleted_at: null },
    });

    if (existingPartner) {
      throw new ConflictException(`Partner with name '${createPartnerDto.name}' already exists`);
    }

    const partner = this.partnerRepository.create({
      ...createPartnerDto,
      is_active: createPartnerDto.status !== 'inactive',
      api_key: this.generateApiKey(),
      created_by: createdBy,
    });

    const savedPartner = await this.partnerRepository.save(partner);

    // 기본 설정 및 권한 초기화
    await this.initializePartnerDefaults(savedPartner.id);

    // 감사 로그 생성
    await this.createAuditLog(
      savedPartner.id,
      'created',
      createdBy,
      null,
      { name: savedPartner.name, api_key: savedPartner.api_key },
    );

    return savedPartner;
  }

  async updatePartner(id: string, updatePartnerDto: UpdatePartnerDto, updatedBy?: string) {
    const partner = await this.getPartner(id);

    // 변경 전 값 저장 (감사 로그용)
    const oldValues = {
      name: partner.name,
      is_active: partner.is_active,
      api_key_expires_at: partner.api_key_expires_at,
    };

    // Check if name is being changed and if it conflicts
    if (updatePartnerDto.name && updatePartnerDto.name !== partner.name) {
      const existingPartner = await this.partnerRepository.findOne({
        where: { name: updatePartnerDto.name, deleted_at: null },
      });

      if (existingPartner) {
        throw new ConflictException(`Partner with name '${updatePartnerDto.name}' already exists`);
      }
    }

    Object.assign(partner, updatePartnerDto);
    partner.updated_by = updatedBy;

    const savedPartner = await this.partnerRepository.save(partner);

    // 감사 로그 생성
    await this.createAuditLog(
      id,
      'updated',
      updatedBy,
      oldValues,
      {
        name: savedPartner.name,
        is_active: savedPartner.is_active,
        api_key_expires_at: savedPartner.api_key_expires_at,
      },
    );

    return savedPartner;
  }

  async deletePartner(id: string, deletedBy?: string) {
    const partner = await this.getPartner(id);

    // 변경 전 값 저장 (감사 로그용)
    const oldValues = {
      name: partner.name,
      is_active: partner.is_active,
      deleted_at: partner.deleted_at,
    };

    // Soft delete
    partner.deleted_at = new Date();
    partner.is_active = false;

    await this.partnerRepository.save(partner);

    // 감사 로그 생성
    await this.createAuditLog(
      id,
      'deleted',
      deletedBy,
      oldValues,
      {
        name: partner.name,
        is_active: false,
        deleted_at: partner.deleted_at,
      },
    );

    return {
      id,
      deleted: true,
      deletedAt: partner.deleted_at,
    };
  }

  async getPartnerStats() {
    const total = await this.partnerRepository.count({ where: { deleted_at: null } });
    const active = await this.partnerRepository.count({ 
      where: { is_active: true, deleted_at: null } 
    });
    const inactive = await this.partnerRepository.count({ 
      where: { is_active: false, deleted_at: null } 
    });

    return {
      total,
      active,
      inactive,
    };
  }

  async findByStatus(status: string) {
    return await this.partnerRepository.find({
      where: { is_active: status === 'active', deleted_at: null },
      order: { created_at: 'DESC' },
    });
  }

  async searchPartners(searchTerm: string) {
    return await this.partnerRepository.find({
      where: [
        { name: Like(`%${searchTerm}%`), deleted_at: null },
      ],
      order: { created_at: 'DESC' },
    });
  }

  // =====================================================================
  // SQL 함수들을 NestJS 메서드로 구현
  // =====================================================================

  /**
   * 파트너 API Key 검증 함수 (SQL의 validate_partner_api_key 함수 대체)
   * @param apiKey - 검증할 API Key
   * @returns 파트너 정보 또는 null
   */
  async validatePartnerApiKey(apiKey: string): Promise<{
    partner_id: string;
    partner_name: string;
    is_active: boolean;
    api_key_expires_at: Date | null;
  } | null> {
    const partner = await this.partnerRepository.findOne({
      where: {
        api_key: apiKey,
        deleted_at: null,
        is_active: true,
      },
    });

    if (!partner) {
      return null;
    }

    // API Key 만료일 확인
    if (partner.api_key_expires_at && new Date() >= partner.api_key_expires_at) {
      return null;
    }

    return {
      partner_id: partner.id,
      partner_name: partner.name,
      is_active: partner.is_active,
      api_key_expires_at: partner.api_key_expires_at,
    };
  }

  /**
   * 파트너 사용량 증가 함수 (SQL의 increment_partner_usage 함수 대체)
   * @param partnerId - 파트너 ID
   * @param videoCountInc - 증가할 비디오 수
   * @param storageGbInc - 증가할 스토리지 용량 (GB)
   * @param apiCallsInc - 증가할 API 호출 수
   */
  async incrementPartnerUsage(
    partnerId: string,
    videoCountInc: number = 0,
    storageGbInc: number = 0,
    apiCallsInc: number = 0,
  ): Promise<void> {
    const currentMonth = new Date();
    currentMonth.setDate(1); // 월의 첫째 날로 설정

    // 기존 사용량 조회 또는 새로 생성
    let usage = await this.partnerUsageRepository.findOne({
      where: {
        partner_id: partnerId,
        month: currentMonth,
      },
    });

    if (!usage) {
      usage = this.partnerUsageRepository.create({
        partner_id: partnerId,
        month: currentMonth,
        video_count: videoCountInc,
        storage_gb: storageGbInc,
        api_calls_count: apiCallsInc,
      });
    } else {
      usage.video_count += videoCountInc;
      usage.storage_gb += storageGbInc;
      usage.api_calls_count += apiCallsInc;
    }

    await this.partnerUsageRepository.save(usage);
  }

  /**
   * 파트너 설정 조회
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키 (선택사항)
   * @returns 설정 목록 또는 특정 설정
   */
  async getPartnerSettings(partnerId: string, settingKey?: string) {
    const where: any = { partner_id: partnerId, deleted_at: null };
    
    if (settingKey) {
      where.setting_key = settingKey;
    }

    return await this.partnerSettingRepository.find({
      where,
      order: { setting_key: 'ASC' },
    });
  }

  /**
   * 파트너 설정 업데이트
   * @param partnerId - 파트너 ID
   * @param settingKey - 설정 키
   * @param settingValue - 설정 값
   */
  async updatePartnerSetting(
    partnerId: string,
    settingKey: string,
    settingValue: any,
  ): Promise<PartnerSetting> {
    let setting = await this.partnerSettingRepository.findOne({
      where: {
        partner_id: partnerId,
        setting_key: settingKey,
        deleted_at: null,
      },
    });

    if (!setting) {
      setting = this.partnerSettingRepository.create({
        partner_id: partnerId,
        setting_key: settingKey,
        setting_value: settingValue,
      });
    } else {
      setting.setting_value = settingValue;
    }

    return await this.partnerSettingRepository.save(setting);
  }

  /**
   * 파트너 권한 조회
   * @param partnerId - 파트너 ID
   * @param permissionKey - 권한 키 (선택사항)
   * @returns 권한 목록 또는 특정 권한
   */
  async getPartnerPermissions(partnerId: string, permissionKey?: string) {
    const where: any = { partner_id: partnerId, deleted_at: null };
    
    if (permissionKey) {
      where.permission_key = permissionKey;
    }

    return await this.partnerPermissionRepository.find({
      where,
      order: { permission_key: 'ASC' },
    });
  }

  /**
   * 파트너 권한 업데이트
   * @param partnerId - 파트너 ID
   * @param permissionKey - 권한 키
   * @param isGranted - 권한 부여 여부
   */
  async updatePartnerPermission(
    partnerId: string,
    permissionKey: string,
    isGranted: boolean,
  ): Promise<PartnerPermission> {
    let permission = await this.partnerPermissionRepository.findOne({
      where: {
        partner_id: partnerId,
        permission_key: permissionKey,
        deleted_at: null,
      },
    });

    if (!permission) {
      permission = this.partnerPermissionRepository.create({
        partner_id: partnerId,
        permission_key: permissionKey,
        is_granted: isGranted,
      });
    } else {
      permission.is_granted = isGranted;
    }

    return await this.partnerPermissionRepository.save(permission);
  }

  /**
   * 파트너 사용량 조회
   * @param partnerId - 파트너 ID
   * @param month - 조회할 월 (선택사항)
   * @returns 사용량 목록 또는 특정 월 사용량
   */
  async getPartnerUsage(partnerId: string, month?: Date) {
    const where: any = { partner_id: partnerId };
    
    if (month) {
      where.month = month;
    }

    return await this.partnerUsageRepository.find({
      where,
      order: { month: 'DESC' },
    });
  }

  /**
   * 파트너 감사 로그 조회
   * @param partnerId - 파트너 ID
   * @param action - 작업 유형 (선택사항)
   * @param limit - 조회 제한 수
   * @returns 감사 로그 목록
   */
  async getPartnerAuditLogs(
    partnerId: string,
    action?: string,
    limit: number = 100,
  ) {
    const where: any = { partner_id: partnerId };
    
    if (action) {
      where.action = action;
    }

    return await this.partnerAuditLogRepository.find({
      where,
      order: { created_at: 'DESC' },
      take: limit,
    });
  }

  /**
   * 감사 로그 생성
   * @param partnerId - 파트너 ID
   * @param action - 작업 유형
   * @param actorId - 수행자 ID
   * @param oldValues - 변경 전 값들
   * @param newValues - 변경 후 값들
   * @param ipAddress - IP 주소
   * @param userAgent - 사용자 에이전트
   */
  async createAuditLog(
    partnerId: string,
    action: string,
    actorId?: string,
    oldValues?: any,
    newValues?: any,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<PartnerAuditLog> {
    const auditLog = this.partnerAuditLogRepository.create({
      partner_id: partnerId,
      action,
      actor_id: actorId,
      old_values: oldValues,
      new_values: newValues,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    return await this.partnerAuditLogRepository.save(auditLog);
  }

  /**
   * API Key 생성 (64자 고정 길이)
   * @returns 생성된 API Key
   */
  generateApiKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 64; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * 파트너 생성 시 기본 설정 및 권한 초기화
   * @param partnerId - 파트너 ID
   */
  async initializePartnerDefaults(partnerId: string): Promise<void> {
    // 기본 권한 설정
    const defaultPermissions = [
      { key: 'video.upload', granted: true },
      { key: 'video.download', granted: true },
      { key: 'clip.create', granted: true },
      { key: 'thumbnail.generate', granted: true },
      { key: 'api.unlimited', granted: true },
    ];

    for (const perm of defaultPermissions) {
      await this.updatePartnerPermission(partnerId, perm.key, perm.granted);
    }

    // 기본 설정값 설정
    const defaultSettings = [
      { key: 'max_video_duration_minutes', value: 120 },
      { key: 'allowed_formats', value: ['mp4', 'webm', 'avi', 'mov'] },
      { key: 'auto_thumbnail_generation', value: true },
      { key: 'max_file_size_gb', value: 10 },
      { key: 'webhook_enabled', value: false },
    ];

    for (const setting of defaultSettings) {
      await this.updatePartnerSetting(partnerId, setting.key, setting.value);
    }
  }
}
