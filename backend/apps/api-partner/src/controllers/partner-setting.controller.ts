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
import { PartnerSettingService } from '../services/partner-setting.service';
import {
  SetPartnerSettingDto,
  GetPartnerSettingsDto,
  DeletePartnerSettingDto,
  PartnerSettingResponseDto,
} from '../dto/partner-setting.dto';

// Common Libraries (경로 문제로 임시 비활성화)
// import { JwtAuthGuard } from '@libs/common/guards';
// import { RateLimit } from '@libs/common/decorators';

/**
 * Partner Setting Controller
 *
 * @description
 * - 파트너 설정 관리 HTTP API 컨트롤러
 * - 파트너별 개별 설정값 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 컨트롤러 구조
 */
@ApiTags('Partner Settings')
@Controller('api/v1/partners/:partnerId/settings')
// @UseGuards(JwtAuthGuard)  // 경로 문제로 임시 비활성화
// @ApiBearerAuth()
export class PartnerSettingController {
  constructor(private readonly partnerSettingService: PartnerSettingService) {}

  /**
   * 파트너 설정 생성/수정
   */
  @Post()
  @ApiOperation({ summary: '파트너 설정 생성/수정' })
  @ApiResponse({ status: 201, description: '설정이 성공적으로 저장됨' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async setSetting(
    @Param('partnerId') partnerId: string,
    @Body() setPartnerSettingDto: Omit<SetPartnerSettingDto, 'partner_id'>,
  ) {
    const setting = await this.partnerSettingService.setSetting({
      ...setPartnerSettingDto,
      partner_id: partnerId,
    });
    return {
      success: true,
      data: setting,
      message: '설정이 성공적으로 저장되었습니다.',
    };
  }

  /**
   * 파트너 설정 목록 조회
   */
  @Get()
  @ApiOperation({ summary: '파트너 설정 목록 조회' })
  @ApiResponse({ status: 200, description: '설정 목록 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getSettings(@Param('partnerId') partnerId: string) {
    const settings = await this.partnerSettingService.getSettings({
      partner_id: partnerId,
    });
    return {
      success: true,
      data: settings,
      message: '설정 목록을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 특정 설정 조회
   */
  @Get(':settingKey')
  @ApiOperation({ summary: '특정 설정 조회' })
  @ApiResponse({ status: 200, description: '설정 조회 성공' })
  @ApiResponse({ status: 404, description: '설정을 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'settingKey', description: '설정 키', example: 'max_video_duration_minutes' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getSetting(@Param('partnerId') partnerId: string, @Param('settingKey') settingKey: string) {
    const setting = await this.partnerSettingService.getSetting(partnerId, settingKey);
    return {
      success: true,
      data: setting,
      message: '설정을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 파트너 설정 삭제
   */
  @Delete(':settingKey')
  @ApiOperation({ summary: '파트너 설정 삭제' })
  @ApiResponse({ status: 200, description: '설정 삭제 성공' })
  @ApiResponse({ status: 404, description: '설정을 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'settingKey', description: '설정 키', example: 'max_video_duration_minutes' })
  // @RateLimit({ ttl: 60, limit: 20 })  // 경로 문제로 임시 비활성화
  async deleteSetting(
    @Param('partnerId') partnerId: string,
    @Param('settingKey') settingKey: string,
  ) {
    await this.partnerSettingService.deleteSetting({
      partner_id: partnerId,
      setting_key: settingKey,
    });
    return {
      success: true,
      data: null,
      message: '설정을 성공적으로 삭제했습니다.',
    };
  }

  /**
   * 여러 설정을 한 번에 설정
   */
  @Post('batch')
  @ApiOperation({ summary: '여러 설정을 한 번에 설정' })
  @ApiResponse({ status: 201, description: '설정들이 성공적으로 저장됨' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async setMultipleSettings(
    @Param('partnerId') partnerId: string,
    @Body() body: { settings: Record<string, any> },
  ) {
    const settings = await this.partnerSettingService.setMultipleSettings(partnerId, body.settings);
    return {
      success: true,
      data: settings,
      message: '설정들이 성공적으로 저장되었습니다.',
    };
  }

  /**
   * 설정 값을 문자열로 조회
   */
  @Get(':settingKey/as-string')
  @ApiOperation({ summary: '설정 값을 문자열로 조회' })
  @ApiResponse({ status: 200, description: '설정 값 조회 성공' })
  @ApiResponse({ status: 404, description: '설정을 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'settingKey', description: '설정 키', example: 'max_video_duration_minutes' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getSettingAsString(
    @Param('partnerId') partnerId: string,
    @Param('settingKey') settingKey: string,
  ) {
    const value = await this.partnerSettingService.getSettingAsString(partnerId, settingKey);
    return {
      success: true,
      data: { value },
      message: '설정 값을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 설정 값을 숫자로 조회
   */
  @Get(':settingKey/as-number')
  @ApiOperation({ summary: '설정 값을 숫자로 조회' })
  @ApiResponse({ status: 200, description: '설정 값 조회 성공' })
  @ApiResponse({ status: 404, description: '설정을 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'settingKey', description: '설정 키', example: 'max_video_duration_minutes' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getSettingAsNumber(
    @Param('partnerId') partnerId: string,
    @Param('settingKey') settingKey: string,
  ) {
    const value = await this.partnerSettingService.getSettingAsNumber(partnerId, settingKey);
    return {
      success: true,
      data: { value },
      message: '설정 값을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 설정 값을 불린으로 조회
   */
  @Get(':settingKey/as-boolean')
  @ApiOperation({ summary: '설정 값을 불린으로 조회' })
  @ApiResponse({ status: 200, description: '설정 값 조회 성공' })
  @ApiResponse({ status: 404, description: '설정을 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'settingKey', description: '설정 키', example: 'auto_thumbnail_generation' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getSettingAsBoolean(
    @Param('partnerId') partnerId: string,
    @Param('settingKey') settingKey: string,
  ) {
    const value = await this.partnerSettingService.getSettingAsBoolean(partnerId, settingKey);
    return {
      success: true,
      data: { value },
      message: '설정 값을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 설정 값을 객체로 조회
   */
  @Get(':settingKey/as-object')
  @ApiOperation({ summary: '설정 값을 객체로 조회' })
  @ApiResponse({ status: 200, description: '설정 값 조회 성공' })
  @ApiResponse({ status: 404, description: '설정을 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'settingKey', description: '설정 키', example: 'allowed_formats' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getSettingAsObject(
    @Param('partnerId') partnerId: string,
    @Param('settingKey') settingKey: string,
  ) {
    const value = await this.partnerSettingService.getSettingAsObject(partnerId, settingKey);
    return {
      success: true,
      data: { value },
      message: '설정 값을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 기본 설정값으로 초기화
   */
  @Post('initialize-defaults')
  @ApiOperation({ summary: '기본 설정값으로 초기화' })
  @ApiResponse({ status: 201, description: '기본 설정이 성공적으로 초기화됨' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async initializeDefaultSettings(@Param('partnerId') partnerId: string) {
    const settings = await this.partnerSettingService.initializeDefaultSettings(partnerId);
    return {
      success: true,
      data: settings,
      message: '기본 설정이 성공적으로 초기화되었습니다.',
    };
  }

  /**
   * 설정 통계 조회
   */
  @Get('statistics/overview')
  @ApiOperation({ summary: '설정 통계 조회' })
  @ApiResponse({ status: 200, description: '설정 통계 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async getSettingStatistics(@Param('partnerId') partnerId: string) {
    const statistics = await this.partnerSettingService.getSettingStatistics(partnerId);
    return {
      success: true,
      data: statistics,
      message: '설정 통계를 성공적으로 조회했습니다.',
    };
  }

  /**
   * 설정 백업
   */
  @Get('backup')
  @ApiOperation({ summary: '설정 백업' })
  @ApiResponse({ status: 200, description: '설정 백업 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async backupSettings(@Param('partnerId') partnerId: string) {
    const backup = await this.partnerSettingService.backupSettings(partnerId);
    return {
      success: true,
      data: backup,
      message: '설정 백업을 성공적으로 완료했습니다.',
    };
  }

  /**
   * 설정 복원
   */
  @Post('restore')
  @ApiOperation({ summary: '설정 복원' })
  @ApiResponse({ status: 201, description: '설정 복원 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async restoreSettings(
    @Param('partnerId') partnerId: string,
    @Body() body: { backup: Record<string, any> },
  ) {
    const settings = await this.partnerSettingService.restoreSettings(partnerId, body.backup);
    return {
      success: true,
      data: settings,
      message: '설정 복원을 성공적으로 완료했습니다.',
    };
  }
}
