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
      partnerId: partnerId, // 컬럼명 수정
      apiKey: apiKeyPlain, // 컬럼명 수정
      apiSecretHash: apiSecretHash, // 컬럼명 수정
      allowedIps: payload.allowed_ips, // 컬럼명 수정
      allowedDomains: payload.allowed_domains, // 컬럼명 수정
      description: payload.description,
      issuedFrom: payload.issued_from, // 컬럼명 수정
      createdBy: payload.created_by, // 컬럼명 수정
      expiredAt: payload.expired_at, // 컬럼명 수정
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
    return this.apiKeyRepo.find({ where: { partnerId: partnerId } }); // 컬럼명 수정
  }

  /**
   * 파트너 인증코드 검증
   */
  async validateAuthCode(authCode: string): Promise<Partner | null> {
    try {
      // API 키로 파트너 검색
      const apiKey = await this.apiKeyRepo.findOne({
        where: {
          apiKey: authCode, // 컬럼명 수정
          status: ApiKeyStatus.ACTIVE,
        },
        relations: ['partner'],
      });

      if (!apiKey || !apiKey.partner) {
        return null;
      }

      // 파트너 상태 확인
      if (apiKey.partner.status !== PartnerStatus.ACTIVE) {
        return null;
      }

      // 만료일 확인
      if (apiKey.expiredAt && new Date() > apiKey.expiredAt) { // 컬럼명 수정
        return null;
      }

      // IP 제한 확인 (헤더에서 IP 추출이 필요한 경우)
      // if (apiKey.allowedIps && apiKey.allowedIps.length > 0) { // 컬럼명 수정
      //   // IP 검증 로직 추가
      // }

      // 도메인 제한 확인
      // if (apiKey.allowedDomains && apiKey.allowedDomains.length > 0) { // 컬럼명 수정
      //   // 도메인 검증 로직 추가
      // }

      return apiKey.partner;
    } catch (error) {
      console.error('Error validating auth code:', error);
      return null;
    }
  }

  /**
   * 파트너 인증코드로 API 키 정보 조회
   */
  async getApiKeyByAuthCode(authCode: string): Promise<ApiKey | null> {
    return await this.apiKeyRepo.findOne({
      where: {
        apiKey: authCode, // 컬럼명 수정
        status: ApiKeyStatus.ACTIVE,
      },
    });
  }

  /**
   * 파트너 인증코드 사용 기록
   */
  async recordAuthCodeUsage(authCode: string, requestInfo: {
    ip?: string;
    userAgent?: string;
    endpoint?: string;
    method?: string;
  }) {
    try {
      const apiKey = await this.getApiKeyByAuthCode(authCode);
      if (!apiKey) return;

      await this.apiKeyHistoryRepo.save({
        api_key_id: apiKey.id,
        action: 'api_usage',
        acted_by: 'system',
        metadata: {
          ip: requestInfo.ip,
          userAgent: requestInfo.userAgent,
          endpoint: requestInfo.endpoint,
          method: requestInfo.method,
          timestamp: new Date(),
        },
      });
    } catch (error) {
      console.error('Error recording auth code usage:', error);
    }
  }
}
