import { Controller, Get, Param, Inject } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { PartnerService as PartnerGrpcService } from '@libs/generated/partner.pb';
import { IssueApiKeyDto, CreatePartnerDto, UpdatePartnerDto } from './partner.dto';

interface PartnerGrpcService {
  ListPartners(data: {}): Observable<any>;
  GetPartner(data: { id: string }): Observable<any>;
}

@ApiTags('Partner')
@Controller('partners')
export class PartnerController {
  private partnerService: PartnerGrpcService;

  constructor(@Inject('partner') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.partnerService = this.client.getService<PartnerGrpcService>('PartnerService');
  }


}
