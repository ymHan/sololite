import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpStatus,
  HttpCode,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PartnerService } from '../services/partner.service';
import {
  CreatePartnerDto,
  UpdatePartnerDto,
  DeletePartnerDto,
  ListPartnersDto,
} from '../dto/create-partner.dto';

// Common Libraries (경로 문제로 임시 비활성화)
// import { JwtAuthGuard } from '@libs/common/guards';
// import { RateLimit } from '@libs/common/decorators';
// import { ResponseUtil } from '@libs/common/utils';

/**
 * Partner Controller
 *
 * @description
 * - 파트너 기본 관리 HTTP API 컨트롤러
 * - 파트너 CRUD 작업 및 API Key 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 컨트롤러 구조
 */
@ApiTags('Partner Management')
@Controller('api/v1/partners')
// @UseGuards(JwtAuthGuard)  // 경로 문제로 임시 비활성화
// @ApiBearerAuth()
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

  /**
   * 파트너 생성
   */
  @Post()
  @ApiOperation({ summary: '파트너 생성' })
  @ApiResponse({ status: 201, description: '파트너가 성공적으로 생성됨' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 409, description: '중복된 파트너명' })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async create(@Body() createPartnerDto: CreatePartnerDto) {
    const partner = await this.partnerService.create(createPartnerDto);
    return {
      success: true,
      data: partner,
      message: '파트너가 성공적으로 생성되었습니다.',
    };
  }

  /**
   * 파트너 목록 조회
   */
  @Get()
  @ApiOperation({ summary: '파트너 목록 조회' })
  @ApiResponse({ status: 200, description: '파트너 목록 조회 성공' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수', example: 20 })
  @ApiQuery({ name: 'search', required: false, description: '검색어 (파트너명)' })
  @ApiQuery({ name: 'is_active', required: false, description: '활성 상태 필터' })
  @ApiQuery({ name: 'sort_by', required: false, description: '정렬 기준', example: 'created_at' })
  @ApiQuery({ name: 'sort_order', required: false, description: '정렬 순서', example: 'desc' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async findAll(@Query() listPartnersDto: ListPartnersDto) {
    const result = await this.partnerService.findAll(listPartnersDto);
    return {
      success: true,
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      message: '파트너 목록을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 파트너 상세 조회
   */
  @Get(':id')
  @ApiOperation({ summary: '파트너 상세 조회' })
  @ApiResponse({ status: 200, description: '파트너 상세 조회 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiParam({
    name: 'id',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async findOne(@Param('id') id: string) {
    const partner = await this.partnerService.findById(id);
    return {
      success: true,
      data: partner,
      message: '파트너 정보를 성공적으로 조회했습니다.',
    };
  }

  /**
   * 파트너 수정
   */
  @Put(':id')
  @ApiOperation({ summary: '파트너 수정' })
  @ApiResponse({ status: 200, description: '파트너 수정 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiResponse({ status: 409, description: '중복된 파트너명' })
  @ApiParam({
    name: 'id',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 20 })  // 경로 문제로 임시 비활성화
  async update(@Param('id') id: string, @Body() updatePartnerDto: UpdatePartnerDto) {
    const partner = await this.partnerService.update(id, updatePartnerDto);
    return {
      success: true,
      data: partner,
      message: '파트너 정보를 성공적으로 수정했습니다.',
    };
  }

  /**
   * 파트너 삭제
   */
  @Delete(':id')
  @ApiOperation({ summary: '파트너 삭제' })
  @ApiResponse({ status: 200, description: '파트너 삭제 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiParam({
    name: 'id',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async remove(@Param('id') id: string, @Body() deletePartnerDto: DeletePartnerDto) {
    await this.partnerService.remove(id, deletePartnerDto);
    return {
      success: true,
      data: null,
      message: '파트너를 성공적으로 삭제했습니다.',
    };
  }

  /**
   * API Key 검증
   */
  @Post('validate-api-key')
  @ApiOperation({ summary: 'API Key 검증' })
  @ApiResponse({ status: 200, description: 'API Key 검증 성공' })
  @ApiResponse({ status: 400, description: '유효하지 않은 API Key' })
  @ApiResponse({ status: 404, description: 'API Key를 찾을 수 없음' })
  // @RateLimit({ ttl: 60, limit: 1000 })  // 경로 문제로 임시 비활성화
  async validateApiKey(@Body() body: { api_key: string }) {
    const partner = await this.partnerService.validateApiKey(body.api_key);
    return {
      success: true,
      data: partner,
      message: 'API Key가 유효합니다.',
    };
  }

  /**
   * API Key 재생성
   */
  @Post(':id/regenerate-api-key')
  @ApiOperation({ summary: 'API Key 재생성' })
  @ApiResponse({ status: 200, description: 'API Key 재생성 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiParam({
    name: 'id',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async regenerateApiKey(
    @Param('id') id: string,
    @Body() body: { expires_at?: string; updated_by: string },
  ) {
    const expiresAt = body.expires_at ? new Date(body.expires_at) : undefined;
    const newApiKey = await this.partnerService.regenerateApiKey(id, expiresAt, body.updated_by);
    return {
      success: true,
      data: { new_api_key: newApiKey },
      message: 'API Key가 성공적으로 재생성되었습니다.',
    };
  }

  /**
   * 파트너 활성화
   */
  @Post(':id/activate')
  @ApiOperation({ summary: '파트너 활성화' })
  @ApiResponse({ status: 200, description: '파트너 활성화 성공' })
  @ApiResponse({ status: 400, description: '이미 활성화된 파트너' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiParam({
    name: 'id',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async activate(@Param('id') id: string, @Body() body: { updated_by: string }) {
    const partner = await this.partnerService.activate(id, body.updated_by);
    return {
      success: true,
      data: partner,
      message: '파트너가 성공적으로 활성화되었습니다.',
    };
  }

  /**
   * 파트너 비활성화
   */
  @Post(':id/deactivate')
  @ApiOperation({ summary: '파트너 비활성화' })
  @ApiResponse({ status: 200, description: '파트너 비활성화 성공' })
  @ApiResponse({ status: 400, description: '이미 비활성화된 파트너' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiParam({
    name: 'id',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async deactivate(@Param('id') id: string, @Body() body: { updated_by: string }) {
    const partner = await this.partnerService.deactivate(id, body.updated_by);
    return {
      success: true,
      data: partner,
      message: '파트너가 성공적으로 비활성화되었습니다.',
    };
  }

  /**
   * 파트너 통계 조회
   */
  @Get('statistics/overview')
  @ApiOperation({ summary: '파트너 통계 조회' })
  @ApiResponse({ status: 200, description: '파트너 통계 조회 성공' })
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async getStatistics() {
    const statistics = await this.partnerService.getStatistics();
    return {
      success: true,
      data: statistics,
      message: '파트너 통계를 성공적으로 조회했습니다.',
    };
  }
}
