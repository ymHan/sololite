import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { PartnerService } from '../services/partner.service';
import { PartnerSettingService } from '../services/partner-setting.service';
import { PartnerPermissionService } from '../services/partner-permission.service';
import { PartnerUsageService } from '../services/partner-usage.service';
import { PartnerAuditLogService } from '../services/partner-audit-log.service';

// Generated gRPC Types
import {
  CreatePartnerRequest,
  CreatePartnerResponse,
  GetPartnerRequest,
  GetPartnerResponse,
  ListPartnersRequest,
  ListPartnersResponse,
  UpdatePartnerRequest,
  UpdatePartnerResponse,
  DeletePartnerRequest,
  DeletePartnerResponse,
  ValidateApiKeyRequest,
  ValidateApiKeyResponse,
  RegenerateApiKeyRequest,
  RegenerateApiKeyResponse,
  SetPartnerSettingRequest,
  SetPartnerSettingResponse,
  GetPartnerSettingsRequest,
  GetPartnerSettingsResponse,
  SetPartnerPermissionRequest,
  SetPartnerPermissionResponse,
  GetPartnerPermissionsRequest,
  GetPartnerPermissionsResponse,
  IncrementPartnerUsageRequest,
  IncrementPartnerUsageResponse,
  GetPartnerUsageRequest,
  GetPartnerUsageResponse,
  GetPartnerAuditLogsRequest,
  GetPartnerAuditLogsResponse,
} from '@libs/generated/partner-service/partner.pb';

/**
 * Partner gRPC Controller
 *
 * @description
 * - 파트너 서비스 gRPC API 컨트롤러
 * - 내부 서비스 간 통신을 위한 gRPC 메서드 제공
 * - 완전한 MSA 아키텍처를 위한 독립적인 gRPC 컨트롤러 구조
 */
@Controller()
export class PartnerGrpcController {
  constructor(
    private readonly _partnerService: PartnerService,
    private readonly _partnerSettingService: PartnerSettingService,
    private readonly _partnerPermissionService: PartnerPermissionService,
    private readonly _partnerUsageService: PartnerUsageService,
    private readonly _partnerAuditLogService: PartnerAuditLogService,
  ) {}

  // =====================================================================
  // 파트너 기본 관리 gRPC 메서드
  // =====================================================================

  @GrpcMethod('PartnerService', 'CreatePartner')
  async createPartner(data: CreatePartnerRequest): Promise<CreatePartnerResponse> {
    try {
      const partner = await this._partnerService.create({
        name: data.name,
        api_key_expires_at: data.apiKeyExpiresAt
          ? new Date(data.apiKeyExpiresAt.seconds * 1000).toISOString()
          : undefined,
        is_active: data.isActive,
        created_by: data.createdBy,
      });

      return {
        success: true,
        message: '파트너가 성공적으로 생성되었습니다.',
        data: {
          id: partner.id,
          name: partner.name,
          apiKey: partner.api_key,
          apiKeyExpiresAt: partner.api_key_expires_at
            ? {
                seconds: Math.floor(partner.api_key_expires_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
          isActive: partner.is_active,
          createdBy: partner.created_by || '',
          updatedBy: partner.updated_by || '',
          createdAt: {
            seconds: Math.floor(partner.created_at.getTime() / 1000),
            nanos: 0,
          },
          updatedAt: {
            seconds: Math.floor(partner.updated_at.getTime() / 1000),
            nanos: 0,
          },
          deletedAt: partner.deleted_at
            ? {
                seconds: Math.floor(partner.deleted_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '파트너 생성 중 오류가 발생했습니다.',
        data: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'GetPartner')
  async getPartner(data: GetPartnerRequest): Promise<GetPartnerResponse> {
    try {
      const partner = await this._partnerService.findById(data.id);

      return {
        success: true,
        message: '파트너 정보를 성공적으로 조회했습니다.',
        data: {
          id: partner.id,
          name: partner.name,
          apiKey: partner.api_key,
          apiKeyExpiresAt: partner.api_key_expires_at
            ? {
                seconds: Math.floor(partner.api_key_expires_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
          isActive: partner.is_active,
          createdBy: partner.created_by || '',
          updatedBy: partner.updated_by || '',
          createdAt: {
            seconds: Math.floor(partner.created_at.getTime() / 1000),
            nanos: 0,
          },
          updatedAt: {
            seconds: Math.floor(partner.updated_at.getTime() / 1000),
            nanos: 0,
          },
          deletedAt: partner.deleted_at
            ? {
                seconds: Math.floor(partner.deleted_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '파트너 조회 중 오류가 발생했습니다.',
        data: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'ListPartners')
  async listPartners(data: ListPartnersRequest): Promise<ListPartnersResponse> {
    try {
      const result = await this._partnerService.findAll({
        page: data.page || 1,
        limit: data.limit || 20,
        search: data.search,
        is_active: data.isActive,
        sort_by: data.sortBy || 'created_at',
        sort_order: (data.sortOrder as 'asc' | 'desc') || 'desc',
      });

      const partners = result.data.map((partner: any) => ({
        id: partner.id,
        name: partner.name,
        apiKey: partner.api_key,
        apiKeyExpiresAt: partner.api_key_expires_at
          ? {
              seconds: Math.floor(partner.api_key_expires_at.getTime() / 1000),
              nanos: 0,
            }
          : undefined,
        isActive: partner.is_active,
        createdBy: partner.created_by || '',
        updatedBy: partner.updated_by || '',
        createdAt: {
          seconds: Math.floor(partner.created_at.getTime() / 1000),
          nanos: 0,
        },
        updatedAt: {
          seconds: Math.floor(partner.updated_at.getTime() / 1000),
          nanos: 0,
        },
        deletedAt: partner.deleted_at
          ? {
              seconds: Math.floor(partner.deleted_at.getTime() / 1000),
              nanos: 0,
            }
          : undefined,
      }));

      return {
        success: true,
        message: '파트너 목록을 성공적으로 조회했습니다.',
        data: partners,
        total: result.total,
        page: result.page,
        limit: result.limit,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '파트너 목록 조회 중 오류가 발생했습니다.',
        data: [],
        total: 0,
        page: 0,
        limit: 0,
      };
    }
  }

  @GrpcMethod('PartnerService', 'UpdatePartner')
  async updatePartner(data: UpdatePartnerRequest): Promise<UpdatePartnerResponse> {
    try {
      const partner = await this._partnerService.update(data.id, {
        name: data.name,
        api_key_expires_at: data.apiKeyExpiresAt
          ? new Date(data.apiKeyExpiresAt.seconds * 1000).toISOString()
          : undefined,
        is_active: data.isActive,
        updated_by: data.updatedBy,
      });

      return {
        success: true,
        message: '파트너 정보를 성공적으로 수정했습니다.',
        data: {
          id: partner.id,
          name: partner.name,
          apiKey: partner.api_key,
          apiKeyExpiresAt: partner.api_key_expires_at
            ? {
                seconds: Math.floor(partner.api_key_expires_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
          isActive: partner.is_active,
          createdBy: partner.created_by || '',
          updatedBy: partner.updated_by || '',
          createdAt: {
            seconds: Math.floor(partner.created_at.getTime() / 1000),
            nanos: 0,
          },
          updatedAt: {
            seconds: Math.floor(partner.updated_at.getTime() / 1000),
            nanos: 0,
          },
          deletedAt: partner.deleted_at
            ? {
                seconds: Math.floor(partner.deleted_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '파트너 수정 중 오류가 발생했습니다.',
        data: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'DeletePartner')
  async deletePartner(data: DeletePartnerRequest): Promise<DeletePartnerResponse> {
    try {
      await this._partnerService.remove(data.id, {
        deleted_by: data.deletedBy,
      });

      return {
        success: true,
        message: '파트너를 성공적으로 삭제했습니다.',
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '파트너 삭제 중 오류가 발생했습니다.',
      };
    }
  }

  // =====================================================================
  // API Key 관리 gRPC 메서드
  // =====================================================================

  @GrpcMethod('PartnerService', 'ValidateApiKey')
  async validateApiKey(data: ValidateApiKeyRequest): Promise<ValidateApiKeyResponse> {
    try {
      const partner = await this._partnerService.validateApiKey(data.apiKey);

      return {
        success: true,
        message: 'API Key가 유효합니다.',
        data: {
          id: partner.id,
          name: partner.name,
          apiKey: partner.api_key,
          apiKeyExpiresAt: partner.api_key_expires_at
            ? {
                seconds: Math.floor(partner.api_key_expires_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
          isActive: partner.is_active,
          createdBy: partner.created_by || '',
          updatedBy: partner.updated_by || '',
          createdAt: {
            seconds: Math.floor(partner.created_at.getTime() / 1000),
            nanos: 0,
          },
          updatedAt: {
            seconds: Math.floor(partner.updated_at.getTime() / 1000),
            nanos: 0,
          },
          deletedAt: partner.deleted_at
            ? {
                seconds: Math.floor(partner.deleted_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'API Key 검증 중 오류가 발생했습니다.',
        data: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'RegenerateApiKey')
  async regenerateApiKey(data: RegenerateApiKeyRequest): Promise<RegenerateApiKeyResponse> {
    try {
      const expiresAt = data.expiresAt ? new Date(data.expiresAt.seconds * 1000) : undefined;
      const newApiKey = await this._partnerService.regenerateApiKey(
        data.partnerId,
        expiresAt,
        data.updatedBy,
      );

      return {
        success: true,
        message: 'API Key가 성공적으로 재생성되었습니다.',
        newApiKey,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'API Key 재생성 중 오류가 발생했습니다.',
        newApiKey: '',
      };
    }
  }

  // =====================================================================
  // 설정 관리 gRPC 메서드
  // =====================================================================

  @GrpcMethod('PartnerService', 'SetPartnerSetting')
  async setPartnerSetting(data: SetPartnerSettingRequest): Promise<SetPartnerSettingResponse> {
    try {
      const setting = await this._partnerSettingService.setSetting({
        partner_id: data.partnerId,
        setting_key: data.settingKey,
        setting_value: data.settingValue,
      });

      return {
        success: true,
        message: '설정이 성공적으로 저장되었습니다.',
        data: {
          id: setting.id,
          partnerId: setting.partner_id,
          settingKey: setting.setting_key,
          settingValue: setting.setting_value,
          createdAt: {
            seconds: Math.floor(setting.created_at.getTime() / 1000),
            nanos: 0,
          },
          updatedAt: {
            seconds: Math.floor(setting.updated_at.getTime() / 1000),
            nanos: 0,
          },
          deletedAt: setting.deleted_at
            ? {
                seconds: Math.floor(setting.deleted_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '설정 저장 중 오류가 발생했습니다.',
        data: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'GetPartnerSettings')
  async getPartnerSettings(data: GetPartnerSettingsRequest): Promise<GetPartnerSettingsResponse> {
    try {
      const settings = await this._partnerSettingService.getSettings({
        partner_id: data.partnerId,
      });

      const settingsData = settings.map((setting: any) => ({
        id: setting.id,
        partnerId: setting.partner_id,
        settingKey: setting.setting_key,
        settingValue: setting.setting_value,
        createdAt: {
          seconds: Math.floor(setting.created_at.getTime() / 1000),
          nanos: 0,
        },
        updatedAt: {
          seconds: Math.floor(setting.updated_at.getTime() / 1000),
          nanos: 0,
        },
        deletedAt: setting.deleted_at
          ? {
              seconds: Math.floor(setting.deleted_at.getTime() / 1000),
              nanos: 0,
            }
          : undefined,
      }));

      return {
        success: true,
        message: '설정 목록을 성공적으로 조회했습니다.',
        data: settingsData,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '설정 조회 중 오류가 발생했습니다.',
        data: [],
      };
    }
  }

  // =====================================================================
  // 권한 관리 gRPC 메서드
  // =====================================================================

  @GrpcMethod('PartnerService', 'SetPartnerPermission')
  async setPartnerPermission(
    data: SetPartnerPermissionRequest,
  ): Promise<SetPartnerPermissionResponse> {
    try {
      const permission = await this._partnerPermissionService.setPermission({
        partner_id: data.partnerId,
        permission_key: data.permissionKey,
        is_granted: data.isGranted,
      });

      return {
        success: true,
        message: '권한이 성공적으로 설정되었습니다.',
        data: {
          id: permission.id,
          partnerId: permission.partner_id,
          permissionKey: permission.permission_key,
          isGranted: permission.is_granted,
          createdAt: {
            seconds: Math.floor(permission.created_at.getTime() / 1000),
            nanos: 0,
          },
          updatedAt: {
            seconds: Math.floor(permission.updated_at.getTime() / 1000),
            nanos: 0,
          },
          deletedAt: permission.deleted_at
            ? {
                seconds: Math.floor(permission.deleted_at.getTime() / 1000),
                nanos: 0,
              }
            : undefined,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '권한 설정 중 오류가 발생했습니다.',
        data: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'GetPartnerPermissions')
  async getPartnerPermissions(
    data: GetPartnerPermissionsRequest,
  ): Promise<GetPartnerPermissionsResponse> {
    try {
      const permissions = await this._partnerPermissionService.getPermissions({
        partner_id: data.partnerId,
      });

      const permissionsData = permissions.map((permission: any) => ({
        id: permission.id,
        partnerId: permission.partner_id,
        permissionKey: permission.permission_key,
        isGranted: permission.is_granted,
        createdAt: {
          seconds: Math.floor(permission.created_at.getTime() / 1000),
          nanos: 0,
        },
        updatedAt: {
          seconds: Math.floor(permission.updated_at.getTime() / 1000),
          nanos: 0,
        },
        deletedAt: permission.deleted_at
          ? {
              seconds: Math.floor(permission.deleted_at.getTime() / 1000),
              nanos: 0,
            }
          : undefined,
      }));

      return {
        success: true,
        message: '권한 목록을 성공적으로 조회했습니다.',
        data: permissionsData,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '권한 조회 중 오류가 발생했습니다.',
        data: [],
      };
    }
  }

  // =====================================================================
  // 사용량 관리 gRPC 메서드
  // =====================================================================

  @GrpcMethod('PartnerService', 'IncrementPartnerUsage')
  async incrementPartnerUsage(
    data: IncrementPartnerUsageRequest,
  ): Promise<IncrementPartnerUsageResponse> {
    try {
      await this._partnerUsageService.incrementUsage({
        partner_id: data.partnerId,
        video_count: data.videoCount || 0,
        storage_gb: data.storageGb || 0,
        api_calls_count: data.apiCallsCount || 0,
      });

      return {
        success: true,
        message: '사용량이 성공적으로 증가되었습니다.',
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '사용량 증가 중 오류가 발생했습니다.',
      };
    }
  }

  @GrpcMethod('PartnerService', 'GetPartnerUsage')
  async getPartnerUsage(data: GetPartnerUsageRequest): Promise<GetPartnerUsageResponse> {
    try {
      const usage = await this._partnerUsageService.getUsage({
        partner_id: data.partnerId,
        month: data.month ? new Date(data.month.seconds * 1000).toISOString() : undefined,
      });

      return {
        success: true,
        message: '사용량을 성공적으로 조회했습니다.',
        data: {
          id: usage.id,
          partnerId: usage.partner_id,
          month: {
            seconds: Math.floor(usage.month.getTime() / 1000),
            nanos: 0,
          },
          videoCount: usage.video_count,
          storageGb: usage.storage_gb,
          apiCallsCount: usage.api_calls_count,
          createdAt: {
            seconds: Math.floor(usage.created_at.getTime() / 1000),
            nanos: 0,
          },
          updatedAt: {
            seconds: Math.floor(usage.updated_at.getTime() / 1000),
            nanos: 0,
          },
        },
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '사용량 조회 중 오류가 발생했습니다.',
        data: undefined,
      };
    }
  }

  // =====================================================================
  // 감사 로그 gRPC 메서드
  // =====================================================================

  @GrpcMethod('PartnerService', 'GetPartnerAuditLogs')
  async getPartnerAuditLogs(
    data: GetPartnerAuditLogsRequest,
  ): Promise<GetPartnerAuditLogsResponse> {
    try {
      const result = await this._partnerAuditLogService.getAuditLogs({
        partner_id: data.partnerId,
        page: data.page || 1,
        limit: data.limit || 20,
        action: data.action,
        from_date: data.fromDate ? new Date(data.fromDate.seconds * 1000).toISOString() : undefined,
        to_date: data.toDate ? new Date(data.toDate.seconds * 1000).toISOString() : undefined,
      });

      const auditLogsData = result.data.map((log: any) => ({
        id: log.id,
        partnerId: log.partner_id,
        action: log.action,
        actorId: log.actor_id || '',
        oldValues: log.old_values,
        newValues: log.new_values,
        ipAddress: log.ip_address || '',
        userAgent: log.user_agent || '',
        createdAt: {
          seconds: Math.floor(log.created_at.getTime() / 1000),
          nanos: 0,
        },
      }));

      return {
        success: true,
        message: '감사 로그를 성공적으로 조회했습니다.',
        data: auditLogsData,
        total: result.total,
        page: result.page,
        limit: result.limit,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || '감사 로그 조회 중 오류가 발생했습니다.',
        data: [],
        total: 0,
        page: 0,
        limit: 0,
      };
    }
  }
}
