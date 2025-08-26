import { Controller, Get, Post, Body, Param, Put, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { GrpcMethod } from '@nestjs/microservices';
import { PartnerService } from './partner.service';
import { 
  CreatePartnerRequest, 
  UpdatePartnerRequest, 
  GetPartnerRequest, 
  DeletePartnerRequest, 
  ListPartnersRequest, 
  ListPartnersResponse,
  IssueApiKeyRequest,
  ListApiKeysRequest,
  ListApiKeysResponse,
  RevokeApiKeyRequest,
  PartnerEntity,
  ApiKey
} from '@libs/generated/partner-service/partner.pb';

@ApiTags('Partner Management')
@Controller('api/partners')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

  // HTTP 엔드포인트 (기존 유지)
  @Get('health')
  @ApiOperation({ summary: '파트너 서비스 헬스 체크' })
  @ApiResponse({ status: 200, description: '서비스 정상 동작' })
  async getHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'Partner Service',
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '새로운 파트너 생성' })
  @ApiResponse({ status: 201, description: '파트너 생성 성공' })
  async createPartner(@Body() data: any) {
    const partner = await this.partnerService.createPartner(data);
    return {
      success: true,
      partner,
    };
  }

  @Get()
  @ApiOperation({ summary: '모든 파트너 목록 조회' })
  @ApiResponse({ status: 200, description: '파트너 목록 반환' })
  async listPartners() {
    const partners = await this.partnerService.listPartners();
    return {
      success: true,
      partners,
      count: partners.length,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: '특정 파트너 정보 조회' })
  @ApiResponse({ status: 200, description: '파트너 정보 반환' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  async getPartner(@Param('id') id: string) {
    const partner = await this.partnerService.getPartner(id);
    
    if (!partner) {
      return {
        success: false,
        error: 'Partner not found',
        message: `Partner with ID ${id} not found`,
      };
    }

    return {
      success: true,
      partner,
    };
  }

  @Put(':id')
  @ApiOperation({ summary: '파트너 정보 업데이트' })
  @ApiResponse({ status: 200, description: '파트너 업데이트 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  async updatePartner(@Param('id') id: string, @Body() data: any) {
    const updatedPartner = await this.partnerService.updatePartner(id, data);
    
    if (!updatedPartner) {
      return {
        success: false,
        error: 'Partner not found',
        message: `Partner with ID ${id} not found`,
      };
    }

    return {
      success: true,
      partner: updatedPartner,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: '파트너 삭제' })
  @ApiResponse({ status: 200, description: '파트너 삭제 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  async deletePartner(@Param('id') id: string) {
    const result = await this.partnerService.deletePartner(id);
    
    if (!result) {
      return {
        success: false,
        error: 'Partner not found',
        message: `Partner with ID ${id} not found`,
      };
    }

    return {
      success: true,
      message: 'Partner deleted successfully',
    };
  }

  @Post(':id/api-keys')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '파트너용 새로운 API 키 발급' })
  @ApiResponse({ status: 201, description: 'API 키 발급 성공' })
  async issueApiKey(
    @Param('id') partnerId: string,
    @Body() payload: {
      allowed_ips?: string[];
      allowed_domains?: string[];
      description?: string;
      expired_at?: Date;
    }
  ) {
    const apiKey = await this.partnerService.issueApiKey(partnerId, {
      ...payload,
      issued_from: 'admin-service',
      created_by: 'system',
    });

    return {
      success: true,
      message: 'API key issued successfully',
      apiKey: {
        id: apiKey.id,
        apiKey: apiKey.apiKey,
        description: apiKey.description,
        status: apiKey.status,
        createdAt: apiKey.createdAt,
        expiredAt: apiKey.expiredAt,
      },
    };
  }

  @Get(':id/api-keys')
  @ApiOperation({ summary: '파트너의 API 키 목록 조회' })
  @ApiResponse({ status: 200, description: 'API 키 목록 조회 성공' })
  async getApiKeys(@Param('id') partnerId: string) {
    const apiKeys = await this.partnerService.listApiKeys(partnerId);
    
    return {
      success: true,
      apiKeys: apiKeys.map(key => ({
        id: key.id,
        description: key.description,
        status: key.status,
        createdAt: key.createdAt,
        expiredAt: key.expiredAt,
        usageCount: key.usageCount,
        lastUsedAt: key.lastUsedAt,
      })),
    };
  }

  @Post('api-keys/:keyId/revoke')
  @ApiOperation({ summary: 'API 키 폐기' })
  @ApiResponse({ status: 200, description: 'API 키 폐기 성공' })
  async revokeApiKey(@Param('keyId') keyId: string) {
    const apiKey = await this.partnerService.revokedApiKey(keyId, 'admin-service');
    
    return {
      success: true,
      message: 'API key revoked successfully',
      apiKey: {
        id: apiKey.id,
        status: apiKey.status,
      },
    };
  }

  // gRPC 메서드들 추가
  @GrpcMethod('PartnerService', 'CreatePartner')
  async createPartnerGrpc(request: CreatePartnerRequest): Promise<PartnerEntity> {
    const partner = await this.partnerService.createPartner({
      name: request.name,
      apiKey: request.apiKey,
      apiKeyExpiresAt: request.apiKeyExpiresAt ? new Date(request.apiKeyExpiresAt.seconds * 1000) : undefined,
      isActive: request.isActive,
      createdBy: request.createdBy,
    });
    
    return {
      id: partner.id,
      name: partner.name,
      apiKey: partner.apiKey,
      apiKeyExpiresAt: partner.apiKeyExpiresAt ? {
        seconds: Math.floor(partner.apiKeyExpiresAt.getTime() / 1000),
        nanos: (partner.apiKeyExpiresAt.getTime() % 1000) * 1000000,
      } : undefined,
      isActive: partner.isActive,
      createdBy: partner.createdBy,
      updatedBy: partner.updatedBy,
      createdAt: {
        seconds: Math.floor(partner.createdAt.getTime() / 1000),
        nanos: (partner.createdAt.getTime() % 1000) * 1000000,
      },
      updatedAt: {
        seconds: Math.floor(partner.updatedAt.getTime() / 1000),
        nanos: (partner.updatedAt.getTime() % 1000) * 1000000,
      },
      deletedAt: partner.deletedAt ? {
        seconds: Math.floor(partner.deletedAt.getTime() / 1000),
        nanos: (partner.deletedAt.getTime() % 1000) * 1000000,
      } : undefined,
    };
  }

  @GrpcMethod('PartnerService', 'GetPartner')
  async getPartnerGrpc(request: GetPartnerRequest): Promise<PartnerEntity> {
    const partner = await this.partnerService.getPartner(request.id);
    
    if (!partner) {
      throw new Error(`Partner with ID ${request.id} not found`);
    }
    
    return {
      id: partner.id,
      name: partner.name,
      apiKey: partner.apiKey,
      apiKeyExpiresAt: partner.apiKeyExpiresAt ? {
        seconds: Math.floor(partner.apiKeyExpiresAt.getTime() / 1000),
        nanos: (partner.apiKeyExpiresAt.getTime() % 1000) * 1000000,
      } : undefined,
      isActive: partner.isActive,
      createdBy: partner.createdBy,
      updatedBy: partner.updatedBy,
      createdAt: {
        seconds: Math.floor(partner.createdAt.getTime() / 1000),
        nanos: (partner.createdAt.getTime() % 1000) * 1000000,
      },
      updatedAt: {
        seconds: Math.floor(partner.updatedAt.getTime() / 1000),
        nanos: (partner.updatedAt.getTime() % 1000) * 1000000,
      },
      deletedAt: partner.deletedAt ? {
        seconds: Math.floor(partner.deletedAt.getTime() / 1000),
        nanos: (partner.deletedAt.getTime() % 1000) * 1000000,
      } : undefined,
    };
  }

  @GrpcMethod('PartnerService', 'ListPartners')
  async listPartnersGrpc(request: ListPartnersRequest): Promise<ListPartnersResponse> {
    const partners = await this.partnerService.listPartners();
    
    return {
      partners: partners.map(partner => ({
        id: partner.id,
        name: partner.name,
        apiKey: partner.apiKey,
        apiKeyExpiresAt: partner.apiKeyExpiresAt ? {
          seconds: Math.floor(partner.apiKeyExpiresAt.getTime() / 1000),
          nanos: (partner.apiKeyExpiresAt.getTime() % 1000) * 1000000,
        } : undefined,
        isActive: partner.isActive,
        createdBy: partner.createdBy,
        updatedBy: partner.updatedBy,
        createdAt: {
          seconds: Math.floor(partner.createdAt.getTime() / 1000),
          nanos: (partner.createdAt.getTime() % 1000) * 1000000,
        },
        updatedAt: {
          seconds: Math.floor(partner.updatedAt.getTime() / 1000),
          nanos: (partner.updatedAt.getTime() % 1000) * 1000000,
        },
        deletedAt: partner.deletedAt ? {
          seconds: Math.floor(partner.deletedAt.getTime() / 1000),
          nanos: (partner.deletedAt.getTime() % 1000) * 1000000,
        } : undefined,
      })),
    };
  }

  @GrpcMethod('PartnerService', 'UpdatePartner')
  async updatePartnerGrpc(request: UpdatePartnerRequest): Promise<PartnerEntity> {
    const updatedPartner = await this.partnerService.updatePartner(request.id, {
      name: request.name,
      apiKey: request.apiKey,
      apiKeyExpiresAt: request.apiKeyExpiresAt ? new Date(request.apiKeyExpiresAt.seconds * 1000) : undefined,
      isActive: request.isActive,
      updatedBy: request.updatedBy,
    });
    
    if (!updatedPartner) {
      throw new Error(`Partner with ID ${request.id} not found`);
    }
    
    return {
      id: updatedPartner.id,
      name: updatedPartner.name,
      apiKey: updatedPartner.apiKey,
      apiKeyExpiresAt: updatedPartner.apiKeyExpiresAt ? {
        seconds: Math.floor(updatedPartner.apiKeyExpiresAt.getTime() / 1000),
        nanos: (updatedPartner.apiKeyExpiresAt.getTime() % 1000) * 1000000,
      } : undefined,
      isActive: updatedPartner.isActive,
      createdBy: updatedPartner.createdBy,
      updatedBy: updatedPartner.updatedBy,
      createdAt: {
        seconds: Math.floor(updatedPartner.createdAt.getTime() / 1000),
        nanos: (updatedPartner.createdAt.getTime() % 1000) * 1000000,
      },
      updatedAt: {
        seconds: Math.floor(updatedPartner.updatedAt.getTime() / 1000),
        nanos: (updatedPartner.updatedAt.getTime() % 1000) * 1000000,
      },
      deletedAt: updatedPartner.deletedAt ? {
        seconds: Math.floor(updatedPartner.deletedAt.getTime() / 1000),
        nanos: (updatedPartner.deletedAt.getTime() % 1000) * 1000000,
      } : undefined,
    };
  }

  @GrpcMethod('PartnerService', 'DeletePartner')
  async deletePartnerGrpc(request: DeletePartnerRequest): Promise<any> {
    const result = await this.partnerService.deletePartner(request.id);
    
    if (!result) {
      throw new Error(`Partner with ID ${request.id} not found`);
    }
    
    return {};
  }

  @GrpcMethod('PartnerService', 'IssueApiKey')
  async issueApiKeyGrpc(request: IssueApiKeyRequest): Promise<ApiKey> {
    const apiKey = await this.partnerService.issueApiKey(request.partnerId, {
      description: request.description,
      issued_from: request.issuedFrom,
      created_by: request.createdBy,
    });
    
    return {
      id: apiKey.id,
      partnerId: apiKey.partnerId,
      apiKey: apiKey.apiKey,
      apiSecretHash: apiKey.apiSecretHash,
      hashAlgo: apiKey.hashAlgo,
      status: apiKey.status,
      allowedIps: apiKey.allowedIps || [],
      allowedDomains: apiKey.allowedDomains || [],
      usageCount: apiKey.usageCount || 0,
      lastUsedAt: apiKey.lastUsedAt ? {
        seconds: Math.floor(apiKey.lastUsedAt.getTime() / 1000),
        nanos: (apiKey.lastUsedAt.getTime() % 1000) * 1000000,
      } : undefined,
      description: apiKey.description,
      issuedFrom: apiKey.issuedFrom,
      createdBy: apiKey.createdBy,
      createdAt: {
        seconds: Math.floor(apiKey.createdAt.getTime() / 1000),
        nanos: (apiKey.createdAt.getTime() % 1000) * 1000000,
      },
      expiredAt: apiKey.expiredAt ? {
        seconds: Math.floor(apiKey.expiredAt.getTime() / 1000),
        nanos: (apiKey.expiredAt.getTime() % 1000) * 1000000,
      } : undefined,
    };
  }

  @GrpcMethod('PartnerService', 'ListApiKeys')
  async listApiKeysGrpc(request: ListApiKeysRequest): Promise<ListApiKeysResponse> {
    const apiKeys = await this.partnerService.listApiKeys(request.partnerId);
    
    return {
      apiKeys: apiKeys.map(apiKey => ({
        id: apiKey.id,
        partnerId: apiKey.partnerId,
        apiKey: apiKey.apiKey,
        apiSecretHash: apiKey.apiSecretHash,
        hashAlgo: apiKey.hashAlgo,
        status: apiKey.status,
        allowedIps: apiKey.allowedIps || [],
        allowedDomains: apiKey.allowedDomains || [],
        usageCount: apiKey.usageCount || 0,
        lastUsedAt: apiKey.lastUsedAt ? {
          seconds: Math.floor(apiKey.lastUsedAt.getTime() / 1000),
          nanos: (apiKey.lastUsedAt.getTime() % 1000) * 1000000,
        } : undefined,
        description: apiKey.description,
        issuedFrom: apiKey.issuedFrom,
        createdBy: apiKey.createdBy,
        createdAt: {
          seconds: Math.floor(apiKey.createdAt.getTime() / 1000),
          nanos: (apiKey.createdAt.getTime() % 1000) * 1000000,
        },
        expiredAt: apiKey.expiredAt ? {
          seconds: Math.floor(apiKey.expiredAt.getTime() / 1000),
          nanos: (apiKey.expiredAt.getTime() % 1000) * 1000000,
        } : undefined,
      })),
    };
  }

  @GrpcMethod('PartnerService', 'RevokeApiKey')
  async revokeApiKeyGrpc(request: RevokeApiKeyRequest): Promise<any> {
    const apiKey = await this.partnerService.revokedApiKey(request.id, request.revokedBy);
    
    if (!apiKey) {
      throw new Error(`API Key with ID ${request.id} not found`);
    }
    
    return {};
  }
}
