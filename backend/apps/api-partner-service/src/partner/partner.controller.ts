import { Controller } from '@nestjs/common';
import {
  CreatePartnerRequest,
  PartnerResponse,
  ListPartnersRequest,
  ListPartnersResponse,
  GetPartnerRequest,
  UpdatePartnerRequest,
  DeletePartnerRequest,
  IssueApiKeyRequest,
  ApiKeyResponse,
  ListApiKeysRequest,
  ListApiKeysResponse,
  RevokeApiKeyRequest,
} from '@libs/generated/partner.pb';
import { PartnerService } from './partner.service';
import { PartnerStatus } from './partner.entity';

@Controller()
export class PartnerGrpcController {
  constructor(private readonly partnerService: PartnerService) {}

  /** 파트너 생성 */
  async createPartner(data: CreatePartnerRequest): Promise<PartnerResponse> {
    const partner = await this.partnerService.createPartner({
      name: data.name,
      contactEmail: data.contactEmail,
      type: data.type,
    });

    return { partner };
  }

  /** 파트너 목록 조회 */
  async listPartners(_data: ListPartnersRequest): Promise<ListPartnersResponse> {
    const partners = await this.partnerService.listPartners();
    return { partners };
  }

  /** 파트너 상세 조회 */
  async getPartner(data: GetPartnerRequest): Promise<PartnerResponse> {
    const partner = await this.partnerService.getPartner(data.id);
    return { partner };
  }

  /** 파트너 업데이트 */
  async updatePartner(data: UpdatePartnerRequest): Promise<PartnerResponse> {
    const updated = await this.partnerService.updatePartner(data.id, {
      name: data.name,
      contactEmail: data.contactEmail,
      status: data.status as PartnerStatus,
      // updated_by: data.updatedBy, // history 기록용
    });
    return { partner: updated };
  }

  /** 파트너 삭제 */
  async deletePartner(data: DeletePartnerRequest): Promise<PartnerResponse> {
    await this.partnerService.deletePartner(data.id);
    return { partner };
  }

  /** API Key 발급 */
  async issueApiKey(data: IssueApiKeyRequest): Promise<ApiKeyResponse> {
    const apiKey = await this.partnerService.issueApiKey(data.partnerId, {
      allowed_ips: data.allowedIps,
      allowed_domains: data.allowedDomains,
      description: data.description,
      issued_from: data.issuedFrom,
      created_by: data.partnerId, // 발급자 정보 (proto 확장 가능)
      expired_at: data.expiredAt ? new Date(data.expiredAt) : undefined,
    });
    return { apiKey };
  }

  /** API Key 목록 조회 */
  async listApiKeys(data: ListApiKeysRequest): Promise<ListApiKeysResponse> {
    const apiKeys = await this.partnerService.listApiKeys(data.partnerId);
    return { apiKeys };
  }

  /** API Key 폐기 */
  async revokeApiKey(data: RevokeApiKeyRequest): Promise<ApiKeyResponse> {
    const apiKey = await this.partnerService.revokedApiKey(data.apiKeyId, data.actedBy);
    return { apiKey };
  }
}
