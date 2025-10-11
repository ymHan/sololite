import { Controller, Logger, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { AdminService } from '../services/admin.service';
import {
  CreateAdminUserDto,
  UpdateAdminUserDto,
  ListAdminUsersDto,
  CreateSystemConfigDto,
  UpdateSystemConfigDto,
  ListSystemConfigsDto,
  ListAuditLogsDto,
  CreateAdminUserRequest,
  CreateAdminUserResponse,
  GetAdminUserRequest,
  GetAdminUserResponse,
  ListAdminUsersRequest,
  ListAdminUsersResponse,
  UpdateAdminUserRequest,
  UpdateAdminUserResponse,
  DeleteAdminUserRequest,
  DeleteAdminUserResponse,
  CreateSystemConfigRequest,
  CreateSystemConfigResponse,
  GetSystemConfigRequest,
  GetSystemConfigResponse,
  ListSystemConfigsRequest,
  ListSystemConfigsResponse,
  UpdateSystemConfigRequest,
  UpdateSystemConfigResponse,
  ListAuditLogsRequest,
  ListAuditLogsResponse,
  AdminRole,
  ConfigValueType,
  AdminUserProto,
  SystemConfigProto,
  AuditLogProto,
} from '../types/admin.types';
import {
  AdminUserEntity,
  SystemConfigEntity,
  AdminAuditLogEntity,
} from '@libs/entities/admin-service';

@Controller('admin')
export class AdminController {
  private readonly logger = new Logger(AdminController.name);

  constructor(private readonly adminService: AdminService) {}

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'admin-service',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
  }

  // HTTP REST API Endpoints for Gateway Integration
  @Post('users')
  async createAdminUserHttp(@Body() body: CreateAdminUserRequest) {
    return this.createAdminUser(body);
  }

  @Get('users/:id')
  async getAdminUserHttp(@Param('id') id: string) {
    return this.getAdminUser({ id });
  }

  @Get('users')
  async listAdminUsersHttp(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('is_active') isActive?: boolean,
  ) {
    return this.listAdminUsers({
      page,
      limit,
      search,
      role,
      is_active: isActive,
    });
  }

  @Put('users/:id')
  async updateAdminUserHttp(@Param('id') id: string, @Body() body: UpdateAdminUserRequest) {
    return this.updateAdminUser({ ...body, id });
  }

  @Delete('users/:id')
  async deleteAdminUserHttp(@Param('id') id: string) {
    return this.deleteAdminUser({ id });
  }

  @Post('configs')
  async createSystemConfigHttp(@Body() body: CreateSystemConfigRequest) {
    return this.createSystemConfig(body);
  }

  @Get('configs/:configKey')
  async getSystemConfigHttp(@Param('configKey') configKey: string) {
    return this.getSystemConfig({ config_key: configKey });
  }

  @Get('configs')
  async listSystemConfigsHttp(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.listSystemConfigs({
      page,
      limit,
      category,
      search,
    });
  }

  @Put('configs/:configKey')
  async updateSystemConfigHttp(
    @Param('configKey') configKey: string,
    @Body() body: UpdateSystemConfigRequest,
  ) {
    return this.updateSystemConfig({ ...body, config_key: configKey });
  }

  @Get('audit-logs')
  async listAuditLogsHttp(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('user_id') userId?: string,
    @Query('action') action?: string,
    @Query('resource_type') resourceType?: string,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    return this.listAuditLogs({
      page,
      limit,
      user_id: userId,
      action,
      resource_type: resourceType,
      start_date: startDate,
      end_date: endDate,
    });
  }

  // gRPC Methods
  @GrpcMethod('AdminService', 'CreateAdminUser')
  async createAdminUser(request: CreateAdminUserRequest): Promise<CreateAdminUserResponse> {
    try {
      this.logger.log(`Creating admin user: ${request.username}`);

      const dto: CreateAdminUserDto = {
        username: request.username,
        email: request.email,
        password: request.password,
        firstName: request.first_name,
        lastName: request.last_name,
        role: request.role as AdminRole,
        permissions: request.permissions ? JSON.parse(request.permissions) : undefined,
        createdBy: request.created_by,
      };

      const user = await this.adminService.createAdminUser(dto);

      return {
        success: true,
        message: 'Admin user created successfully',
        user: this.mapUserEntityToProto(user),
      };
    } catch (error) {
      this.logger.error(`Failed to create admin user: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        user: undefined,
      };
    }
  }

  @GrpcMethod('AdminService', 'GetAdminUser')
  async getAdminUser(request: GetAdminUserRequest): Promise<GetAdminUserResponse> {
    try {
      this.logger.log(`Getting admin user with ID: ${request.id}`);
      const user = await this.adminService.getAdminUser(request.id);

      return {
        success: true,
        message: 'Admin user retrieved successfully',
        user: this.mapUserEntityToProto(user),
      };
    } catch (error) {
      this.logger.error(`Failed to get admin user: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        user: undefined,
      };
    }
  }

  @GrpcMethod('AdminService', 'ListAdminUsers')
  async listAdminUsers(request: ListAdminUsersRequest): Promise<ListAdminUsersResponse> {
    try {
      this.logger.log(`Listing admin users with query: ${JSON.stringify(request)}`);

      const dto: ListAdminUsersDto = {
        page: request.page,
        limit: request.limit,
        search: request.search,
        role: request.role,
        isActive: request.is_active,
      };

      const { users, total } = await this.adminService.listAdminUsers(dto);

      return {
        success: true,
        message: 'Admin users retrieved successfully',
        users: users.map((u) => this.mapUserEntityToProto(u)),
        total,
      };
    } catch (error) {
      this.logger.error(`Failed to list admin users: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        users: [],
        total: 0,
      };
    }
  }

  @GrpcMethod('AdminService', 'UpdateAdminUser')
  async updateAdminUser(request: UpdateAdminUserRequest): Promise<UpdateAdminUserResponse> {
    try {
      this.logger.log(`Updating admin user with ID: ${request.id}`);

      const dto: UpdateAdminUserDto = {
        username: request.username,
        email: request.email,
        firstName: request.first_name,
        lastName: request.last_name,
        role: request.role as AdminRole,
        permissions: request.permissions ? JSON.parse(request.permissions) : undefined,
        isActive: request.is_active,
      };

      const user = await this.adminService.updateAdminUser(request.id, dto);

      return {
        success: true,
        message: 'Admin user updated successfully',
        user: this.mapUserEntityToProto(user),
      };
    } catch (error) {
      this.logger.error(`Failed to update admin user: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        user: undefined,
      };
    }
  }

  @GrpcMethod('AdminService', 'DeleteAdminUser')
  async deleteAdminUser(request: DeleteAdminUserRequest): Promise<DeleteAdminUserResponse> {
    try {
      this.logger.log(`Deleting admin user with ID: ${request.id}`);
      await this.adminService.deleteAdminUser(request.id);

      return {
        success: true,
        message: 'Admin user deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete admin user: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
      };
    }
  }

  @GrpcMethod('AdminService', 'CreateSystemConfig')
  async createSystemConfig(
    request: CreateSystemConfigRequest,
  ): Promise<CreateSystemConfigResponse> {
    try {
      this.logger.log(`Creating system config: ${request.config_key}`);

      const dto: CreateSystemConfigDto = {
        configKey: request.config_key,
        category: request.category,
        configValue: request.config_value,
        description: request.description,
        valueType: request.value_type as ConfigValueType,
        isEncrypted: request.is_encrypted,
      };

      const config = await this.adminService.createSystemConfig(dto);

      return {
        success: true,
        message: 'System config created successfully',
        config: this.mapConfigEntityToProto(config),
      };
    } catch (error) {
      this.logger.error(`Failed to create system config: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        config: undefined,
      };
    }
  }

  @GrpcMethod('AdminService', 'GetSystemConfig')
  async getSystemConfig(request: GetSystemConfigRequest): Promise<GetSystemConfigResponse> {
    try {
      this.logger.log(`Getting system config: ${request.config_key}`);
      const config = await this.adminService.getSystemConfig(request.config_key);

      return {
        success: true,
        message: 'System config retrieved successfully',
        config: this.mapConfigEntityToProto(config),
      };
    } catch (error) {
      this.logger.error(`Failed to get system config: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        config: undefined,
      };
    }
  }

  @GrpcMethod('AdminService', 'ListSystemConfigs')
  async listSystemConfigs(request: ListSystemConfigsRequest): Promise<ListSystemConfigsResponse> {
    try {
      this.logger.log(`Listing system configs with query: ${JSON.stringify(request)}`);

      const dto: ListSystemConfigsDto = {
        page: request.page,
        limit: request.limit,
        category: request.category,
        search: request.search,
      };

      const { configs, total } = await this.adminService.listSystemConfigs(dto);

      return {
        success: true,
        message: 'System configs retrieved successfully',
        configs: configs.map((c) => this.mapConfigEntityToProto(c)),
        total,
      };
    } catch (error) {
      this.logger.error(`Failed to list system configs: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        configs: [],
        total: 0,
      };
    }
  }

  @GrpcMethod('AdminService', 'UpdateSystemConfig')
  async updateSystemConfig(
    request: UpdateSystemConfigRequest,
  ): Promise<UpdateSystemConfigResponse> {
    try {
      this.logger.log(`Updating system config: ${request.config_key}`);

      const dto: UpdateSystemConfigDto = {
        configValue: request.config_value,
        description: request.description,
        isActive: request.is_active,
      };

      const config = await this.adminService.updateSystemConfig(request.config_key, dto);

      return {
        success: true,
        message: 'System config updated successfully',
        config: this.mapConfigEntityToProto(config),
      };
    } catch (error) {
      this.logger.error(`Failed to update system config: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        config: undefined,
      };
    }
  }

  @GrpcMethod('AdminService', 'ListAuditLogs')
  async listAuditLogs(request: ListAuditLogsRequest): Promise<ListAuditLogsResponse> {
    try {
      this.logger.log(`Listing audit logs with query: ${JSON.stringify(request)}`);

      const dto: ListAuditLogsDto = {
        page: request.page,
        limit: request.limit,
        userId: request.user_id,
        action: request.action,
        resourceType: request.resource_type,
        startDate: request.start_date,
        endDate: request.end_date,
      };

      const { logs, total } = await this.adminService.listAuditLogs(dto);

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
  private mapUserEntityToProto(entity: AdminUserEntity): AdminUserProto {
    return {
      id: entity.id,
      username: entity.username,
      email: entity.email,
      first_name: entity.firstName,
      last_name: entity.lastName,
      role: entity.role,
      is_active: entity.isActive,
      permissions: entity.permissions,
      last_login_at: entity.lastLoginAt?.toISOString(),
      last_login_ip: entity.lastLoginIp,
      created_by: entity.createdBy,
      created_at: entity.createdAt?.toISOString(),
      updated_at: entity.updatedAt?.toISOString(),
      deleted_at: entity.deletedAt?.toISOString(),
    };
  }

  private mapConfigEntityToProto(entity: SystemConfigEntity): SystemConfigProto {
    return {
      id: entity.id,
      config_key: entity.configKey,
      category: entity.category,
      config_value: entity.configValue,
      description: entity.description,
      value_type: entity.valueType,
      is_encrypted: entity.isEncrypted,
      is_active: entity.isActive,
      version: entity.version,
      updated_by: entity.updatedBy,
      created_at: entity.createdAt?.toISOString(),
      updated_at: entity.updatedAt?.toISOString(),
    };
  }

  private mapAuditLogEntityToProto(entity: AdminAuditLogEntity): AuditLogProto {
    return {
      id: entity.id,
      user_id: entity.userId,
      username: entity.username,
      action: entity.action,
      resource_type: entity.resourceType,
      resource_id: entity.resourceId,
      old_values: entity.oldValues,
      new_values: entity.newValues,
      ip_address: entity.ipAddress,
      user_agent: entity.userAgent,
      description: entity.description,
      is_success: entity.isSuccess,
      error_message: entity.errorMessage,
      created_at: entity.createdAt?.toISOString(),
    };
  }

  @GrpcMethod('AdminService', 'ValidateAdmin')
  async validateAdmin(request: { email: string; password: string }) {
    try {
      this.logger.log(`Validating admin via gRPC: ${request.email}`);

      const { admin, permissions } = await this.adminService.validateAdmin(
        request.email,
        request.password,
      );

      this.logger.log(`Admin DB status value: ${admin.status} (type: ${typeof admin.status})`);

      // AdminStatus enum 매핑
      const statusMap: Record<string, number> = {
        active: 1, // ADMIN_STATUS_ACTIVE
        locked: 2, // ADMIN_STATUS_LOCKED
        suspended: 3, // ADMIN_STATUS_SUSPENDED
        pending: 4, // ADMIN_STATUS_PENDING
        expired: 5, // ADMIN_STATUS_EXPIRED
      };

      const statusEnum = statusMap[admin.status] || 0;
      this.logger.log(`Mapped status enum: ${statusEnum}`);

      return {
        success: true,
        message: 'Admin validated successfully',
        admin: {
          id: admin.id,
          email: admin.email,
          display_name: admin.displayName,
          status: statusEnum,
          is_super_admin: admin.isSuperAdmin,
          last_login_at: admin.lastLoginAt?.toISOString(),
          created_at: admin.createdAt?.toISOString(),
        },
        permissions,
      };
    } catch (error) {
      this.logger.error(`Failed to validate admin: ${(error as Error).message}`);
      return {
        success: false,
        message: (error as Error).message,
        admin: undefined,
        permissions: [],
      };
    }
  }
}
