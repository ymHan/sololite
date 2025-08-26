import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PartnerService } from './partner.service';
import { CreatePartnerDto, UpdatePartnerDto } from '../dto';
import { Partner } from '../entities';

@ApiTags('Partner')
@Controller('partner')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

  @Post()
  @ApiOperation({ summary: '파트너 생성' })
  @ApiResponse({ status: 201, description: '파트너가 성공적으로 생성되었습니다.' })
  @ApiResponse({ status: 409, description: '이미 존재하는 파트너명 또는 API Key입니다.' })
  async create(@Body() createPartnerDto: CreatePartnerDto): Promise<Partner> {
    return this.partnerService.create(createPartnerDto);
  }

  @Get()
  @ApiOperation({ summary: '모든 파트너 조회' })
  @ApiResponse({ status: 200, description: '파트너 목록을 성공적으로 조회했습니다.' })
  async findAll(): Promise<Partner[]> {
    return this.partnerService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '특정 파트너 조회' })
  @ApiResponse({ status: 200, description: '파트너를 성공적으로 조회했습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  async findOne(@Param('id') id: string): Promise<Partner> {
    return this.partnerService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '파트너 정보 수정' })
  @ApiResponse({ status: 200, description: '파트너 정보가 성공적으로 수정되었습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  @ApiResponse({ status: 409, description: '이미 존재하는 파트너명입니다.' })
  async update(
    @Param('id') id: string,
    @Body() updatePartnerDto: UpdatePartnerDto,
  ): Promise<Partner> {
    return this.partnerService.update(id, updatePartnerDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '파트너 삭제 (소프트 삭제)' })
  @ApiResponse({ status: 200, description: '파트너가 성공적으로 삭제되었습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string): Promise<void> {
    return this.partnerService.remove(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: '파트너 상태 변경' })
  @ApiResponse({ status: 200, description: '상태가 성공적으로 변경되었습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { isActive: boolean },
  ): Promise<Partner> {
    return this.partnerService.updateStatus(id, body.isActive);
  }

  @Post(':id/regenerate-api-key')
  @ApiOperation({ summary: 'API Key 재생성' })
  @ApiResponse({ status: 200, description: 'API Key가 성공적으로 재생성되었습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async regenerateApiKey(@Param('id') id: string): Promise<Partner> {
    return this.partnerService.regenerateApiKey(id);
  }

  @Patch(':id/api-key-expiry')
  @ApiOperation({ summary: 'API Key 만료일 변경' })
  @ApiResponse({ status: 200, description: 'API Key 만료일이 성공적으로 변경되었습니다.' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없습니다.' })
  async updateApiKeyExpiry(
    @Param('id') id: string,
    @Body() body: { expiresAt: string },
  ): Promise<Partner> {
    return this.partnerService.updateApiKeyExpiry(id, new Date(body.expiresAt));
  }
}

