import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { IpAccessControl, AccessType } from '@libs/entities/admin-service';
import {
  CreateIpAccessControlDto,
  UpdateIpAccessControlDto,
  ListIpAccessControlDto,
  CheckIpAccessDto,
} from '../dto/ip-access-control.dto';

@Injectable()
export class IpAccessControlService {
  private readonly logger = new Logger(IpAccessControlService.name);

  constructor(
    @InjectRepository(IpAccessControl)
    private readonly ipAccessControlRepository: Repository<IpAccessControl>,
  ) {}

  async create(createIpAccessControlDto: CreateIpAccessControlDto): Promise<IpAccessControl> {
    this.logger.debug(`Creating IP access control: ${createIpAccessControlDto.ipAddress}`);

    // IP 주소 유효성 검사
    if (!this.isValidIpAddress(createIpAccessControlDto.ipAddress)) {
      throw new ConflictException(`Invalid IP address: ${createIpAccessControlDto.ipAddress}`);
    }

    const ipAccessControl = this.ipAccessControlRepository.create(createIpAccessControlDto);
    const savedIpAccessControl = await this.ipAccessControlRepository.save(ipAccessControl);

    this.logger.log(`Created IP access control: ${savedIpAccessControl.id}`);
    return savedIpAccessControl;
  }

  async findOne(id: string): Promise<IpAccessControl> {
    this.logger.debug(`Finding IP access control: ${id}`);

    const ipAccessControl = await this.ipAccessControlRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!ipAccessControl) {
      throw new NotFoundException(`IP access control with ID ${id} not found`);
    }

    return ipAccessControl;
  }

  async findAll(listIpAccessControlDto: ListIpAccessControlDto): Promise<IpAccessControl[]> {
    this.logger.debug(`Finding IP access controls with filters: ${JSON.stringify(listIpAccessControlDto)}`);

    const options: FindManyOptions<IpAccessControl> = {
      where: {
        deletedAt: null,
        ...(listIpAccessControlDto.accessType && { accessType: listIpAccessControlDto.accessType }),
        ...(listIpAccessControlDto.isActive !== undefined && { isActive: listIpAccessControlDto.isActive }),
        ...(listIpAccessControlDto.search && [
          { ipAddress: { $like: `%${listIpAccessControlDto.search}%` } as any },
          { reason: { $like: `%${listIpAccessControlDto.search}%` } as any },
        ]),
      },
      skip: (listIpAccessControlDto.page - 1) * listIpAccessControlDto.pageSize,
      take: listIpAccessControlDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    return this.ipAccessControlRepository.find(options);
  }

  async update(id: string, updateIpAccessControlDto: UpdateIpAccessControlDto): Promise<IpAccessControl> {
    this.logger.debug(`Updating IP access control: ${id}`);

    const ipAccessControl = await this.findOne(id);

    // IP 주소 유효성 검사
    if (updateIpAccessControlDto.ipAddress && !this.isValidIpAddress(updateIpAccessControlDto.ipAddress)) {
      throw new ConflictException(`Invalid IP address: ${updateIpAccessControlDto.ipAddress}`);
    }

    Object.assign(ipAccessControl, updateIpAccessControlDto);
    const updatedIpAccessControl = await this.ipAccessControlRepository.save(ipAccessControl);

    this.logger.log(`Updated IP access control: ${id}`);
    return updatedIpAccessControl;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting IP access control: ${id}`);

    const ipAccessControl = await this.findOne(id);
    ipAccessControl.deletedAt = new Date();
    await this.ipAccessControlRepository.save(ipAccessControl);

    this.logger.log(`Soft deleted IP access control: ${id}`);
  }

  async checkIpAccess(checkIpAccessDto: CheckIpAccessDto): Promise<{ allowed: boolean; reason?: string }> {
    this.logger.debug(`Checking IP access for: ${checkIpAccessDto.ipAddress}`);

    if (!this.isValidIpAddress(checkIpAccessDto.ipAddress)) {
      return { allowed: false, reason: 'Invalid IP address format' };
    }

    // 현재 시간 기준으로 만료되지 않은 활성 규칙들 조회
    const activeRules = await this.ipAccessControlRepository.find({
      where: {
        isActive: true,
        deletedAt: null,
        ...(this.buildIpWhereCondition(checkIpAccessDto.ipAddress)),
      },
      order: { createdAt: 'DESC' },
    });

    // 만료된 규칙 제외
    const validRules = activeRules.filter(rule => 
      !rule.expiresAt || rule.expiresAt > new Date()
    );

    // 블랙리스트 우선 확인
    const blacklistRule = validRules.find(rule => rule.accessType === AccessType.BLACKLIST);
    if (blacklistRule) {
      return { allowed: false, reason: blacklistRule.reason || 'IP address is blacklisted' };
    }

    // 화이트리스트 확인
    const whitelistRule = validRules.find(rule => rule.accessType === AccessType.WHITELIST);
    if (whitelistRule) {
      return { allowed: true, reason: whitelistRule.reason || 'IP address is whitelisted' };
    }

    // 기본적으로 허용 (규칙이 없는 경우)
    return { allowed: true };
  }

  async addToWhitelist(ipAddress: string, reason?: string, expiresAt?: Date): Promise<IpAccessControl> {
    this.logger.debug(`Adding IP to whitelist: ${ipAddress}`);

    const createDto: CreateIpAccessControlDto = {
      ipAddress,
      accessType: AccessType.WHITELIST,
      reason,
      expiresAt: expiresAt?.toISOString(),
    };

    return this.create(createDto);
  }

  async addToBlacklist(ipAddress: string, reason?: string, expiresAt?: Date): Promise<IpAccessControl> {
    this.logger.debug(`Adding IP to blacklist: ${ipAddress}`);

    const createDto: CreateIpAccessControlDto = {
      ipAddress,
      accessType: AccessType.BLACKLIST,
      reason,
      expiresAt: expiresAt?.toISOString(),
    };

    return this.create(createDto);
  }

  async removeFromWhitelist(ipAddress: string): Promise<void> {
    this.logger.debug(`Removing IP from whitelist: ${ipAddress}`);

    const rule = await this.ipAccessControlRepository.findOne({
      where: {
        ipAddress,
        accessType: AccessType.WHITELIST,
        isActive: true,
        deletedAt: null,
      },
    });

    if (rule) {
      rule.deletedAt = new Date();
      await this.ipAccessControlRepository.save(rule);
    }
  }

  async removeFromBlacklist(ipAddress: string): Promise<void> {
    this.logger.debug(`Removing IP from blacklist: ${ipAddress}`);

    const rule = await this.ipAccessControlRepository.findOne({
      where: {
        ipAddress,
        accessType: AccessType.BLACKLIST,
        isActive: true,
        deletedAt: null,
      },
    });

    if (rule) {
      rule.deletedAt = new Date();
      await this.ipAccessControlRepository.save(rule);
    }
  }

  async cleanupExpiredRules(): Promise<number> {
    this.logger.debug(`Cleaning up expired IP access control rules`);

    const expiredRules = await this.ipAccessControlRepository.find({
      where: {
        isActive: true,
        deletedAt: null,
        expiresAt: { $lt: new Date() } as any,
      },
    });

    let cleanedCount = 0;
    for (const rule of expiredRules) {
      rule.deletedAt = new Date();
      await this.ipAccessControlRepository.save(rule);
      cleanedCount++;
    }

    this.logger.log(`Cleaned up ${cleanedCount} expired IP access control rules`);
    return cleanedCount;
  }

  private isValidIpAddress(ip: string): boolean {
    try {
      // IPv4 또는 IPv6 주소 유효성 검사
      const parts = ip.split('.');
      if (parts.length === 4) {
        // IPv4
        return parts.every(part => {
          const num = parseInt(part, 10);
          return num >= 0 && num <= 255;
        });
      } else if (ip.includes(':')) {
        // IPv6 (간단한 검사)
        return /^[0-9a-fA-F:]+$/.test(ip);
      }
      return false;
    } catch {
      return false;
    }
  }

  private buildIpWhereCondition(ipAddress: string): any {
    return {
      $or: [
        { ipAddress },
        // CIDR 범위 검사는 실제 구현에서는 더 복잡한 로직이 필요
        { ipRange: { $like: `%${ipAddress}%` } as any },
      ],
    };
  }
}
