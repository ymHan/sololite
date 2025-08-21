import { Controller, Get, Param, Inject } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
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
}
