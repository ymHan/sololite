import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Partner, PartnerStatus } from './partner.entity';
import { ApiKey, ApiKeyStatus } from './api-key.entity';
import { ApiKeyHistory } from './api-key-history.entity';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { UpdateHistoryEntity } from './dto/update-partner.dto';

@Injectable()
export class PartnerService {
  constructor(
    @InjectRepository(Partner) private partnerRepo: Repository<Partner>,
    @InjectRepository(ApiKey) private apiKeyRepo: Repository<ApiKey>,
    @InjectRepository(ApiKeyHistory) private apiKeyHistoryRepo: Repository<ApiKeyHistory>,
    @InjectRepository(UpdateHistoryEntity)
    private updateHistoryRepo: Repository<UpdateHistoryEntity>,
  ) {}

  private async recordHistory(
    partnerId: string,
    changes: Record<string, { old: any; new: any }>,
    updatedBy?: string,
  ) {
    const hsitory = this.updateHistoryRepo.create({
      partner_id: partnerId,
      changes,
      updated_by: updatedBy,
    });
    await this.updateHistoryRepo.save(hsitory);
  }

  async createPartner(data: Partial<Partner>) {
    const partner = this.partnerRepo.create(data);
    return await this.partnerRepo.save(partner);
  }

  async listPartners() {
    return await this.partnerRepo.find();
  }

  async getPartner(id: string) {
    return await this.partnerRepo.findOne({ where: { id } });
  }

  async updatePartner(id: string, data: Partial<Partner>) {
    const oldPartner = await this.partnerRepo.findOne({ where: { id } });
    if (!oldPartner) {
      return null;
    }

    const changes: Record<string, { old: any; new: any }> = {};
    Object.keys(data).forEach((key) => {
      if (data[key] !== (oldPartner as any)[key]) {
        changes[key] = {
          old: (oldPartner as any)[key],
          new: (data as any)[key],
        };
      }
    });

    await this.partnerRepo.update(id, data);

    if (Object.keys(changes).length > 0) {
      await this.recordHistory(id, changes, (data as any).updated_by);
    }

    return this.getPartner(id);
  }

  async deletePartner(id: string) {
    const oldPartner = await this.partnerRepo.findOne({ where: { id } });

    await this.partnerRepo.update(id, { status: PartnerStatus.DELETED });

    await this.recordHistory(id, {
      status: { old: oldPartner.status, new: PartnerStatus.DELETED },
    });

    return { success: true };
  }

  async issueApiKey(
    partnerId: string,
    payload: {
      allowed_ips?: string[];
      allowed_domains?: string[];
      description?: string;
      issued_from?: string;
      created_by?: string;
      expired_at?: Date;
    },
  ) {
    const apiKeyPlain = randomBytes(32).toString('hex');
    const apiSecretHash = await bcrypt.hashSync(apiKeyPlain, 10);

    const apiKey = this.apiKeyRepo.create({
      partner_id: partnerId,
      api_key: apiKeyPlain,
      api_secret_hash: apiSecretHash,
      allowed_ips: payload.allowed_ips,
      allowed_domains: payload.allowed_domains,
      description: payload.description,
      issued_from: payload.issued_from,
      created_by: payload.created_by,
      expired_at: payload.expired_at,
    });

    const savedKey = await this.apiKeyRepo.save(apiKey);

    await this.apiKeyHistoryRepo.save({
      api_key_id: savedKey.id,
      action: 'issued',
      acted_by: payload.created_by,
    });

    return savedKey;
  }

  async revokedApiKey(apiKeyId: string, actedBy?: string) {
    await this.apiKeyRepo.update(apiKeyId, { status: ApiKeyStatus.REVOKED });
    await this.apiKeyHistoryRepo.save({
      api_key_id: apiKeyId,
      action: 'revoked',
      acted_by: actedBy,
    });
    return this.apiKeyRepo.findOne({ where: { id: apiKeyId } });
  }

  async listApiKeys(partnerId: string) {
    return this.apiKeyRepo.find({ where: { partner_id: partnerId } });
  }
}
