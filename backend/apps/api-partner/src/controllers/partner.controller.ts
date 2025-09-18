import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { PartnerService } from '../services/partner.service';
import { CreatePartnerDto, UpdatePartnerDto, PartnerQueryDto } from '../dto/partner.dto';

@ApiTags('partner')
@Controller('partner')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

  @Get()
  @ApiOperation({ summary: '파트너 목록 조회' })
  @ApiResponse({ status: 200, description: '파트너 목록을 성공적으로 조회했습니다.' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수', example: 10 })
  @ApiQuery({ name: 'search', required: false, description: '검색어', example: 'ABC' })
  @ApiQuery({ name: 'status', required: false, description: '상태 필터', example: 'active' })
  @ApiQuery({ name: 'sortBy', required: false, description: '정렬 기준', example: 'createdAt' })
  @ApiQuery({ name: 'sortOrder', required: false, description: '정렬 순서', example: 'DESC' })
  async getPartners(@Query() query: PartnerQueryDto) {
    return this.partnerService.getPartners(query);
  }

  @Get('stats')
  @ApiOperation({ summary: '파트너 통계 조회' })
  @ApiResponse({ status: 200, description: '파트너 통계를 성공적으로 조회했습니다.' })
  async getPartnerStats() {
    return this.partnerService.getPartnerStats();
  }

  @Get('search/:term')
  @ApiOperation({ summary: '파트너 검색' })
  @ApiResponse({ status: 200, description: '파트너 검색을 성공적으로 완료했습니다.' })
  @ApiParam({ name: 'term', description: '검색어', example: 'ABC' })
  async searchPartners(@Param('term') term: string) {
    return this.partnerService.searchPartners(term);
  }

  @Get('status/:status')
  @ApiOperation({ summary: '상태별 파트너 조회' })
  @ApiResponse({ status: 200, description: '상태별 파트너를 성공적으로 조회했습니다.' })
  @ApiParam({ name: 'status', description: '파트너 상태', example: 'active' })
  async getPartnersByStatus(@Param('status') status: string) {
    return this.partnerService.findByStatus(status);
  }

  @Get(':id')
  @ApiOperation({ summary: '파트너 상세 조회' })
  @ApiResponse({ status: 200, description: '파트너 정보를 성공적으로 조회했습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  @ApiParam({ name: 'id', description: '파트너 ID', example: 'uuid-123' })
  async getPartner(@Param('id') id: string) {
    return this.partnerService.getPartner(id);
  }

  @Post()
  @ApiOperation({ summary: '파트너 등록' })
  @ApiResponse({ status: 201, description: '파트너가 성공적으로 등록되었습니다.' })
  @ApiResponse({ status: 409, description: '이미 존재하는 파트너명입니다.' })
  async createPartner(@Body() createPartnerDto: CreatePartnerDto) {
    return this.partnerService.createPartner(createPartnerDto);
  }

  @Put(':id')
  @ApiOperation({ summary: '파트너 정보 수정' })
  @ApiResponse({ status: 200, description: '파트너 정보가 성공적으로 수정되었습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  @ApiResponse({ status: 409, description: '이미 존재하는 파트너명입니다.' })
  @ApiParam({ name: 'id', description: '파트너 ID', example: 'uuid-123' })
  async updatePartner(@Param('id') id: string, @Body() updatePartnerDto: UpdatePartnerDto) {
    return this.partnerService.updatePartner(id, updatePartnerDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '파트너 삭제' })
  @ApiResponse({ status: 200, description: '파트너가 성공적으로 삭제되었습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  @ApiParam({ name: 'id', description: '파트너 ID', example: 'uuid-123' })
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
