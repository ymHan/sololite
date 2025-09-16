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
import { PartnerUsageService } from '../services/partner-usage.service';
import {
  IncrementPartnerUsageDto,
  GetPartnerUsageDto,
  DecrementPartnerUsageDto,
  PartnerUsageResponseDto,
  ListPartnerUsageDto,
} from '../dto/partner-usage.dto';

// Common Libraries (경로 문제로 임시 비활성화)
// import { JwtAuthGuard } from '@libs/common/guards';
// import { RateLimit } from '@libs/common/decorators';

/**
 * Partner Usage Controller
 *
 * @description
 * - 파트너 사용량 관리 HTTP API 컨트롤러
 * - 파트너별 사용량 추적 및 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 컨트롤러 구조
 */
@ApiTags('Partner Usage')
@Controller('api/v1/partners/:partnerId/usage')
// @UseGuards(JwtAuthGuard)  // 경로 문제로 임시 비활성화
// @ApiBearerAuth()
export class PartnerUsageController {
  constructor(private readonly partnerUsageService: PartnerUsageService) {}

  /**
   * 파트너 사용량 증가
   */
  @Post('increment')
  @ApiOperation({ summary: '파트너 사용량 증가' })
  @ApiResponse({ status: 200, description: '사용량이 성공적으로 증가됨' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 1000 })  // 경로 문제로 임시 비활성화
  async incrementUsage(
    @Param('partnerId') partnerId: string,
    @Body() incrementPartnerUsageDto: Omit<IncrementPartnerUsageDto, 'partner_id'>,
  ) {
    const usage = await this.partnerUsageService.incrementUsage({
      ...incrementPartnerUsageDto,
      partner_id: partnerId,
    });
    return {
      success: true,
      data: usage,
      message: '사용량이 성공적으로 증가되었습니다.',
    };
  }

  /**
   * 파트너 사용량 감소
   */
  @Post('decrement')
  @ApiOperation({ summary: '파트너 사용량 감소' })
  @ApiResponse({ status: 200, description: '사용량이 성공적으로 감소됨' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 404, description: '사용량 데이터를 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async decrementUsage(
    @Param('partnerId') partnerId: string,
    @Body() decrementPartnerUsageDto: Omit<DecrementPartnerUsageDto, 'partner_id'>,
  ) {
    const usage = await this.partnerUsageService.decrementUsage({
      ...decrementPartnerUsageDto,
      partner_id: partnerId,
    });
    return {
      success: true,
      data: usage,
      message: '사용량이 성공적으로 감소되었습니다.',
    };
  }

  /**
   * 파트너 사용량 조회
   */
  @Get()
  @ApiOperation({ summary: '파트너 사용량 조회' })
  @ApiResponse({ status: 200, description: '사용량 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'month',
    required: false,
    description: '조회 월 (YYYY-MM-01 형식)',
    example: '2024-01-01',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getUsage(@Param('partnerId') partnerId: string, @Query('month') month?: string) {
    const usage = await this.partnerUsageService.getUsage({
      partner_id: partnerId,
      month,
    });
    return {
      success: true,
      data: usage,
      message: '사용량을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 파트너 사용량 목록 조회
   */
  @Get('list')
  @ApiOperation({ summary: '파트너 사용량 목록 조회' })
  @ApiResponse({ status: 200, description: '사용량 목록 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수', example: 20 })
  @ApiQuery({
    name: 'from_month',
    required: false,
    description: '시작 월 (YYYY-MM-01 형식)',
    example: '2024-01-01',
  })
  @ApiQuery({
    name: 'to_month',
    required: false,
    description: '종료 월 (YYYY-MM-01 형식)',
    example: '2024-12-01',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async listUsage(
    @Param('partnerId') partnerId: string,
    @Query() listPartnerUsageDto: Omit<ListPartnerUsageDto, 'partner_id'>,
  ) {
    const result = await this.partnerUsageService.listUsage({
      ...listPartnerUsageDto,
      partner_id: partnerId,
    });
    return {
      success: true,
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      message: '사용량 목록을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 사용량 통계 조회
   */
  @Get('statistics')
  @ApiOperation({ summary: '사용량 통계 조회' })
  @ApiResponse({ status: 200, description: '사용량 통계 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'months', required: false, description: '조회할 월 수', example: 12 })
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async getUsageStatistics(
    @Param('partnerId') partnerId: string,
    @Query('months') months?: number,
  ) {
    const statistics = await this.partnerUsageService.getUsageStatistics(partnerId, months || 12);
    return {
      success: true,
      data: statistics,
      message: '사용량 통계를 성공적으로 조회했습니다.',
    };
  }

  /**
   * 사용량 한도 확인
   */
  @Post('check-limits')
  @ApiOperation({ summary: '사용량 한도 확인' })
  @ApiResponse({ status: 200, description: '사용량 한도 확인 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async checkUsageLimits(
    @Param('partnerId') partnerId: string,
    @Body()
    body: {
      video_count: number;
      storage_gb: number;
      api_calls_count: number;
    },
  ) {
    const result = await this.partnerUsageService.checkUsageLimits(partnerId, body);
    return {
      success: true,
      data: result,
      message: '사용량 한도를 확인했습니다.',
    };
  }

  /**
   * 사용량 리셋
   */
  @Post('reset')
  @ApiOperation({ summary: '사용량 리셋' })
  @ApiResponse({ status: 200, description: '사용량 리셋 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'month',
    required: false,
    description: '리셋할 월 (YYYY-MM-01 형식)',
    example: '2024-01-01',
  })
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async resetUsage(@Param('partnerId') partnerId: string, @Query('month') month?: string) {
    const targetMonth = month ? new Date(month) : undefined;
    const usage = await this.partnerUsageService.resetUsage(partnerId, targetMonth);
    return {
      success: true,
      data: usage,
      message: '사용량을 성공적으로 리셋했습니다.',
    };
  }

  /**
   * 사용량 백업
   */
  @Get('backup')
  @ApiOperation({ summary: '사용량 백업' })
  @ApiResponse({ status: 200, description: '사용량 백업 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'months', required: false, description: '백업할 월 수', example: 12 })
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async backupUsage(@Param('partnerId') partnerId: string, @Query('months') months?: number) {
    const backup = await this.partnerUsageService.backupUsage(partnerId, months || 12);
    return {
      success: true,
      data: backup,
      message: '사용량 백업을 성공적으로 완료했습니다.',
    };
  }

  /**
   * 월별 사용량 집계
   */
  @Get('monthly/:year')
  @ApiOperation({ summary: '월별 사용량 집계' })
  @ApiResponse({ status: 200, description: '월별 사용량 집계 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'year', description: '연도', example: 2024 })
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async getMonthlyAggregation(@Param('partnerId') partnerId: string, @Param('year') year: number) {
    const aggregation = await this.partnerUsageService.getMonthlyAggregation(partnerId, year);
    return {
      success: true,
      data: aggregation,
      message: `${year}년 월별 사용량 집계를 성공적으로 조회했습니다.`,
    };
  }

  /**
   * 사용량 예측
   */
  @Get('predict')
  @ApiOperation({ summary: '사용량 예측' })
  @ApiResponse({ status: 200, description: '사용량 예측 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'months', required: false, description: '예측할 월 수', example: 3 })
  // @RateLimit({ ttl: 60, limit: 20 })  // 경로 문제로 임시 비활성화
  async predictUsage(@Param('partnerId') partnerId: string, @Query('months') months?: number) {
    const prediction = await this.partnerUsageService.predictUsage(partnerId, months || 3);
    return {
      success: true,
      data: prediction,
      message: `${months || 3}개월 사용량 예측을 성공적으로 조회했습니다.`,
    };
  }

  /**
   * 현재 월 사용량 조회
   */
  @Get('current')
  @ApiOperation({ summary: '현재 월 사용량 조회' })
  @ApiResponse({ status: 200, description: '현재 월 사용량 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getCurrentUsage(@Param('partnerId') partnerId: string) {
    const usage = await this.partnerUsageService.getUsage({
      partner_id: partnerId,
    });
    return {
      success: true,
      data: usage,
      message: '현재 월 사용량을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 이전 월 사용량 조회
   */
  @Get('previous')
  @ApiOperation({ summary: '이전 월 사용량 조회' })
  @ApiResponse({ status: 200, description: '이전 월 사용량 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getPreviousUsage(@Param('partnerId') partnerId: string) {
    const previousMonth = new Date();
    previousMonth.setMonth(previousMonth.getMonth() - 1);
    previousMonth.setDate(1);
    previousMonth.setHours(0, 0, 0, 0);

    const usage = await this.partnerUsageService.getUsage({
      partner_id: partnerId,
      month: previousMonth.toISOString(),
    });
    return {
      success: true,
      data: usage,
      message: '이전 월 사용량을 성공적으로 조회했습니다.',
    };
  }
}
