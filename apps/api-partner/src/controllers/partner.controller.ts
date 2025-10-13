import { Controller, Logger, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { PartnerService } from '../services/partner.service';
import {
  CreatePartnerDto,
  UpdatePartnerDto,
  ListPartnersDto,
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
  CreatePartnerSettingRequest,
  CreatePartnerSettingResponse,
  ListPartnerSettingsRequest,
  ListPartnerSettingsResponse,
  CreatePartnerPermissionRequest,
  CreatePartnerPermissionResponse,
  ListPartnerPermissionsRequest,
  ListPartnerPermissionsResponse,
  GetPartnerUsageRequest,
  GetPartnerUsageResponse,
  ValidateApiKeyRequest,
  ValidateApiKeyResponse,
  ListAuditLogsRequest,
  ListAuditLogsResponse,
} from '../types/partner.types';

@Controller('partner')
export class PartnerController {
  private readonly logger = new Logger(PartnerController.name);

  constructor(private readonly partnerService: PartnerService) {}

  // HTTP REST API Endpoints for Gateway Integration
  // Note: More specific routes must come before dynamic routes in NestJS

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'partner-service',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
  }

  @Get()
  async listPartnersHttp(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: number,
    @Query('type') type?: number,
  ) {
    return this.listPartners({
      page,
      limit,
      search,
      status,
      type,
    });
  }

  @Get(':id')
  async getPartnerHttp(@Param('id') id: string) {
    return this.getPartner({ id });
  }

  @Post()
  async createPartnerHttp(@Body() body: CreatePartnerRequest) {
    try {
      this.logger.log(
        `[HTTP] Creating partner body type: ${typeof body}, keys: ${Object.keys(body || {}).join(', ')}`,
      );
      this.logger.log(`[HTTP] Creating partner data: ${JSON.stringify(body)}`);
      return this.createPartner(body);
    } catch (error) {
      this.logger.error(`[HTTP] Error in createPartnerHttp: ${(error as Error).message}`);
      throw error;
    }
  }

  @Put(':id')
  async updatePartnerHttp(@Param('id') id: string, @Body() body: UpdatePartnerRequest) {
    const { id: _bodyId, ...bodyWithoutId } = body as any;
    return this.updatePartner({ id, ...bodyWithoutId });
  }

  @Delete(':id')
  async deletePartnerHttp(@Param('id') id: string) {
    return this.deletePartner({ id });
  }

  @Post(':id/settings')
  async createPartnerSettingHttp(
    @Param('id') partnerId: string,
    @Body() body: CreatePartnerSettingRequest,
  ) {
    const { partner_id: _bodyPartnerId, ...bodyWithoutPartnerId } = body as any;
    return this.createPartnerSetting({
      partner_id: partnerId,
      ...bodyWithoutPartnerId,
    });
  }

  @Get(':id/settings')
  async listPartnerSettingsHttp(
    @Param('id') partnerId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.listPartnerSettings({
      partner_id: partnerId,
      page,
      limit,
    });
  }

  @Post(':id/permissions')
  async createPartnerPermissionHttp(
    @Param('id') partnerId: string,
    @Body() body: CreatePartnerPermissionRequest,
  ) {
    const { partner_id: _bodyPartnerId, ...bodyWithoutPartnerId } = body as any;
    return this.createPartnerPermission({
      partner_id: partnerId,
      ...bodyWithoutPartnerId,
    });
  }

  @Get(':id/permissions')
  async listPartnerPermissionsHttp(
    @Param('id') partnerId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.listPartnerPermissions({
      partner_id: partnerId,
      page,
      limit,
    });
  }

  @Get(':id/usage')
  async getPartnerUsageHttp(
    @Param('id') partnerId: string,
    @Query('resource') resource?: string,
    @Query('period') period?: string,
  ) {
    return this.getPartnerUsage({
      partner_id: partnerId,
      resource,
      period,
    });
  }

  @Post('validate-api-key')
  async validateApiKeyHttp(@Body() body: ValidateApiKeyRequest) {
    return this.validateApiKey(body);
  }

  @Get(':id/audit-logs')
  async listAuditLogsHttp(
    @Param('id') partnerId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    return this.listAuditLogs({
      partner_id: partnerId,
      page,
      limit,
      action,
      start_date: startDate,
      end_date: endDate,
    });
  }

  // gRPC Methods
  @GrpcMethod('PartnerService', 'CreatePartner')
  async createPartner(request: CreatePartnerRequest): Promise<CreatePartnerResponse> {
    try {
      this.logger.log(`Creating partner: ${request.name}`);

      const dto: CreatePartnerDto = {
        name: request.name,
        description: request.description,
        type: request.type as any,
        contactEmail: request.contact_email,
        contactPhone: request.contact_phone,
        address: request.address,
        website: request.website,
        settings: request.settings,
        createdBy: request.created_by,
      };

      const partner = await this.partnerService.createPartner(dto);

      return {
        success: true,
        message: 'Partner created successfully',
        partner: this.mapEntityToProto(partner),
      };
    } catch (error) {
      this.logger.error(`Failed to create partner: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        partner: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'GetPartner')
  async getPartner(request: GetPartnerRequest): Promise<GetPartnerResponse> {
    try {
      const partner = await this.partnerService.getPartner(request.id);

      return {
        success: true,
        message: 'Partner retrieved successfully',
        partner: this.mapEntityToProto(partner),
      };
    } catch (error) {
      this.logger.error(`Failed to get partner: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        partner: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'ListPartners')
  async listPartners(request: ListPartnersRequest): Promise<ListPartnersResponse> {
    try {
      const dto: ListPartnersDto = {
        page: request.page,
        limit: request.limit,
        search: request.search,
        status: request.status as any,
        type: request.type as any,
      };

      const { partners, total } = await this.partnerService.listPartners(dto);

      return {
        success: true,
        message: 'Partners retrieved successfully',
        partners: partners.map((p) => this.mapEntityToProto(p)),
        total,
      };
    } catch (error) {
      this.logger.error(`Failed to list partners: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        partners: [],
        total: 0,
      };
    }
  }

  @GrpcMethod('PartnerService', 'UpdatePartner')
  async updatePartner(request: UpdatePartnerRequest): Promise<UpdatePartnerResponse> {
    try {
      const dto: UpdatePartnerDto = {
        id: request.id,
        name: request.name,
        description: request.description,
        status: request.status as any,
        contactEmail: request.contact_email,
        contactPhone: request.contact_phone,
        address: request.address,
        website: request.website,
        settings: request.settings,
      };

      const partner = await this.partnerService.updatePartner(request.id, dto);

      return {
        success: true,
        message: 'Partner updated successfully',
        partner: this.mapEntityToProto(partner),
      };
    } catch (error) {
      this.logger.error(`Failed to update partner: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        partner: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'DeletePartner')
  async deletePartner(request: DeletePartnerRequest): Promise<DeletePartnerResponse> {
    try {
      await this.partnerService.deletePartner(request.id);

      return {
        success: true,
        message: 'Partner deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete partner: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
      };
    }
  }

  @GrpcMethod('PartnerService', 'CreatePartnerSetting')
  async createPartnerSetting(
    request: CreatePartnerSettingRequest,
  ): Promise<CreatePartnerSettingResponse> {
    try {
      const setting = await this.partnerService.createPartnerSetting(
        request.partner_id,
        request.key,
        request.value,
        request.description,
      );

      return {
        success: true,
        message: 'Partner setting created successfully',
        setting: this.mapSettingEntityToProto(setting),
      };
    } catch (error) {
      this.logger.error(`Failed to create partner setting: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        setting: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'ListPartnerSettings')
  async listPartnerSettings(
    request: ListPartnerSettingsRequest,
  ): Promise<ListPartnerSettingsResponse> {
    try {
      const { settings, total } = await this.partnerService.listPartnerSettings(
        request.partner_id,
        request.page,
        request.limit,
      );

      return {
        success: true,
        message: 'Partner settings retrieved successfully',
        settings: settings.map((s) => this.mapSettingEntityToProto(s)),
        total,
      };
    } catch (error) {
      this.logger.error(`Failed to list partner settings: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        settings: [],
        total: 0,
      };
    }
  }

  @GrpcMethod('PartnerService', 'CreatePartnerPermission')
  async createPartnerPermission(
    request: CreatePartnerPermissionRequest,
  ): Promise<CreatePartnerPermissionResponse> {
    try {
      const permission = await this.partnerService.createPartnerPermission(
        request.partner_id,
        request.resource,
        request.action,
        request.conditions,
      );

      return {
        success: true,
        message: 'Partner permission created successfully',
        permission: this.mapPermissionEntityToProto(permission),
      };
    } catch (error) {
      this.logger.error(`Failed to create partner permission: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        permission: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'ListPartnerPermissions')
  async listPartnerPermissions(
    request: ListPartnerPermissionsRequest,
  ): Promise<ListPartnerPermissionsResponse> {
    try {
      const { permissions, total } = await this.partnerService.listPartnerPermissions(
        request.partner_id,
        request.page,
        request.limit,
      );

      return {
        success: true,
        message: 'Partner permissions retrieved successfully',
        permissions: permissions.map((p) => this.mapPermissionEntityToProto(p)),
        total,
      };
    } catch (error) {
      this.logger.error(`Failed to list partner permissions: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        permissions: [],
        total: 0,
      };
    }
  }

  @GrpcMethod('PartnerService', 'GetPartnerUsage')
  async getPartnerUsage(request: GetPartnerUsageRequest): Promise<GetPartnerUsageResponse> {
    try {
      const usage = await this.partnerService.getPartnerUsage(
        request.partner_id,
        request.resource,
        request.period,
      );

      return {
        success: true,
        message: 'Partner usage retrieved successfully',
        usage: usage ? this.mapUsageEntityToProto(usage) : undefined,
      };
    } catch (error) {
      this.logger.error(`Failed to get partner usage: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        usage: undefined,
      };
    }
  }

  @GrpcMethod('PartnerService', 'ValidateApiKey')
  async validateApiKey(request: ValidateApiKeyRequest): Promise<ValidateApiKeyResponse> {
    try {
      const { partner, permissions } = await this.partnerService.validateApiKey(request.api_key);

      return {
        success: true,
        message: 'API key validated successfully',
        partner: this.mapEntityToProto(partner),
        permissions: permissions.map((p) => this.mapPermissionEntityToProto(p)),
      };
    } catch (error) {
      this.logger.error(`Failed to validate API key: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        partner: undefined,
        permissions: [],
      };
    }
  }

  @GrpcMethod('PartnerService', 'ListAuditLogs')
  async listAuditLogs(request: ListAuditLogsRequest): Promise<ListAuditLogsResponse> {
    try {
      const { logs, total } = await this.partnerService.listAuditLogs(
        request.partner_id,
        request.page,
        request.limit,
        request.action,
        request.start_date,
        request.end_date,
      );

      return {
        success: true,
        message: 'Audit logs retrieved successfully',
        logs: logs.map((l) => this.mapAuditLogEntityToProto(l)),
        total,
      };
    } catch (error) {
      this.logger.error(`Failed to list audit logs: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        logs: [],
        total: 0,
      };
    }
  }

  // Helper methods to map entities to proto messages
  private mapEntityToProto(entity: any): any {
    return {
      id: entity.id,
      name: entity.name,
      description: entity.description,
      type: entity.type,
      status: entity.status,
      contact_email: entity.contactEmail,
      contact_phone: entity.contactPhone,
      address: entity.address,
      website: entity.website,
      api_key: entity.apiKey,
      settings: entity.settings,
      created_by: entity.createdBy,
      created_at: entity.createdAt?.toISOString(),
      updated_at: entity.updatedAt?.toISOString(),
      deleted_at: entity.deletedAt?.toISOString(),
    };
  }

  private mapSettingEntityToProto(entity: any): any {
    return {
      id: entity.id,
      partner_id: entity.partnerId,
      key: entity.key,
      value: entity.value,
      description: entity.description,
      created_at: entity.createdAt?.toISOString(),
      updated_at: entity.updatedAt?.toISOString(),
    };
  }

  private mapPermissionEntityToProto(entity: any): any {
    return {
      id: entity.id,
      partner_id: entity.partnerId,
      resource: entity.resource,
      action: entity.action,
      conditions: entity.conditions,
      created_at: entity.createdAt?.toISOString(),
      updated_at: entity.updatedAt?.toISOString(),
    };
  }

  private mapUsageEntityToProto(entity: any): any {
    return {
      id: entity.id,
      partner_id: entity.partnerId,
      resource: entity.resource,
      action: entity.action,
      count: entity.count,
      period: entity.period,
      created_at: entity.createdAt?.toISOString(),
      updated_at: entity.updatedAt?.toISOString(),
    };
  }

  private mapAuditLogEntityToProto(entity: any): any {
    return {
      id: entity.id,
      partner_id: entity.partnerId,
      action: entity.action,
      resource_type: entity.resourceType,
      resource_id: entity.resourceId,
      details: entity.details,
      ip_address: entity.ipAddress,
      user_agent: entity.userAgent,
      created_at: entity.createdAt?.toISOString(),
    };
  }
}
