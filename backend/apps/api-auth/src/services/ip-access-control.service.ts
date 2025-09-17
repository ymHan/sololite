import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IpAccessControl } from '../entities/mock-entities';
import { CreateIpAccessControlDto, UpdateIpAccessControlDto } from '../dto/security.dto';
import * as net from 'net';

@Injectable()
export class IpAccessControlService {
  constructor(
    @InjectRepository(IpAccessControl)
    private readonly ipAccessControlRepository: Repository<IpAccessControl>,
  ) {}

  async create(createDto: CreateIpAccessControlDto): Promise<IpAccessControl> {
    const rule = this.ipAccessControlRepository.create(createDto);
    return this.ipAccessControlRepository.save(rule);
  }

  async findOne(id: string): Promise<IpAccessControl> {
    const rule = await this.ipAccessControlRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!rule) {
      throw new NotFoundException('IP access control rule not found');
    }

    return rule;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    type?: string,
    isActive?: boolean,
  ): Promise<{ rules: IpAccessControl[]; total: number }> {
    const skip = (page - 1) * limit;

    const queryBuilder = this.ipAccessControlRepository
      .createQueryBuilder('rule')
      .where('rule.deletedAt IS NULL');

    if (type) {
      queryBuilder.andWhere('rule.type = :type', { type });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('rule.isActive = :isActive', { isActive });
    }

    const total = await queryBuilder.getCount();
    const rules = await queryBuilder
      .orderBy('rule.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getMany();

    return { rules, total };
  }

  async update(id: string, updateDto: UpdateIpAccessControlDto): Promise<IpAccessControl> {
    await this.ipAccessControlRepository.update(id, updateDto);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.ipAccessControlRepository.update(id, {
      deletedAt: new Date(),
    });
  }

  async checkIpAccess(
    ipAddress: string,
  ): Promise<{ allowed: boolean; reason?: string; ruleName?: string }> {
    const activeRules = await this.ipAccessControlRepository.find({
      where: { isActive: true, deletedAt: null },
    });

    for (const rule of activeRules) {
      let matches = false;

      // Check specific IP address
      if (rule.ipAddress && rule.ipAddress === ipAddress) {
        matches = true;
      }

      // Check IP range (CIDR)
      if (rule.ipRange && this.isIpInRange(ipAddress, rule.ipRange)) {
        matches = true;
      }

      if (matches) {
        if (rule.type === 'whitelist') {
          return { allowed: true, ruleName: rule.name };
        } else if (rule.type === 'blacklist') {
          return {
            allowed: false,
            reason: `IP blocked by rule: ${rule.name}`,
            ruleName: rule.name,
          };
        }
      }
    }

    // Default: allow if no rules match
    return { allowed: true };
  }

  private isIpInRange(ip: string, cidr: string): boolean {
    try {
      const [rangeIp, prefixLength] = cidr.split('/');
      const ipNum = this.ipToNumber(ip);
      const rangeNum = this.ipToNumber(rangeIp);
      const mask = (0xffffffff << (32 - parseInt(prefixLength))) >>> 0;

      return (ipNum & mask) === (rangeNum & mask);
    } catch {
      return false;
    }
  }

  private ipToNumber(ip: string): number {
    return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0) >>> 0;
  }
}
