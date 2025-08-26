import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Partner } from '../entities';
import { CreatePartnerDto, UpdatePartnerDto } from '../dto';
import { randomBytes } from 'crypto';

@Injectable()
export class PartnerService {
  constructor(
    @InjectRepository(Partner)
    private readonly partnerRepository: Repository<Partner>,
  ) {}

  async create(createPartnerDto: CreatePartnerDto): Promise<Partner> {
    // API Key 중복 확인
    if (createPartnerDto.apiKey) {
      const existingPartner = await this.partnerRepository.findOne({
        where: { apiKey: createPartnerDto.apiKey },
        withDeleted: true,
      });

      if (existingPartner) {
        throw new ConflictException('이미 존재하는 API Key입니다.');
      }
    } else {
      // API Key가 제공되지 않은 경우 자동 생성
      createPartnerDto.apiKey = this.generateApiKey();
    }

    // 이름 중복 확인
    const existingPartnerByName = await this.partnerRepository.findOne({
      where: { name: createPartnerDto.name },
      withDeleted: true,
    });

    if (existingPartnerByName) {
      throw new ConflictException('이미 존재하는 파트너명입니다.');
    }

    const partner = this.partnerRepository.create(createPartnerDto);
    return this.partnerRepository.save(partner);
  }

  async findAll(): Promise<Partner[]> {
    return this.partnerRepository.find({
      where: { deletedAt: null },
    });
  }

  async findOne(id: string): Promise<Partner> {
    const partner = await this.partnerRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!partner) {
      throw new NotFoundException('파트너를 찾을 수 없습니다.');
    }

    return partner;
  }

  async findByApiKey(apiKey: string): Promise<Partner | null> {
    return this.partnerRepository.findOne({
      where: { apiKey, deletedAt: null },
    });
  }

  async update(id: string, updatePartnerDto: UpdatePartnerDto): Promise<Partner> {
    const partner = await this.findOne(id);

    // 이름 변경 시 중복 확인
    if (updatePartnerDto.name && updatePartnerDto.name !== partner.name) {
      const existingPartner = await this.partnerRepository.findOne({
        where: { name: updatePartnerDto.name, deletedAt: null },
      });

      if (existingPartner) {
        throw new ConflictException('이미 존재하는 파트너명입니다.');
      }
    }

    Object.assign(partner, updatePartnerDto);
    return this.partnerRepository.save(partner);
  }

  async remove(id: string): Promise<void> {
    const partner = await this.findOne(id);
    await this.partnerRepository.softDelete(id);
  }

  async updateStatus(id: string, isActive: boolean): Promise<Partner> {
    const partner = await this.findOne(id);
    partner.isActive = isActive;
    return this.partnerRepository.save(partner);
  }

  async regenerateApiKey(id: string): Promise<Partner> {
    const partner = await this.findOne(id);
    partner.apiKey = this.generateApiKey();
    return this.partnerRepository.save(partner);
  }

  async updateApiKeyExpiry(id: string, expiresAt: Date): Promise<Partner> {
    const partner = await this.findOne(id);
    partner.apiKeyExpiresAt = expiresAt;
    return this.partnerRepository.save(partner);
  }

  private generateApiKey(): string {
    return randomBytes(32).toString('hex');
  }
}

