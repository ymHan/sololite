import { Controller, Get, Param, Inject } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { PartnerServiceClient } from '@libs/generated/partner-service/partner.pb';
import { IssueApiKeyDto, CreatePartnerDto, UpdatePartnerDto } from './partner.dto';
import { GRPC_PARTNER } from '../../../../libs/grpc/tokens';

@ApiTags('Partner')
@Controller('partners')
export class PartnerController {
  private partnerService: PartnerServiceClient;

  constructor(@Inject(GRPC_PARTNER) private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.partnerService = this.client.getService<PartnerServiceClient>('PartnerService');
  }

  @Get()
  @ApiOperation({ summary: '파트너 목록 조회', description: '등록된 파트너 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: '파트너 목록 반환' })
  @ApiBearerAuth('JWT-auth')
  async getPartners() {
    // 파트너 목록 조회 로직 구현
    return { message: 'Partner list endpoint' };
  }

  @Get(':id')
  @ApiOperation({ summary: '파트너 상세 조회', description: '특정 파트너의 상세 정보를 조회합니다.' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  @ApiResponse({ status: 200, description: '파트너 정보 반환' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiBearerAuth('JWT-auth')
  async getPartner(@Param('id') id: string) {
    // 파트너 상세 조회 로직 구현
    return { message: `Partner ${id} details` };
  }
}
