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
  // PermissionEntity,
  // RoleEntity,
} from '@libs/entities/admin-service';
import {
  CreatePermissionDto,
  UpdatePermissionDto,
  ListPermissionsDto,
} from '../dto/permission.dto';
import {
  CreateRoleDto,
  UpdateRoleDto,
  ListRolesDto,
  AddPermissionsToRoleDto,
  AssignRolesToAdminDto,
} from '../dto/role.dto';
import { CreateAdminDto, UpdateAdminDto, ListAdminsDto } from '../dto/admin.dto';
import { ListSessionsDto, ListLoginAttemptsDto } from '../dto/session.dto';
import {
  CreateApiKeyDto,
  UpdateApiKeyDto,
  CreateIpAccessControlDto,
  UpdateIpAccessControlDto,
  CreateSecurityPolicyDto,
  UpdateSecurityPolicyDto,
} from '../dto/security.dto';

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

  // =====================================================================
  // Permissions Management
  // =====================================================================

  @Post('permissions')
  async createPermission(@Body() body: CreatePermissionDto) {
    try {
      this.logger.log(`Creating permission: ${body.code}`);
      const permission = await this.adminService.createPermission(body);
      return {
        success: true,
        message: 'Permission created successfully',
        data: permission,
      };
    } catch (error) {
      this.logger.error('Failed to create permission:', error);
      throw error;
    }
  }

  @Get('permissions')
  async listPermissions(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('resource') resource?: string,
    @Query('action') action?: string,
    @Query('isSystem') isSystem?: string,
  ) {
    try {
      const dto: ListPermissionsDto = {
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
        search,
        resource,
        action,
        isSystem: isSystem === 'true',
      };
      const result = await this.adminService.listPermissions(dto);
      return {
        success: true,
        message: 'Permissions retrieved successfully',
        data: result.permissions,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list permissions:', error);
      throw error;
    }
  }

  @Get('permissions/:id')
  async getPermission(@Param('id') id: string) {
    try {
      this.logger.log(`Getting permission: ${id}`);
      const permission = await this.adminService.getPermission(id);
      return {
        success: true,
        message: 'Permission retrieved successfully',
        data: permission,
      };
    } catch (error) {
      this.logger.error('Failed to get permission:', error);
      throw error;
    }
  }

  @Put('permissions/:id')
  async updatePermission(@Param('id') id: string, @Body() body: UpdatePermissionDto) {
    try {
      this.logger.log(`Updating permission: ${id}`);
      const permission = await this.adminService.updatePermission(id, body);
      return {
        success: true,
        message: 'Permission updated successfully',
        data: permission,
      };
    } catch (error) {
      this.logger.error('Failed to update permission:', error);
      throw error;
    }
  }

  @Delete('permissions/:id')
  async deletePermission(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting permission: ${id}`);
      await this.adminService.deletePermission(id);
      return {
        success: true,
        message: 'Permission deleted successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to delete permission:', error);
      throw error;
    }
  }

  // =====================================================================
  // Roles Management
  // =====================================================================

  @Post('roles')
  async createRole(@Body() body: CreateRoleDto) {
    try {
      this.logger.log(`Creating role: ${body.code}`);
      const role = await this.adminService.createRole(body);
      return {
        success: true,
        message: 'Role created successfully',
        data: role,
      };
    } catch (error) {
      this.logger.error('Failed to create role:', error);
      throw error;
    }
  }

  @Get('roles')
  async listRoles(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('isSystem') isSystem?: string,
  ) {
    try {
      const dto: ListRolesDto = {
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
        search,
        isSystem: isSystem === 'true',
      };
      const result = await this.adminService.listRoles(dto);
      return {
        success: true,
        message: 'Roles retrieved successfully',
        data: result.roles,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list roles:', error);
      throw error;
    }
  }

  @Get('roles/:id')
  async getRole(@Param('id') id: string) {
    try {
      this.logger.log(`Getting role: ${id}`);
      const role = await this.adminService.getRole(id);
      return {
        success: true,
        message: 'Role retrieved successfully',
        data: role,
      };
    } catch (error) {
      this.logger.error('Failed to get role:', error);
      throw error;
    }
  }

  @Put('roles/:id')
  async updateRole(@Param('id') id: string, @Body() body: UpdateRoleDto) {
    try {
      this.logger.log(`Updating role: ${id}`);
      const role = await this.adminService.updateRole(id, body);
      return {
        success: true,
        message: 'Role updated successfully',
        data: role,
      };
    } catch (error) {
      this.logger.error('Failed to update role:', error);
      throw error;
    }
  }

  @Delete('roles/:id')
  async deleteRole(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting role: ${id}`);
      await this.adminService.deleteRole(id);
      return {
        success: true,
        message: 'Role deleted successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to delete role:', error);
      throw error;
    }
  }

  // =====================================================================
  // Role-Permission Mapping
  // =====================================================================

  @Get('roles/:roleId/permissions')
  async getRolePermissions(@Param('roleId') roleId: string) {
    try {
      this.logger.log(`Getting permissions for role: ${roleId}`);
      const permissions = await this.adminService.getRolePermissions(roleId);
      return {
        success: true,
        message: 'Role permissions retrieved successfully',
        data: permissions,
      };
    } catch (error) {
      this.logger.error('Failed to get role permissions:', error);
      throw error;
    }
  }

  @Post('roles/:roleId/permissions')
  async addPermissionsToRole(
    @Param('roleId') roleId: string,
    @Body() body: AddPermissionsToRoleDto,
  ) {
    try {
      this.logger.log(`Adding permissions to role: ${roleId}`);
      const role = await this.adminService.addPermissionsToRole(roleId, body);
      return {
        success: true,
        message: 'Permissions added to role successfully',
        data: role,
      };
    } catch (error) {
      this.logger.error('Failed to add permissions to role:', error);
      throw error;
    }
  }

  @Delete('roles/:roleId/permissions/:permissionId')
  async removePermissionFromRole(
    @Param('roleId') roleId: string,
    @Param('permissionId') permissionId: string,
  ) {
    try {
      this.logger.log(`Removing permission ${permissionId} from role: ${roleId}`);
      await this.adminService.removePermissionFromRole(roleId, permissionId);
      return {
        success: true,
        message: 'Permission removed from role successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to remove permission from role:', error);
      throw error;
    }
  }

  // =====================================================================
  // Admin-Role Mapping
  // =====================================================================

  @Get('admins/:adminId/roles')
  async getAdminRoles(@Param('adminId') adminId: string) {
    try {
      this.logger.log(`Getting roles for admin: ${adminId}`);
      const roles = await this.adminService.getAdminRoles(adminId);
      return {
        success: true,
        message: 'Admin roles retrieved successfully',
        data: roles,
      };
    } catch (error) {
      this.logger.error('Failed to get admin roles:', error);
      throw error;
    }
  }

  @Post('admins/:adminId/roles')
  async assignRolesToAdmin(@Param('adminId') adminId: string, @Body() body: AssignRolesToAdminDto) {
    try {
      this.logger.log(`Assigning roles to admin: ${adminId}`);
      const admin = await this.adminService.assignRolesToAdmin(adminId, body);
      return {
        success: true,
        message: 'Roles assigned to admin successfully',
        data: admin,
      };
    } catch (error) {
      this.logger.error('Failed to assign roles to admin:', error);
      throw error;
    }
  }

  @Delete('admins/:adminId/roles/:roleId')
  async removeRoleFromAdmin(@Param('adminId') adminId: string, @Param('roleId') roleId: string) {
    try {
      this.logger.log(`Removing role ${roleId} from admin: ${adminId}`);
      await this.adminService.removeRoleFromAdmin(adminId, roleId);
      return {
        success: true,
        message: 'Role removed from admin successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to remove role from admin:', error);
      throw error;
    }
  }

  // =====================================================================
  // Admin Management (RBAC)
  // =====================================================================

  @Post('admins')
  async createAdmin(@Body() body: CreateAdminDto) {
    try {
      this.logger.log(`Creating admin (RBAC): ${body.email}`);
      const admin = await this.adminService.createAdmin(body);
      return {
        success: true,
        message: 'Admin created successfully',
        data: admin,
      };
    } catch (error) {
      this.logger.error('Failed to create admin:', error);
      throw error;
    }
  }

  @Get('admins')
  async listAdmins(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    try {
      const dto: ListAdminsDto = {
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
        search,
        status: status as any,
      };
      const result = await this.adminService.listAdmins(dto);
      return {
        success: true,
        message: 'Admins retrieved successfully',
        data: result.admins,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list admins:', error);
      throw error;
    }
  }

  @Get('admins/:id')
  async getAdmin(@Param('id') id: string) {
    try {
      this.logger.log(`Getting admin: ${id}`);
      const admin = await this.adminService.getAdmin(id);
      return {
        success: true,
        message: 'Admin retrieved successfully',
        data: admin,
      };
    } catch (error) {
      this.logger.error('Failed to get admin:', error);
      throw error;
    }
  }

  @Put('admins/:id')
  async updateAdmin(@Param('id') id: string, @Body() body: UpdateAdminDto) {
    try {
      this.logger.log(`Updating admin: ${id}`);
      const admin = await this.adminService.updateAdmin(id, body);
      return {
        success: true,
        message: 'Admin updated successfully',
        data: admin,
      };
    } catch (error) {
      this.logger.error('Failed to update admin:', error);
      throw error;
    }
  }

  @Delete('admins/:id')
  async deleteAdmin(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting admin: ${id}`);
      await this.adminService.deleteAdmin(id);
      return {
        success: true,
        message: 'Admin deleted successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to delete admin:', error);
      throw error;
    }
  }

  // =====================================================================
  // Admin Sessions
  // =====================================================================

  @Get('sessions')
  async listSessions(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('adminId') adminId?: string,
    @Query('isActive') isActive?: string,
  ) {
    try {
      const dto: ListSessionsDto = {
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
        adminId,
        isActive: isActive === 'true',
      };
      const result = await this.adminService.listSessions(dto);
      return {
        success: true,
        message: 'Sessions retrieved successfully',
        data: result.sessions,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list sessions:', error);
      throw error;
    }
  }

  @Get('sessions/:id')
  async getSession(@Param('id') id: string) {
    try {
      this.logger.log(`Getting session: ${id}`);
      const session = await this.adminService.getSession(id);
      return {
        success: true,
        message: 'Session retrieved successfully',
        data: session,
      };
    } catch (error) {
      this.logger.error('Failed to get session:', error);
      throw error;
    }
  }

  @Delete('sessions/:id')
  async deleteSession(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting session: ${id}`);
      await this.adminService.deleteSession(id);
      return {
        success: true,
        message: 'Session deleted successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to delete session:', error);
      throw error;
    }
  }

  // =====================================================================
  // Admin API Keys
  // =====================================================================

  @Post('api-keys')
  async createApiKey(@Body() body: CreateApiKeyDto) {
    try {
      this.logger.log(`Creating API key: ${body.name}`);
      const result = await this.adminService.createApiKey(body);
      return {
        success: true,
        message: 'API key created successfully',
        data: {
          apiKey: result.apiKey,
          plainKey: result.plainKey,
        },
      };
    } catch (error) {
      this.logger.error('Failed to create API key:', error);
      throw error;
    }
  }

  @Get('api-keys')
  async listApiKeys(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('adminId') adminId?: string,
  ) {
    try {
      const result = await this.adminService.listApiKeys(
        adminId,
        page ? parseInt(page) : 1,
        limit ? parseInt(limit) : 20,
      );
      return {
        success: true,
        message: 'API keys retrieved successfully',
        data: result.apiKeys,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list API keys:', error);
      throw error;
    }
  }

  @Get('api-keys/:id')
  async getApiKey(@Param('id') id: string) {
    try {
      this.logger.log(`Getting API key: ${id}`);
      const apiKey = await this.adminService.getApiKey(id);
      return {
        success: true,
        message: 'API key retrieved successfully',
        data: apiKey,
      };
    } catch (error) {
      this.logger.error('Failed to get API key:', error);
      throw error;
    }
  }

  @Put('api-keys/:id')
  async updateApiKey(@Param('id') id: string, @Body() body: UpdateApiKeyDto) {
    try {
      this.logger.log(`Updating API key: ${id}`);
      const apiKey = await this.adminService.updateApiKey(id, body);
      return {
        success: true,
        message: 'API key updated successfully',
        data: apiKey,
      };
    } catch (error) {
      this.logger.error('Failed to update API key:', error);
      throw error;
    }
  }

  @Delete('api-keys/:id')
  async deleteApiKey(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting API key: ${id}`);
      await this.adminService.deleteApiKey(id);
      return {
        success: true,
        message: 'API key deleted successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to delete API key:', error);
      throw error;
    }
  }

  // =====================================================================
  // Login Attempts
  // =====================================================================

  @Get('login-attempts')
  async listLoginAttempts(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('email') email?: string,
    @Query('adminId') adminId?: string,
    @Query('success') success?: string,
  ) {
    try {
      const dto: ListLoginAttemptsDto = {
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
        email,
        adminId,
        success: success === 'true',
      };
      const result = await this.adminService.listLoginAttempts(dto);
      return {
        success: true,
        message: 'Login attempts retrieved successfully',
        data: result.attempts,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list login attempts:', error);
      throw error;
    }
  }

  @Get('login-attempts/:id')
  async getLoginAttempt(@Param('id') id: string) {
    try {
      this.logger.log(`Getting login attempt: ${id}`);
      const attempt = await this.adminService.getLoginAttempt(id);
      return {
        success: true,
        message: 'Login attempt retrieved successfully',
        data: attempt,
      };
    } catch (error) {
      this.logger.error('Failed to get login attempt:', error);
      throw error;
    }
  }

  // =====================================================================
  // IP Access Control
  // =====================================================================

  @Post('ip-access-control')
  async createIpAccessControl(@Body() body: CreateIpAccessControlDto) {
    try {
      this.logger.log(`Creating IP access control: ${body.ipAddress}`);
      const control = await this.adminService.createIpAccessControl(body);
      return {
        success: true,
        message: 'IP access control created successfully',
        data: control,
      };
    } catch (error) {
      this.logger.error('Failed to create IP access control:', error);
      throw error;
    }
  }

  @Get('ip-access-control')
  async listIpAccessControls(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('ruleType') ruleType?: string,
  ) {
    try {
      const result = await this.adminService.listIpAccessControls(
        page ? parseInt(page) : 1,
        limit ? parseInt(limit) : 20,
        ruleType,
      );
      return {
        success: true,
        message: 'IP access controls retrieved successfully',
        data: result.controls,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list IP access controls:', error);
      throw error;
    }
  }

  @Get('ip-access-control/:id')
  async getIpAccessControl(@Param('id') id: string) {
    try {
      this.logger.log(`Getting IP access control: ${id}`);
      const control = await this.adminService.getIpAccessControl(id);
      return {
        success: true,
        message: 'IP access control retrieved successfully',
        data: control,
      };
    } catch (error) {
      this.logger.error('Failed to get IP access control:', error);
      throw error;
    }
  }

  @Put('ip-access-control/:id')
  async updateIpAccessControl(@Param('id') id: string, @Body() body: UpdateIpAccessControlDto) {
    try {
      this.logger.log(`Updating IP access control: ${id}`);
      const control = await this.adminService.updateIpAccessControl(id, body);
      return {
        success: true,
        message: 'IP access control updated successfully',
        data: control,
      };
    } catch (error) {
      this.logger.error('Failed to update IP access control:', error);
      throw error;
    }
  }

  @Delete('ip-access-control/:id')
  async deleteIpAccessControl(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting IP access control: ${id}`);
      await this.adminService.deleteIpAccessControl(id);
      return {
        success: true,
        message: 'IP access control deleted successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to delete IP access control:', error);
      throw error;
    }
  }

  // =====================================================================
  // Security Policies
  // =====================================================================

  @Post('security-policies')
  async createSecurityPolicy(@Body() body: CreateSecurityPolicyDto) {
    try {
      this.logger.log(`Creating security policy: ${body.policyKey}`);
      const policy = await this.adminService.createSecurityPolicy(body);
      return {
        success: true,
        message: 'Security policy created successfully',
        data: policy,
      };
    } catch (error) {
      this.logger.error('Failed to create security policy:', error);
      throw error;
    }
  }

  @Get('security-policies')
  async listSecurityPolicies(@Query('page') page?: string, @Query('limit') limit?: string) {
    try {
      const result = await this.adminService.listSecurityPolicies(
        page ? parseInt(page) : 1,
        limit ? parseInt(limit) : 20,
      );
      return {
        success: true,
        message: 'Security policies retrieved successfully',
        data: result.policies,
        total: result.total,
      };
    } catch (error) {
      this.logger.error('Failed to list security policies:', error);
      throw error;
    }
  }

  @Get('security-policies/:key')
  async getSecurityPolicy(@Param('key') key: string) {
    try {
      this.logger.log(`Getting security policy: ${key}`);
      const policy = await this.adminService.getSecurityPolicy(key);
      return {
        success: true,
        message: 'Security policy retrieved successfully',
        data: policy,
      };
    } catch (error) {
      this.logger.error('Failed to get security policy:', error);
      throw error;
    }
  }

  @Put('security-policies/:key')
  async updateSecurityPolicy(@Param('key') key: string, @Body() body: UpdateSecurityPolicyDto) {
    try {
      this.logger.log(`Updating security policy: ${key}`);
      const policy = await this.adminService.updateSecurityPolicy(key, body);
      return {
        success: true,
        message: 'Security policy updated successfully',
        data: policy,
      };
    } catch (error) {
      this.logger.error('Failed to update security policy:', error);
      throw error;
    }
  }

  @Delete('security-policies/:key')
  async deleteSecurityPolicy(@Param('key') key: string) {
    try {
      this.logger.log(`Deleting security policy: ${key}`);
      await this.adminService.deleteSecurityPolicy(key);
      return {
        success: true,
        message: 'Security policy deleted successfully',
        data: null,
      };
    } catch (error) {
      this.logger.error('Failed to delete security policy:', error);
      throw error;
    }
  }
}
