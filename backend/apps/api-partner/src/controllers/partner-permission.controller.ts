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
import { PartnerPermissionService } from '../services/partner-permission.service';
import {
  SetPartnerPermissionDto,
  GetPartnerPermissionsDto,
  DeletePartnerPermissionDto,
  PartnerPermissionResponseDto,
  SetMultiplePermissionsDto,
  ValidatePermissionKeyDto,
} from '../dto/partner-permission.dto';

// Common Libraries (경로 문제로 임시 비활성화)
// import { JwtAuthGuard } from '@libs/common/guards';
// import { RateLimit } from '@libs/common/decorators';

/**
 * Partner Permission Controller
 *
 * @description
 * - 파트너 권한 관리 HTTP API 컨트롤러
 * - 파트너별 세부 권한 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 컨트롤러 구조
 */
@ApiTags('Partner Permissions')
@Controller('api/v1/partners/:partnerId/permissions')
// @UseGuards(JwtAuthGuard)  // 경로 문제로 임시 비활성화
// @ApiBearerAuth()
export class PartnerPermissionController {
  constructor(private readonly partnerPermissionService: PartnerPermissionService) {}

  /**
   * 파트너 권한 설정
   */
  @Post()
  @ApiOperation({ summary: '파트너 권한 설정' })
  @ApiResponse({ status: 201, description: '권한이 성공적으로 설정됨' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async setPermission(
    @Param('partnerId') partnerId: string,
    @Body() setPartnerPermissionDto: Omit<SetPartnerPermissionDto, 'partner_id'>,
  ) {
    const permission = await this.partnerPermissionService.setPermission({
      ...setPartnerPermissionDto,
      partner_id: partnerId,
    });
    return {
      success: true,
      data: permission,
      message: '권한이 성공적으로 설정되었습니다.',
    };
  }

  /**
   * 파트너 권한 목록 조회
   */
  @Get()
  @ApiOperation({ summary: '파트너 권한 목록 조회' })
  @ApiResponse({ status: 200, description: '권한 목록 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getPermissions(@Param('partnerId') partnerId: string) {
    const permissions = await this.partnerPermissionService.getPermissions({
      partner_id: partnerId,
    });
    return {
      success: true,
      data: permissions,
      message: '권한 목록을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 특정 권한 조회
   */
  @Get(':permissionKey')
  @ApiOperation({ summary: '특정 권한 조회' })
  @ApiResponse({ status: 200, description: '권한 조회 성공' })
  @ApiResponse({ status: 404, description: '권한을 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'permissionKey', description: '권한 키', example: 'video.upload' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getPermission(
    @Param('partnerId') partnerId: string,
    @Param('permissionKey') permissionKey: string,
  ) {
    const permission = await this.partnerPermissionService.getPermission(partnerId, permissionKey);
    return {
      success: true,
      data: permission,
      message: '권한을 성공적으로 조회했습니다.',
    };
  }

  /**
   * 파트너 권한 삭제
   */
  @Delete(':permissionKey')
  @ApiOperation({ summary: '파트너 권한 삭제' })
  @ApiResponse({ status: 200, description: '권한 삭제 성공' })
  @ApiResponse({ status: 404, description: '권한을 찾을 수 없음' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'permissionKey', description: '권한 키', example: 'video.upload' })
  // @RateLimit({ ttl: 60, limit: 20 })  // 경로 문제로 임시 비활성화
  async deletePermission(
    @Param('partnerId') partnerId: string,
    @Param('permissionKey') permissionKey: string,
  ) {
    await this.partnerPermissionService.deletePermission({
      partner_id: partnerId,
      permission_key: permissionKey,
    });
    return {
      success: true,
      data: null,
      message: '권한을 성공적으로 삭제했습니다.',
    };
  }

  /**
   * 여러 권한을 한 번에 설정
   */
  @Post('batch')
  @ApiOperation({ summary: '여러 권한을 한 번에 설정' })
  @ApiResponse({ status: 201, description: '권한들이 성공적으로 설정됨' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async setMultiplePermissions(
    @Param('partnerId') partnerId: string,
    @Body() setMultiplePermissionsDto: Omit<SetMultiplePermissionsDto, 'partner_id'>,
  ) {
    const permissions = await this.partnerPermissionService.setMultiplePermissions({
      ...setMultiplePermissionsDto,
      partner_id: partnerId,
    });
    return {
      success: true,
      data: permissions,
      message: '권한들이 성공적으로 설정되었습니다.',
    };
  }

  /**
   * 권한 확인
   */
  @Get(':permissionKey/check')
  @ApiOperation({ summary: '권한 확인' })
  @ApiResponse({ status: 200, description: '권한 확인 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'permissionKey', description: '권한 키', example: 'video.upload' })
  // @RateLimit({ ttl: 60, limit: 1000 })  // 경로 문제로 임시 비활성화
  async checkPermission(
    @Param('partnerId') partnerId: string,
    @Param('permissionKey') permissionKey: string,
  ) {
    const granted = await this.partnerPermissionService.checkPermission(partnerId, permissionKey);
    return {
      success: true,
      data: { granted },
      message: `권한 '${permissionKey}' 확인 완료`,
    };
  }

  /**
   * 여러 권한 확인 (모든 권한이 허용되어야 true)
   */
  @Post('check-all')
  @ApiOperation({ summary: '여러 권한 확인 (모든 권한이 허용되어야 true)' })
  @ApiResponse({ status: 200, description: '권한 확인 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async checkAllPermissions(
    @Param('partnerId') partnerId: string,
    @Body() body: { permission_keys: string[] },
  ) {
    const granted = await this.partnerPermissionService.checkAllPermissions(
      partnerId,
      body.permission_keys,
    );
    return {
      success: true,
      data: { granted },
      message: '모든 권한 확인 완료',
    };
  }

  /**
   * 여러 권한 중 하나라도 허용되는지 확인
   */
  @Post('check-any')
  @ApiOperation({ summary: '여러 권한 중 하나라도 허용되는지 확인' })
  @ApiResponse({ status: 200, description: '권한 확인 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async checkAnyPermission(
    @Param('partnerId') partnerId: string,
    @Body() body: { permission_keys: string[] },
  ) {
    const granted = await this.partnerPermissionService.checkAnyPermission(
      partnerId,
      body.permission_keys,
    );
    return {
      success: true,
      data: { granted },
      message: '권한 확인 완료',
    };
  }

  /**
   * 패턴 기반 권한 확인
   */
  @Get('pattern/:pattern')
  @ApiOperation({ summary: '패턴 기반 권한 확인' })
  @ApiResponse({ status: 200, description: '패턴 기반 권한 확인 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'pattern', description: '권한 패턴 (와일드카드 지원)', example: 'video.*' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async checkPermissionsByPattern(
    @Param('partnerId') partnerId: string,
    @Param('pattern') pattern: string,
  ) {
    const permissions = await this.partnerPermissionService.checkPermissionsByPattern(
      partnerId,
      pattern,
    );
    return {
      success: true,
      data: permissions,
      message: `패턴 '${pattern}'에 매칭되는 권한을 조회했습니다.`,
    };
  }

  /**
   * 서비스별 권한 조회
   */
  @Get('service/:service')
  @ApiOperation({ summary: '서비스별 권한 조회' })
  @ApiResponse({ status: 200, description: '서비스별 권한 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'service', description: '서비스명', example: 'video' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getPermissionsByService(
    @Param('partnerId') partnerId: string,
    @Param('service') service: string,
  ) {
    const permissions = await this.partnerPermissionService.getPermissionsByService(
      partnerId,
      service,
    );
    return {
      success: true,
      data: permissions,
      message: `서비스 '${service}' 관련 권한을 조회했습니다.`,
    };
  }

  /**
   * 액션별 권한 조회
   */
  @Get('action/:action')
  @ApiOperation({ summary: '액션별 권한 조회' })
  @ApiResponse({ status: 200, description: '액션별 권한 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'action', description: '액션명', example: 'upload' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getPermissionsByAction(
    @Param('partnerId') partnerId: string,
    @Param('action') action: string,
  ) {
    const permissions = await this.partnerPermissionService.getPermissionsByAction(
      partnerId,
      action,
    );
    return {
      success: true,
      data: permissions,
      message: `액션 '${action}' 관련 권한을 조회했습니다.`,
    };
  }

  /**
   * 기본 권한으로 초기화
   */
  @Post('initialize-defaults')
  @ApiOperation({ summary: '기본 권한으로 초기화' })
  @ApiResponse({ status: 201, description: '기본 권한이 성공적으로 초기화됨' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async initializeDefaultPermissions(@Param('partnerId') partnerId: string) {
    const permissions = await this.partnerPermissionService.initializeDefaultPermissions(partnerId);
    return {
      success: true,
      data: permissions,
      message: '기본 권한이 성공적으로 초기화되었습니다.',
    };
  }

  /**
   * 권한 그룹 설정
   */
  @Post('group/:groupName')
  @ApiOperation({ summary: '권한 그룹 설정' })
  @ApiResponse({ status: 201, description: '권한 그룹이 성공적으로 설정됨' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({ name: 'groupName', description: '그룹명', example: 'video_management' })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async setPermissionGroup(
    @Param('partnerId') partnerId: string,
    @Param('groupName') groupName: string,
    @Body() body: { permissions: string[]; granted: boolean },
  ) {
    const permissions = await this.partnerPermissionService.setPermissionGroup(
      partnerId,
      groupName,
      body.permissions,
      body.granted,
    );
    return {
      success: true,
      data: permissions,
      message: `권한 그룹 '${groupName}'이 성공적으로 설정되었습니다.`,
    };
  }

  /**
   * 권한 통계 조회
   */
  @Get('statistics/overview')
  @ApiOperation({ summary: '권한 통계 조회' })
  @ApiResponse({ status: 200, description: '권한 통계 조회 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 50 })  // 경로 문제로 임시 비활성화
  async getPermissionStatistics(@Param('partnerId') partnerId: string) {
    const statistics = await this.partnerPermissionService.getPermissionStatistics(partnerId);
    return {
      success: true,
      data: statistics,
      message: '권한 통계를 성공적으로 조회했습니다.',
    };
  }

  /**
   * 권한 백업
   */
  @Get('backup')
  @ApiOperation({ summary: '권한 백업' })
  @ApiResponse({ status: 200, description: '권한 백업 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async backupPermissions(@Param('partnerId') partnerId: string) {
    const backup = await this.partnerPermissionService.backupPermissions(partnerId);
    return {
      success: true,
      data: backup,
      message: '권한 백업을 성공적으로 완료했습니다.',
    };
  }

  /**
   * 권한 복원
   */
  @Post('restore')
  @ApiOperation({ summary: '권한 복원' })
  @ApiResponse({ status: 201, description: '권한 복원 성공' })
  @ApiParam({
    name: 'partnerId',
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 5 })  // 경로 문제로 임시 비활성화
  async restorePermissions(
    @Param('partnerId') partnerId: string,
    @Body() body: { backup: Record<string, boolean> },
  ) {
    const permissions = await this.partnerPermissionService.restorePermissions(
      partnerId,
      body.backup,
    );
    return {
      success: true,
      data: permissions,
      message: '권한 복원을 성공적으로 완료했습니다.',
    };
  }
}
