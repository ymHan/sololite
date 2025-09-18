import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PartnerService } from '../services/partner.service';

@ApiTags('partner')
@Controller('partner')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

  @Get()
  @ApiOperation({ summary: '파트너 목록 조회' })
  @ApiResponse({ status: 200, description: '파트너 목록을 성공적으로 조회했습니다.' })
  async getPartners(@Query() query: any) {
    return this.partnerService.getPartners(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '파트너 상세 조회' })
  @ApiResponse({ status: 200, description: '파트너 정보를 성공적으로 조회했습니다.' })
  async getPartner(@Param('id') id: string) {
    return this.partnerService.getPartner(id);
  }

  @Post()
  @ApiOperation({ summary: '파트너 등록' })
  @ApiResponse({ status: 201, description: '파트너가 성공적으로 등록되었습니다.' })
  async createPartner(@Body() createPartnerDto: any) {
    return this.partnerService.createPartner(createPartnerDto);
  }

  @Put(':id')
  @ApiOperation({ summary: '파트너 정보 수정' })
  @ApiResponse({ status: 200, description: '파트너 정보가 성공적으로 수정되었습니다.' })
  async updatePartner(@Param('id') id: string, @Body() updatePartnerDto: any) {
    return this.partnerService.updatePartner(id, updatePartnerDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '파트너 삭제' })
  @ApiResponse({ status: 200, description: '파트너가 성공적으로 삭제되었습니다.' })
  async deletePartner(@Param('id') id: string) {
    return this.partnerService.deletePartner(id);
  }

  @Get('health')
  @ApiOperation({ summary: '헬스 체크' })
  @ApiResponse({ status: 200, description: '서비스가 정상적으로 동작 중입니다.' })
  async healthCheck() {
    return {
      status: 'ok',
      service: 'partner-service',
      timestamp: new Date().toISOString(),
    };
  }
}
