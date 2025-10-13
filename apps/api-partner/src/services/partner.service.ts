import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import {
  PartnerEntity,
  PartnerSettingEntity,
  PartnerPermissionEntity,
  PartnerUsageEntity,
  PartnerAuditLogEntity,
} from '@libs/entities/partner-service';
// Mock uuid for testing
const uuidv4 = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
import {
  CreatePartnerDto,
  UpdatePartnerDto,
  ListPartnersDto,
  CreatePartnerSettingDto,
  CreatePartnerPermissionDto,
  ListPartnerSettingsDto,
  ListPartnerPermissionsDto,
  ListAuditLogsDto,
} from '../types/partner.types';

@Injectable()
export class PartnerService {
  private readonly logger = new Logger(PartnerService.name);

  constructor(
    @InjectRepository(PartnerEntity, 'write')
    private writeRepository: Repository<PartnerEntity>,
    @InjectRepository(PartnerEntity, 'read')
    private readRepository: Repository<PartnerEntity>,
    @InjectRepository(PartnerSettingEntity, 'write')
    private settingWriteRepository: Repository<PartnerSettingEntity>,
    @InjectRepository(PartnerSettingEntity, 'read')
    private settingReadRepository: Repository<PartnerSettingEntity>,
    @InjectRepository(PartnerPermissionEntity, 'write')
    private permissionWriteRepository: Repository<PartnerPermissionEntity>,
    @InjectRepository(PartnerPermissionEntity, 'read')
    private permissionReadRepository: Repository<PartnerPermissionEntity>,
    @InjectRepository(PartnerUsageEntity, 'write')
    private usageWriteRepository: Repository<PartnerUsageEntity>,
    @InjectRepository(PartnerUsageEntity, 'read')
    private usageReadRepository: Repository<PartnerUsageEntity>,
    @InjectRepository(PartnerAuditLogEntity, 'write')
    private auditWriteRepository: Repository<PartnerAuditLogEntity>,
    @InjectRepository(PartnerAuditLogEntity, 'read')
    private auditReadRepository: Repository<PartnerAuditLogEntity>,
  ) {}

  async createPartner(dto: CreatePartnerDto): Promise<PartnerEntity> {
    this.logger.log(`Creating partner: ${dto.name}`);

    const partner = this.writeRepository.create({
      name: dto.name,
      description: dto.description,
      type: dto.type,
      contactEmail: dto.contactEmail,
      contactPhone: dto.contactPhone,
      address: dto.address,
      website: dto.website,
      city: dto.city,
      country: dto.country,
      status: dto.status,
      apiKey: this.generateApiKey(),
      isActive: false, // PENDING 상태
      createdBy: dto.createdBy,
    });

    const savedPartner = await this.writeRepository.save(partner);

    // Create audit log
    await this.createAuditLog({
      partnerId: savedPartner.id,
      action: 'CREATE',
      resourceType: 'PARTNER',
      resourceId: savedPartner.id,
      details: JSON.stringify({ name: dto.name, type: dto.type }),
      ipAddress: '127.0.0.1', // Internal system IP
      userAgent: 'partner-service',
    });

    return savedPartner;
  }

  async getPartner(id: string): Promise<PartnerEntity> {
    const partner = await this.readRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!partner) {
      throw new NotFoundException(`Partner with ID ${id} not found`);
    }

    return partner;
  }

  async listPartners(dto: ListPartnersDto): Promise<{ partners: PartnerEntity[]; total: number }> {
    const { page = 1, limit = 10, search, status, type } = dto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.readRepository
      .createQueryBuilder('partner')
      .where('partner.deletedAt IS NULL');

    if (search) {
      queryBuilder.andWhere(
        '(partner.name ILIKE :search OR partner.description ILIKE :search OR partner.contactEmail ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) {
      queryBuilder.andWhere('partner.status = :status', { status });
    }

    if (type) {
      queryBuilder.andWhere('partner.type = :type', { type });
    }

    const [partners, total] = await queryBuilder
      .orderBy('partner.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { partners, total };
  }

  async updatePartner(id: string, dto: UpdatePartnerDto): Promise<PartnerEntity> {
    const partner = await this.getPartner(id);

    Object.assign(partner, {
      ...dto,
      updatedAt: new Date(),
    });

    const updatedPartner = await this.writeRepository.save(partner);

    // Create audit log
    await this.createAuditLog({
      partnerId: updatedPartner.id,
      action: 'UPDATE',
      resourceType: 'PARTNER',
      resourceId: updatedPartner.id,
      details: JSON.stringify(dto),
      ipAddress: '127.0.0.1', // Internal system IP
      userAgent: 'partner-service',
    });

    return updatedPartner;
  }

  async deletePartner(id: string): Promise<void> {
    const partner = await this.getPartner(id);

    partner.deletedAt = new Date();
    await this.writeRepository.save(partner);

    // Create audit log
    await this.createAuditLog({
      partnerId: partner.id,
      action: 'DELETE',
      resourceType: 'PARTNER',
      resourceId: partner.id,
      details: JSON.stringify({ name: partner.name }),
      ipAddress: '127.0.0.1', // Internal system IP
      userAgent: 'partner-service',
    });
  }

  async validateApiKey(
    apiKey: string,
  ): Promise<{ partner: PartnerEntity; permissions: PartnerPermissionEntity[] }> {
    const partner = await this.readRepository.findOne({
      where: { apiKey, isActive: true, deletedAt: IsNull() },
    });

    if (!partner) {
      throw new NotFoundException('Invalid or inactive API key');
    }

    const permissions = await this.permissionReadRepository.find({
      where: { partner_id: partner.id },
    });

    return { partner, permissions };
  }

  async createPartnerSetting(
    partnerId: string,
    key: string,
    value: string,
    description?: string,
  ): Promise<PartnerSettingEntity> {
    await this.getPartner(partnerId); // Validate partner exists

    const setting = this.settingWriteRepository.create({
      partner_id: partnerId,
      setting_key: key,
      setting_value: value,
    });

    return (await this.settingWriteRepository.save(setting)) as PartnerSettingEntity;
  }

  async listPartnerSettings(
    partnerId: string,
    page = 1,
    limit = 10,
  ): Promise<{ settings: PartnerSettingEntity[]; total: number }> {
    await this.getPartner(partnerId); // Validate partner exists

    const [settings, total] = await this.settingReadRepository.findAndCount({
      where: { partner_id: partnerId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { settings, total };
  }

  async createPartnerPermission(
    partnerId: string,
    resource: string,
    action: string,
    conditions?: string,
  ): Promise<PartnerPermissionEntity> {
    await this.getPartner(partnerId); // Validate partner exists

    const permission = this.permissionWriteRepository.create({
      partner_id: partnerId,
      permission_key: `${resource}.${action}`,
      is_granted: true,
    });

    return (await this.permissionWriteRepository.save(permission)) as PartnerPermissionEntity;
  }

  async listPartnerPermissions(
    partnerId: string,
    page = 1,
    limit = 10,
  ): Promise<{ permissions: PartnerPermissionEntity[]; total: number }> {
    await this.getPartner(partnerId); // Validate partner exists

    const [permissions, total] = await this.permissionReadRepository.findAndCount({
      where: { partner_id: partnerId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { permissions, total };
  }

  async getPartnerUsage(
    partnerId: string,
    resource?: string,
    period = 'daily',
  ): Promise<PartnerUsageEntity | null> {
    await this.getPartner(partnerId); // Validate partner exists

    const queryBuilder = this.usageReadRepository
      .createQueryBuilder('usage')
      .where('usage.partner_id = :partnerId', { partnerId })
      .andWhere('usage.period = :period', { period });

    if (resource) {
      queryBuilder.andWhere('usage.resource = :resource', { resource });
    }

    return await queryBuilder.getOne();
  }

  async listAuditLogs(
    partnerId: string,
    page = 1,
    limit = 10,
    action?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<{ logs: PartnerAuditLogEntity[]; total: number }> {
    await this.getPartner(partnerId); // Validate partner exists

    const queryBuilder = this.auditReadRepository
      .createQueryBuilder('log')
      .where('log.partner_id = :partnerId', { partnerId });

    if (action) {
      queryBuilder.andWhere('log.action = :action', { action });
    }

    if (startDate) {
      queryBuilder.andWhere('log.createdAt >= :startDate', { startDate });
    }

    if (endDate) {
      queryBuilder.andWhere('log.createdAt <= :endDate', { endDate });
    }

    const [logs, total] = await queryBuilder
      .orderBy('log.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { logs, total };
  }

  private generateApiKey(): string {
    return `sk_${uuidv4().replace(/-/g, '')}`;
  }

  private async createAuditLog(data: {
    partnerId: string;
    action: string;
    resourceType: string;
    resourceId: string;
    details: string;
    ipAddress: string;
    userAgent: string;
  }): Promise<PartnerAuditLogEntity> {
    const auditLog = this.auditWriteRepository.create({
      partner_id: data.partnerId,
      action: data.action,
      // resourceType과 resourceId는 entity에 없으므로 제거
      // old_values와 new_values에 저장
      new_values: {
        resourceType: data.resourceType,
        resourceId: data.resourceId,
        details: data.details,
      },
      ip_address: data.ipAddress,
      user_agent: data.userAgent,
    });

    return await this.auditWriteRepository.save(auditLog);
  }
}
