import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { AdminService } from './admin.service';
import {
  CreateAdminRequest,
  UpdateAdminRequest,
  GetAdminRequest,
  DeleteAdminRequest,
  ListAdminsRequest,
  ListAdminsResponse,
  AdminEntity,
  CreateAdminRoleRequest,
  UpdateAdminRoleRequest,
  GetAdminRoleRequest,
  DeleteAdminRoleRequest,
  ListAdminRolesRequest,
  ListAdminRolesResponse,
  AdminRoleEntity,
  CreateAdminPermissionRequest,
  UpdateAdminPermissionRequest,
  GetAdminPermissionRequest,
  DeleteAdminPermissionRequest,
  ListAdminPermissionsRequest,
  ListAdminPermissionsResponse,
  AdminPermissionEntity,
  CreateAdminApiKeyRequest,
  UpdateAdminApiKeyRequest,
  GetAdminApiKeyRequest,
  DeleteAdminApiKeyRequest,
  ListAdminApiKeysRequest,
  ListAdminApiKeysResponse,
  AdminApiKeyEntity,
  GetAdminSessionRequest,
  ListAdminSessionsRequest,
  ListAdminSessionsResponse,
  AdminSessionEntity,
  GetAdminLoginAttemptRequest,
  ListAdminLoginAttemptsRequest,
  ListAdminLoginAttemptsResponse,
  AdminLoginAttemptEntity,
  GetAdminAuditLogRequest,
  ListAdminAuditLogsRequest,
  ListAdminAuditLogsResponse,
  AdminAuditLogEntry,
} from '@protobuf/admin-service/admin.pb';
import { Empty } from '@protobuf/google/protobuf/empty.pb';

@Controller()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // 관리자 CRUD
  @GrpcMethod('AdminService', 'createAdmin')
  async createAdmin(request: CreateAdminRequest): Promise<AdminEntity> {
    return this.adminService.createAdmin(request);
  }

  @GrpcMethod('AdminService', 'getAdmin')
  async getAdmin(request: GetAdminRequest): Promise<AdminEntity> {
    return this.adminService.getAdmin(request);
  }

  @GrpcMethod('AdminService', 'listAdmins')
  async listAdmins(request: ListAdminsRequest): Promise<ListAdminsResponse> {
    return this.adminService.listAdmins(request);
  }

  @GrpcMethod('AdminService', 'updateAdmin')
  async updateAdmin(request: UpdateAdminRequest): Promise<AdminEntity> {
    return this.adminService.updateAdmin(request);
  }

  @GrpcMethod('AdminService', 'deleteAdmin')
  async deleteAdmin(request: DeleteAdminRequest): Promise<Empty> {
    await this.adminService.deleteAdmin(request);
    return {};
  }

  // 역할 CRUD
  @GrpcMethod('AdminService', 'createAdminRole')
  async createAdminRole(request: CreateAdminRoleRequest): Promise<AdminRoleEntity> {
    return this.adminService.createAdminRole(request);
  }

  @GrpcMethod('AdminService', 'getAdminRole')
  async getAdminRole(request: GetAdminRoleRequest): Promise<AdminRoleEntity> {
    return this.adminService.getAdminRole(request);
  }

  @GrpcMethod('AdminService', 'listAdminRoles')
  async listAdminRoles(request: ListAdminRolesRequest): Promise<ListAdminRolesResponse> {
    return this.adminService.listAdminRoles(request);
  }

  @GrpcMethod('AdminService', 'updateAdminRole')
  async updateAdminRole(request: UpdateAdminRoleRequest): Promise<AdminRoleEntity> {
    return this.adminService.updateAdminRole(request);
  }

  @GrpcMethod('AdminService', 'deleteAdminRole')
  async deleteAdminRole(request: DeleteAdminRoleRequest): Promise<Empty> {
    await this.adminService.deleteAdminRole(request);
    return {};
  }

  // 권한 CRUD
  @GrpcMethod('AdminService', 'createAdminPermission')
  async createAdminPermission(request: CreateAdminPermissionRequest): Promise<AdminPermissionEntity> {
    return this.adminService.createAdminPermission(request);
  }

  @GrpcMethod('AdminService', 'getAdminPermission')
  async getAdminPermission(request: GetAdminPermissionRequest): Promise<AdminPermissionEntity> {
    return this.adminService.getAdminPermission(request);
  }

  @GrpcMethod('AdminService', 'listAdminPermissions')
  async listAdminPermissions(request: ListAdminPermissionsRequest): Promise<ListAdminPermissionsResponse> {
    return this.adminService.listAdminPermissions(request);
  }

  @GrpcMethod('AdminService', 'updateAdminPermission')
  async updateAdminPermission(request: UpdateAdminPermissionRequest): Promise<AdminPermissionEntity> {
    return this.adminService.updateAdminPermission(request);
  }

  @GrpcMethod('AdminService', 'deleteAdminPermission')
  async deleteAdminPermission(request: DeleteAdminPermissionRequest): Promise<Empty> {
    await this.adminService.deleteAdminPermission(request);
    return {};
  }

  // 관리자 API 키 관리
  @GrpcMethod('AdminService', 'createAdminApiKey')
  async createAdminApiKey(request: CreateAdminApiKeyRequest): Promise<AdminApiKeyEntity> {
    return this.adminService.createAdminApiKey(request);
  }

  @GrpcMethod('AdminService', 'getAdminApiKey')
  async getAdminApiKey(request: GetAdminApiKeyRequest): Promise<AdminApiKeyEntity> {
    return this.adminService.getAdminApiKey(request);
  }

  @GrpcMethod('AdminService', 'listAdminApiKeys')
  async listAdminApiKeys(request: ListAdminApiKeysRequest): Promise<ListAdminApiKeysResponse> {
    return this.adminService.listAdminApiKeys(request);
  }

  @GrpcMethod('AdminService', 'updateAdminApiKey')
  async updateAdminApiKey(request: UpdateAdminApiKeyRequest): Promise<AdminApiKeyEntity> {
    return this.adminService.updateAdminApiKey(request);
  }

  @GrpcMethod('AdminService', 'deleteAdminApiKey')
  async deleteAdminApiKey(request: DeleteAdminApiKeyRequest): Promise<Empty> {
    await this.adminService.deleteAdminApiKey(request);
    return {};
  }

  // 세션 조회
  @GrpcMethod('AdminService', 'getAdminSession')
  async getAdminSession(request: GetAdminSessionRequest): Promise<AdminSessionEntity> {
    return this.adminService.getAdminSession(request);
  }

  @GrpcMethod('AdminService', 'listAdminSessions')
  async listAdminSessions(request: ListAdminSessionsRequest): Promise<ListAdminSessionsResponse> {
    return this.adminService.listAdminSessions(request);
  }

  // 로그인 시도 조회
  @GrpcMethod('AdminService', 'getAdminLoginAttempt')
  async getAdminLoginAttempt(request: GetAdminLoginAttemptRequest): Promise<AdminLoginAttemptEntity> {
    return this.adminService.getAdminLoginAttempt(request);
  }

  @GrpcMethod('AdminService', 'listAdminLoginAttempts')
  async listAdminLoginAttempts(request: ListAdminLoginAttemptsRequest): Promise<ListAdminLoginAttemptsResponse> {
    return this.adminService.listAdminLoginAttempts(request);
  }

  // 감사 로그 조회
  @GrpcMethod('AdminService', 'getAdminAuditLog')
  async getAdminAuditLog(request: GetAdminAuditLogRequest): Promise<AdminAuditLogEntry> {
    return this.adminService.getAdminAuditLog(request);
  }

  @GrpcMethod('AdminService', 'listAdminAuditLogs')
  async listAdminAuditLogs(request: ListAdminAuditLogsRequest): Promise<ListAdminAuditLogsResponse> {
    return this.adminService.listAdminAuditLogs(request);
  }
}
