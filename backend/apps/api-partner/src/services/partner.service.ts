import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, IsNull } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';
import { Partner } from '@libs/entities/partner-service';
import { normOffset } from '@libs/common/utils/pagination';
import { 
  CreatePartnerDto, 
  UpdatePartnerDto, 
  DeletePartnerDto, 
  ListPartnersDto 
} from '../dto/create-partner.dto';
import { PartnerAuditLogService } from './partner-audit-log.service';
import { isNull } from 'util';

/**
 * Partner Service
 * 
 * @description
 * - 파트너 기본 관리 서비스
 * - 파트너 CRUD 작업 및 API Key 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 서비스 구조
 */
@Injectable()
export class PartnerService {
  constructor(
    @InjectRepository(Partner)
    private readonly partnerRepository: Repository<Partner>,
    private readonly configService: ConfigService,
    private readonly auditLogService: PartnerAuditLogService,
  ) {}

  /**
   * 파트너 생성
   * @param createPartnerDto - 파트너 생성 DTO
   * @returns 생성된 파트너 정보
   */
  async create(createPartnerDto: CreatePartnerDto): Promise<Partner> {
    const { name, api_key_expires_at, is_active, created_by } = createPartnerDto;

    // 중복 이름 확인
    const existingPartner = await this.partnerRepository.findOne({
      where: { name, deleted_at: IsNull() },
    });

    if (existingPartner) {
      throw new ConflictException(`파트너명 '${name}'이 이미 존재합니다.`);
    }

    // API Key 생성
    const apiKey = this.generateApiKey();

    // 파트너 생성
    const partner = this.partnerRepository.create({
      name,
      api_key: apiKey,
      api_key_expires_at: api_key_expires_at ? new Date(api_key_expires_at) : null,
      is_active: is_active ?? true,
      created_by,
      updated_by: created_by,
    });

    const savedPartner = await this.partnerRepository.save(partner);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id: savedPartner.id,
      action: 'created',
      actor_id: created_by,
      new_values: {
        name: savedPartner.name,
        api_key: savedPartner.api_key,
        is_active: savedPartner.is_active,
      },
    });

    return savedPartner;
  }

  /**
   * 파트너 조회 (ID로)
   * @param id - 파트너 ID
   * @returns 파트너 정보
   */
  async findById(id: string): Promise<Partner> {
    const partner = await this.partnerRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['settings', 'permissions', 'usage'],
    });

    if (!partner) {
      throw new NotFoundException(`ID '${id}'에 해당하는 파트너를 찾을 수 없습니다.`);
    }

    return partner;
  }

  /**
   * 파트너 목록 조회
   * @param listPartnersDto - 파트너 목록 조회 DTO
   * @returns 파트너 목록 및 페이지네이션 정보
   */
  async findAll(listPartnersDto: ListPartnersDto): Promise<{
    data: Partner[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { page, limit, search, is_active, sort_by, sort_order } = listPartnersDto;

    // 검색 조건 구성
    const where: FindOptionsWhere<Partner> = { deleted_at: undefined };

    if (search) {
      where.name = Like(`%${search}%`);
    }

    if (is_active !== undefined) {
      where.is_active = is_active;
    }

    // 정렬 조건 구성
    const order: any = {};
    if (sort_by && sort_order) {
      order[sort_by] = sort_order.toUpperCase();
    }

    // 페이지네이션 계산 (libs 공통 유틸 사용)
    const { page: normalizedPage, pageSize, skip, take } = normOffset({ 
      page, 
      pageSize: limit 
    });

    // 데이터 조회
    const [data, total] = await this.partnerRepository.findAndCount({
      where,
      order,
      skip,
      take,
      relations: ['settings', 'permissions'],
    });

    return {
      data,
      total,
      page: normalizedPage,
      limit: pageSize,
    };
  }

  /**
   * 파트너 수정
   * @param id - 파트너 ID
   * @param updatePartnerDto - 파트너 수정 DTO
   * @returns 수정된 파트너 정보
   */
  async update(id: string, updatePartnerDto: UpdatePartnerDto): Promise<Partner> {
    const partner = await this.findById(id);
    const { name, api_key_expires_at, is_active, updated_by } = updatePartnerDto;

    // 변경 전 값 저장
    const oldValues = {
      name: partner.name,
      api_key_expires_at: partner.api_key_expires_at,
      is_active: partner.is_active,
    };

    // 중복 이름 확인 (이름이 변경되는 경우)
    if (name && name !== partner.name) {
      const existingPartner = await this.partnerRepository.findOne({
        where: { name, deleted_at: IsNull() },
      });

      if (existingPartner) {
        throw new ConflictException(`파트너명 '${name}'이 이미 존재합니다.`);
      }
    }

    // 파트너 정보 업데이트
    if (name) partner.name = name;
    if (api_key_expires_at !== undefined) {
      partner.api_key_expires_at = api_key_expires_at ? new Date(api_key_expires_at) : null;
    }
    if (is_active !== undefined) partner.is_active = is_active;
    partner.updated_by = updated_by;

    const updatedPartner = await this.partnerRepository.save(partner);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id: id,
      action: 'updated',
      actor_id: updated_by,
      old_values: oldValues,
      new_values: {
        name: updatedPartner.name,
        api_key_expires_at: updatedPartner.api_key_expires_at,
        is_active: updatedPartner.is_active,
      },
    });

    return updatedPartner;
  }

  /**
   * 파트너 삭제 (Soft Delete)
   * @param id - 파트너 ID
   * @param deletePartnerDto - 파트너 삭제 DTO
   */
  async remove(id: string, deletePartnerDto: DeletePartnerDto): Promise<void> {
    const partner = await this.findById(id);
    const { deleted_by } = deletePartnerDto;

    // 변경 전 값 저장
    const oldValues = {
      name: partner.name,
      is_active: partner.is_active,
    };

    // Soft Delete 실행
    await this.partnerRepository.softDelete(id);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id: id,
      action: 'deleted',
      actor_id: deleted_by,
      old_values: oldValues,
      new_values: { deleted_at: new Date() },
    });
  }

  /**
   * API Key 검증
   * @param apiKey - 검증할 API Key
   * @returns 파트너 정보 (검증 성공 시)
   */
  async validateApiKey(apiKey: string): Promise<Partner> {
    const partner = await this.partnerRepository.findOne({
      where: { api_key: apiKey, deleted_at: IsNull() },
    });

    if (!partner) {
      throw new NotFoundException('유효하지 않은 API Key입니다.');
    }

    if (!partner.isApiKeyValid()) {
      throw new BadRequestException('API Key가 만료되었거나 비활성화되었습니다.');
    }

    return partner;
  }

  /**
   * API Key 재생성
   * @param id - 파트너 ID
   * @param expiresAt - 새로운 만료 시각 (선택사항)
   * @param updatedBy - 수정자 ID
   * @returns 새로운 API Key
   */
  async regenerateApiKey(
    id: string, 
    expiresAt?: Date, 
    updatedBy?: string
  ): Promise<string> {
    const partner = await this.findById(id);

    // 변경 전 값 저장
    const oldValues = {
      api_key: partner.api_key,
      api_key_expires_at: partner.api_key_expires_at,
    };

    // 새로운 API Key 생성
    const newApiKey = this.generateApiKey();

    // 파트너 정보 업데이트
    partner.api_key = newApiKey;
    if (expiresAt) {
      partner.api_key_expires_at = expiresAt;
    }
    if (updatedBy) {
      partner.updated_by = updatedBy;
    }

    await this.partnerRepository.save(partner);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id: id,
      action: 'api_key_rotated',
      actor_id: updatedBy,
      old_values: oldValues,
      new_values: {
        api_key: newApiKey,
        api_key_expires_at: partner.api_key_expires_at,
      },
    });

    return newApiKey;
  }

  /**
   * 파트너 활성화
   * @param id - 파트너 ID
   * @param updatedBy - 수정자 ID
   * @returns 수정된 파트너 정보
   */
  async activate(id: string, updatedBy: string): Promise<Partner> {
    const partner = await this.findById(id);

    if (partner.is_active) {
      throw new BadRequestException('파트너가 이미 활성화되어 있습니다.');
    }

    partner.activate(updatedBy);
    const updatedPartner = await this.partnerRepository.save(partner);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id: id,
      action: 'activated',
      actor_id: updatedBy,
      old_values: { is_active: false },
      new_values: { is_active: true },
    });

    return updatedPartner;
  }

  /**
   * 파트너 비활성화
   * @param id - 파트너 ID
   * @param updatedBy - 수정자 ID
   * @returns 수정된 파트너 정보
   */
  async deactivate(id: string, updatedBy: string): Promise<Partner> {
    const partner = await this.findById(id);

    if (!partner.is_active) {
      throw new BadRequestException('파트너가 이미 비활성화되어 있습니다.');
    }

    partner.deactivate(updatedBy);
    const updatedPartner = await this.partnerRepository.save(partner);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id: id,
      action: 'deactivated',
      actor_id: updatedBy,
      old_values: { is_active: true },
      new_values: { is_active: false },
    });

    return updatedPartner;
  }

  /**
   * API Key 생성
   * @returns 생성된 API Key
   */
  private generateApiKey(): string {
    const length = this.configService.get('partner.apiKey.length', 64);
    const algorithm = this.configService.get('partner.apiKey.algorithm', 'sha256');
    
    const randomData = randomBytes(length);
    const hash = createHash(algorithm);
    hash.update(randomData);
    
    return hash.digest('hex').substring(0, length);
  }

  /**
   * 파트너 통계 조회
   * @returns 파트너 통계 정보
   */
  async getStatistics(): Promise<{
    total: number;
    active: number;
    inactive: number;
    expired: number;
  }> {
    const [total, active, inactive, expired] = await Promise.all([
      this.partnerRepository.count({ where: { deleted_at: IsNull() } }),
      this.partnerRepository.count({ where: { deleted_at: IsNull(), is_active: true } }),
      this.partnerRepository.count({ where: { deleted_at: IsNull(), is_active: false } }),  
      this.partnerRepository
        .createQueryBuilder('partner')
        .where('partner.deleted_at IS NULL')
        .andWhere('partner.api_key_expires_at IS NOT NULL')
        .andWhere('partner.api_key_expires_at < :now', { now: new Date() })
        .getCount(),
    ]);

    return { total, active, inactive, expired };
  }
}
