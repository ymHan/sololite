import { Controller, Get, Post, Body, Param, Put, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PartnerService } from './partner.service';

@ApiTags('Partner Management')
@Controller('api/partners')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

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
}
