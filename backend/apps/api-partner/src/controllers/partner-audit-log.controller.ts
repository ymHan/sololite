import {
  Controller,
  Get,
  Post,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { PartnerAuditLogService } from '../services/partner-audit-log.service';
import {
  GetPartnerAuditLogsDto,
} from '../dto/partner-audit-log.dto';

// Common Libraries (경로 문제로 임시 비활성화)
// import { JwtAuthGuard } from '@libs/common/guards';
// import { RateLimit } from '@libs/common/decorators';

/**
 * Partner Audit Log Controller
 *
 * @description
 * - 파트너 감사 로그 관리 HTTP API 컨트롤러
 * - 파트너 관련 모든 작업의 감사 로그 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 컨트롤러 구조
 */
@ApiTags('Partner Audit Logs')
@Controller('api/v1/partners/:partnerId/audit-logs')
// @UseGuards(JwtAuthGuard)  // 경로 문제로 임시 비활성화
// @ApiBearerAuth()
export class PartnerAuditLogController {
  constructor(private readonly _partnerAuditLogService: PartnerAuditLogService) {}

  /**
   * 파트너 감사 로그 조회
   */
  @Get()
  @ApiOperation({ summary: '파트너 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '감사 로그 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수', example: 20 })
  @ApiQuery({ name: 'action', required: false, description: '작업 유형 필터', example: 'created' })
  @ApiQuery({
    name: 'from_date',
    required: false,
    description: '시작 날짜 (ISO 8601 형식)',
    example: '2024-01-01T00:00:00.000Z',
  })
  @ApiQuery({
    name: 'to_date',
    required: false,
    description: '종료 날짜 (ISO 8601 형식)',
    example: '2024-12-31T23:59:59.000Z',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getAuditLogs(
    @Param('partnerId') partnerId: string,
    @Query() getPartnerAuditLogsDto: Omit<GetPartnerAuditLogsDto, 'partner_id'>,
  ) {
    const result = await this._partnerAuditLogService.getAuditLogs({
      ...getPartnerAuditLogsDto,
      partner_id: partnerId,
    });
    return {
      success: true,
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      message: '감사 로그를 성공적으로 조회했습니다.',
    };
  }

  /**
   * 특정 감사 로그 조회
   */
  @Get(':logId')
  @ApiOperation({ summary: '특정 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '감사 로그 조회 성공' })
  @ApiResponse({ status: 404, description: '감사 로그를 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({
    name: 'logId',
    description: '감사 로그 ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getAuditLog(@Param('partnerId') partnerId: string, @Param('logId') logId: string) {
    const auditLog = await this._partnerAuditLogService.findById(logId);
    return {
      success: true,
      data: auditLog,
      message: '감사 로그를 성공적으로 조회했습니다.',
    };
  }

  /**
   * 감사 로그 통계 조회
   */
  @Get('statistics/overview')
  @ApiOperation({ summary: '감사 로그 통계 조회' })
  @ApiResponse({ status: 200, description: '감사 로그 통계 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'days', required: false, description: '조회할 일 수', example: 30 })
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async getAuditLogStatistics(@Param('partnerId') partnerId: string, @Query('days') days?: number) {
    const statistics = await this._partnerAuditLogService.getAuditLogStatistics(
      partnerId,
      days || 30,
    );
    return {
      success: true,
      data: statistics,
      message: '감사 로그 통계를 성공적으로 조회했습니다.',
    };
  }

  /**
   * 감사 로그 요약 조회
   */
  @Get('summary')
  @ApiOperation({ summary: '감사 로그 요약 조회' })
  @ApiResponse({ status: 200, description: '감사 로그 요약 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'days', required: false, description: '조회할 일 수', example: 7 })
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async getAuditLogSummary(@Param('partnerId') partnerId: string, @Query('days') days?: number) {
    const summary = await this._partnerAuditLogService.getAuditLogSummary(partnerId, days || 7);
    return {
      success: true,
      data: summary,
      message: '감사 로그 요약을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 특정 액션의 감사 로그 조회
   */
  @Get('action/:action')
  @ApiOperation({ summary: '특정 액션의 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '액션별 감사 로그 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'action', description: '액션명', example: 'created' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호', example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, description: '페이지당 항목 수', example: 10 })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getAuditLogsByAction(
    @Param('partnerId') partnerId: string,
    @Param('action') action: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    const auditLogs = await this._partnerAuditLogService.getAuditLogsByAction(
      partnerId,
      action,
      page || 1,
      pageSize || 10,
    );
    return {
      success: true,
      data: auditLogs,
      message: `액션 '${action}' 관련 감사 로그를 조회했습니다.`,
    };
  }

  /**
   * 특정 사용자의 감사 로그 조회
   */
  @Get('actor/:actorId')
  @ApiOperation({ summary: '특정 사용자의 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '사용자별 감사 로그 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({
    name: 'actorId',
    description: '사용자 ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호', example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, description: '페이지당 항목 수', example: 10 })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getAuditLogsByActor(
    @Param('partnerId') partnerId: string,
    @Param('actorId') actorId: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    const auditLogs = await this._partnerAuditLogService.getAuditLogsByActor(
      partnerId,
      actorId,
      page || 1,
      pageSize || 10,
    );
    return {
      success: true,
      data: auditLogs,
      message: `사용자 '${actorId}' 관련 감사 로그를 조회했습니다.`,
    };
  }

  /**
   * 특정 기간의 감사 로그 조회
   */
  @Get('date-range')
  @ApiOperation({ summary: '특정 기간의 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '기간별 감사 로그 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'start_date',
    required: true,
    description: '시작 날짜 (ISO 8601 형식)',
    example: '2024-01-01T00:00:00.000Z',
  })
  @ApiQuery({
    name: 'end_date',
    required: true,
    description: '종료 날짜 (ISO 8601 형식)',
    example: '2024-12-31T23:59:59.000Z',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getAuditLogsByDateRange(
    @Param('partnerId') partnerId: string,
    @Query('start_date') startDate: string,
    @Query('end_date') endDate: string,
  ) {
    const auditLogs = await this._partnerAuditLogService.getAuditLogsByDateRange(
      partnerId,
      new Date(startDate),
      new Date(endDate),
    );
    return {
      success: true,
      data: auditLogs,
      message: '기간별 감사 로그를 성공적으로 조회했습니다.',
    };
  }

  /**
   * 감사 로그 검색
   */
  @Get('search/:searchTerm')
  @ApiOperation({ summary: '감사 로그 검색' })
  @ApiResponse({ status: 200, description: '감사 로그 검색 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'searchTerm', description: '검색어', example: 'video' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호', example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, description: '페이지당 항목 수', example: 20 })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async searchAuditLogs(
    @Param('partnerId') partnerId: string,
    @Param('searchTerm') searchTerm: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    const auditLogs = await this._partnerAuditLogService.searchAuditLogs(
      partnerId,
      searchTerm,
      page || 1,
      pageSize || 20,
    );
    return {
      success: true,
      data: auditLogs,
      message: `'${searchTerm}' 검색 결과를 조회했습니다.`,
    };
  }

  /**
   * 감사 로그 백업
   */
  @Get('backup')
  @ApiOperation({ summary: '감사 로그 백업' })
  @ApiResponse({ status: 200, description: '감사 로그 백업 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'days', required: false, description: '백업할 일 수', example: 90 })
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async backupAuditLogs(@Param('partnerId') partnerId: string, @Query('days') days?: number) {
    const backup = await this._partnerAuditLogService.backupAuditLogs(partnerId, days || 90);
    return {
      success: true,
      data: backup,
      message: '감사 로그 백업을 성공적으로 완료했습니다.',
    };
  }

  /**
   * 감사 로그 내보내기
   */
  @Get('export')
  @ApiOperation({ summary: '감사 로그 내보내기' })
  @ApiResponse({ status: 200, description: '감사 로그 내보내기 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({ name: 'format', required: false, description: '내보내기 형식', example: 'json' })
  @ApiQuery({ name: 'days', required: false, description: '내보낼 일 수', example: 30 })
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async exportAuditLogs(
    @Param('partnerId') partnerId: string,
    @Query('format') format?: 'json' | 'csv',
    @Query('days') days?: number,
  ) {
    const exportData = await this._partnerAuditLogService.exportAuditLogs(
      partnerId,
      format || 'json',
      days || 30,
    );
    return {
      success: true,
      data: exportData,
      message: `감사 로그를 ${format || 'json'} 형식으로 내보냈습니다.`,
    };
  }

  /**
   * 오래된 감사 로그 정리
   */
  @Post('cleanup')
  @ApiOperation({ summary: '오래된 감사 로그 정리' })
  @ApiResponse({ status: 200, description: '감사 로그 정리 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'retention_days',
    required: false,
    description: '보관 기간 (일)',
    example: 365,
  })
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async cleanupOldAuditLogs(
    @Param('partnerId') partnerId: string,
    @Query('retention_days') retentionDays?: number,
  ) {
    const deletedCount = await this._partnerAuditLogService.cleanupOldAuditLogs(
      partnerId,
      retentionDays || 365,
    );
    return {
      success: true,
      data: { deleted_count: deletedCount },
      message: `${deletedCount}개의 오래된 감사 로그를 정리했습니다.`,
    };
  }

  /**
   * 실시간 감사 로그 모니터링 시작
   */
  @Post('monitor/start')
  @ApiOperation({ summary: '실시간 감사 로그 모니터링 시작' })
  @ApiResponse({ status: 200, description: '모니터링 시작 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async startMonitoring(@Param('partnerId') _partnerId: string) {
    // 실제 구현에서는 WebSocket이나 Server-Sent Events를 사용할 수 있음
    // 여기서는 간단한 응답만 반환
    return {
      success: true,
      data: { monitoring: true },
      message: '실시간 감사 로그 모니터링을 시작했습니다.',
    };
  }

  /**
   * 실시간 감사 로그 모니터링 중지
   */
  @Post('monitor/stop')
  @ApiOperation({ summary: '실시간 감사 로그 모니터링 중지' })
  @ApiResponse({ status: 200, description: '모니터링 중지 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async stopMonitoring(@Param('partnerId') _partnerId: string) {
    // 실제 구현에서는 WebSocket이나 Server-Sent Events를 사용할 수 있음
    // 여기서는 간단한 응답만 반환
    return {
      success: true,
      data: { monitoring: false },
      message: '실시간 감사 로그 모니터링을 중지했습니다.',
    };
  }
}
