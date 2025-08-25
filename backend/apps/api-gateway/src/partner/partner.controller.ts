import { Controller, Get, Post, Put, Delete, Param, Body, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { ClientGrpc } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { GRPC_PARTNER } from '@libs/grpc/tokens';
import { 
  CreatePartnerDto, 
  UpdatePartnerDto, 
  IssueApiKeyDto, 
  PartnerResponseDto, 
  ApiKeyResponseDto 
} from './partner.dto';

export interface PartnerServiceClient {
  getPartners(): Observable<any>;
  getPartner(data: { id: string }): Observable<any>;
  createPartner(data: CreatePartnerDto): Observable<any>;
  updatePartner(data: { id: string; data: UpdatePartnerDto }): Observable<any>;
  deletePartner(data: { id: string }): Observable<any>;
  issueApiKey(data: IssueApiKeyDto): Observable<any>;
  getPartnerApiKeys(data: { partnerId: string }): Observable<any>;
}

@ApiTags('Partner')
@Controller('partners')
export class PartnerController {
  private partnerService: PartnerServiceClient;

  constructor(@Inject(GRPC_PARTNER) private readonly client: ClientGrpc) {
    console.log('🔧 PartnerController 생성자 호출됨');
  }

  onModuleInit() {
    this.partnerService = this.client.getService<PartnerServiceClient>('PartnerService');
  }

  @Get('ping')
  @ApiOperation({ summary: '파트너 서비스 핑', description: '파트너 서비스 상태를 확인합니다.' })
  @ApiResponse({ status: 200, description: '핑 성공' })
  async ping() {
    console.log('🔍 /partners/ping 엔드포인트 호출됨');
    return { 
      message: 'pong', 
      service: 'partner-service',
      timestamp: new Date().toISOString()
    };
  }

  @Get()
  @ApiOperation({ summary: '파트너 목록 조회', description: '등록된 파트너 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: '파트너 목록 반환', type: [PartnerResponseDto] })
  @ApiBearerAuth('JWT-auth')
  async getPartners() {
    console.log('🔍 /partners 엔드포인트 호출됨');
    if (!this.partnerService) {
      throw new Error('PartnerService가 초기화되지 않았습니다.');
    }
    return this.partnerService.getPartners();
  }
}
