import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from '@entities-admin/admin.entity';
import { AdminSession } from '@entities-admin/admin-session.entity';
import { AdminLoginAttempt } from '@entities-admin/admin-login-attempt.entity';
import { Role } from '@entities-admin/role.entity';
import { Permission } from '@entities-admin/permission.entity';
import { AdminApiKey } from '@entities-admin/admin-api-key.entity';
import { AuditLog } from '@entities-admin/audit-log.entity';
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
} from '@proto/admin-service/admin.pb';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Admin)
    private adminRepository: Repository<Admin>,
    @InjectRepository(AdminSession)
    private sessionRepository: Repository<AdminSession>,
    @InjectRepository(AdminLoginAttempt)
    private loginAttemptRepository: Repository<AdminLoginAttempt>,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(AdminApiKey)
    private apiKeyRepository: Repository<AdminApiKey>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  // 관리자 CRUD
  async createAdmin(request: CreateAdminRequest): Promise<AdminEntity> {
    // 이메일 중복 확인
    const existingAdmin = await this.adminRepository.findOne({
      where: { email: request.email },
    });
    if (existingAdmin) {
      throw new ConflictException('Email already exists');
    }

    const admin = this.adminRepository.create({
      email: request.email,
      displayName: request.displayName,
      passwordHash: request.passwordHash,
      passwordAlgo: request.passwordAlgo,
      mfaSecret: request.mfaSecret,
      isSuperAdmin: request.isSuperAdmin,
      status: this.mapProtoStatusToEntity(request.status),
    });

    const savedAdmin = await this.adminRepository.save(admin);
    return this.mapToAdminEntity(savedAdmin);
  }

  async getAdmin(request: GetAdminRequest): Promise<AdminEntity> {
    const admin = await this.adminRepository.findOne({
      where: { id: request.id },
    });

    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    return this.mapToAdminEntity(admin);
  }

  async listAdmins(request: ListAdminsRequest): Promise<ListAdminsResponse> {
    const query = this.adminRepository.createQueryBuilder('admin');
    
    if (request.status !== undefined) {
      query.where('admin.status = :status', { status: request.status });
    }
    
    query.skip((request.page - 1) * request.pageSize)
         .take(request.pageSize)
         .orderBy('admin.createdAt', 'DESC');

    const [admins, total] = await query.getManyAndCount();
    
    return {
      admins: admins.map(admin => this.mapToAdminEntity(admin)),
    };
  }

  async updateAdmin(request: UpdateAdminRequest): Promise<AdminEntity> {
    const admin = await this.adminRepository.findOne({
      where: { id: request.id },
    });

    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    Object.assign(admin, {
      email: request.email,
      displayName: request.displayName,
      passwordHash: request.passwordHash,
      passwordAlgo: request.passwordAlgo,
      mfaSecret: request.mfaSecret,
      isSuperAdmin: request.isSuperAdmin,
      status: this.mapProtoStatusToEntity(request.status),
    });

    const updatedAdmin = await this.adminRepository.save(admin);
    return this.mapToAdminEntity(updatedAdmin);
  }

  async deleteAdmin(request: DeleteAdminRequest): Promise<void> {
    const admin = await this.adminRepository.findOne({
      where: { id: request.id },
    });

    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    await this.adminRepository.remove(admin);
  }

  // 역할 CRUD
  async createAdminRole(request: CreateAdminRoleRequest): Promise<AdminRoleEntity> {
    const role = this.roleRepository.create({
      code: request.code,
      name: request.name,
      description: request.description,
    });

    const savedRole = await this.roleRepository.save(role);
    return this.mapToAdminRoleEntity(savedRole);
  }

  async getAdminRole(request: GetAdminRoleRequest): Promise<AdminRoleEntity> {
    const role = await this.roleRepository.findOne({
      where: { id: request.id },
    });

    if (!role) {
      throw new NotFoundException('Admin role not found');
    }

    return this.mapToAdminRoleEntity(role);
  }

  async listAdminRoles(request: ListAdminRolesRequest): Promise<ListAdminRolesResponse> {
    const query = this.roleRepository.createQueryBuilder('role');
    
    query.skip((request.page - 1) * request.pageSize)
         .take(request.pageSize)
         .orderBy('role.createdAt', 'DESC');

    const [roles, total] = await query.getManyAndCount();
    
    return {
      roles: roles.map(role => this.mapToAdminRoleEntity(role)),
    };
  }

  async updateAdminRole(request: UpdateAdminRoleRequest): Promise<AdminRoleEntity> {
    const role = await this.roleRepository.findOne({
      where: { id: request.id },
    });

    if (!role) {
      throw new NotFoundException('Admin role not found');
    }

    Object.assign(role, {
      code: request.code,
      name: request.name,
      description: request.description,
    });

    const updatedRole = await this.roleRepository.save(role);
    return this.mapToAdminRoleEntity(updatedRole);
  }

  async deleteAdminRole(request: DeleteAdminRoleRequest): Promise<void> {
    const role = await this.roleRepository.findOne({
      where: { id: request.id },
    });

    if (!role) {
      throw new NotFoundException('Admin role not found');
    }

    await this.roleRepository.remove(role);
  }

  // 권한 CRUD
  async createAdminPermission(request: CreateAdminPermissionRequest): Promise<AdminPermissionEntity> {
    const permission = this.permissionRepository.create({
      code: request.code,
      name: request.name,
      description: request.description,
    });

    const savedPermission = await this.permissionRepository.save(permission);
    return this.mapToAdminPermissionEntity(savedPermission);
  }

  async getAdminPermission(request: GetAdminPermissionRequest): Promise<AdminPermissionEntity> {
    const permission = await this.permissionRepository.findOne({
      where: { id: request.id },
    });

    if (!permission) {
      throw new NotFoundException('Admin permission not found');
    }

    return this.mapToAdminPermissionEntity(permission);
  }

  async listAdminPermissions(request: ListAdminPermissionsRequest): Promise<ListAdminPermissionsResponse> {
    const query = this.permissionRepository.createQueryBuilder('permission');
    
    query.skip((request.page - 1) * request.pageSize)
         .take(request.pageSize)
         .orderBy('permission.createdAt', 'DESC');

    const [permissions, total] = await query.getManyAndCount();
    
    return {
      permissions: permissions.map(permission => this.mapToAdminPermissionEntity(permission)),
    };
  }

  async updateAdminPermission(request: UpdateAdminPermissionRequest): Promise<AdminPermissionEntity> {
    const permission = await this.permissionRepository.findOne({
      where: { id: request.id },
    });

    if (!permission) {
      throw new NotFoundException('Admin permission not found');
    }

    Object.assign(permission, {
      code: request.code,
      name: request.name,
      description: request.description,
    });

    const updatedPermission = await this.permissionRepository.save(permission);
    return this.mapToAdminPermissionEntity(updatedPermission);
  }

  async deleteAdminPermission(request: DeleteAdminPermissionRequest): Promise<void> {
    const permission = await this.permissionRepository.findOne({
      where: { id: request.id },
    });

    if (!permission) {
      throw new NotFoundException('Admin permission not found');
    }

    await this.permissionRepository.remove(permission);
  }

  // 관리자 API 키 관리
  async createAdminApiKey(request: CreateAdminApiKeyRequest): Promise<AdminApiKeyEntity> {
    const apiKey = this.apiKeyRepository.create({
      adminId: request.adminId,
      name: request.name,
      apiKeyHash: request.apiKeyHash,
      expiresAt: request.expiresAt ? new Date(request.expiresAt.seconds * 1000) : null,
      isActive: request.isActive,
    });

    const savedApiKey = await this.apiKeyRepository.save(apiKey);
    return this.mapToAdminApiKeyEntity(savedApiKey);
  }

  async getAdminApiKey(request: GetAdminApiKeyRequest): Promise<AdminApiKeyEntity> {
    const apiKey = await this.apiKeyRepository.findOne({
      where: { id: request.id },
    });

    if (!apiKey) {
      throw new NotFoundException('Admin API key not found');
    }

    return this.mapToAdminApiKeyEntity(apiKey);
  }

  async listAdminApiKeys(request: ListAdminApiKeysRequest): Promise<ListAdminApiKeysResponse> {
    const query = this.apiKeyRepository.createQueryBuilder('apiKey');
    
    if (request.adminId) {
      query.where('apiKey.adminId = :adminId', { adminId: request.adminId });
    }
    
    query.skip((request.page - 1) * request.pageSize)
         .take(request.pageSize)
         .orderBy('apiKey.createdAt', 'DESC');

    const [apiKeys, total] = await query.getManyAndCount();
    
    return {
      apiKeys: apiKeys.map(apiKey => this.mapToAdminApiKeyEntity(apiKey)),
    };
  }

  async updateAdminApiKey(request: UpdateAdminApiKeyRequest): Promise<AdminApiKeyEntity> {
    const apiKey = await this.apiKeyRepository.findOne({
      where: { id: request.id },
    });

    if (!apiKey) {
      throw new NotFoundException('Admin API key not found');
    }

    Object.assign(apiKey, {
      name: request.name,
      expiresAt: request.expiresAt ? new Date(request.expiresAt.seconds * 1000) : null,
      isActive: request.isActive,
    });

    const updatedApiKey = await this.apiKeyRepository.save(apiKey);
    return this.mapToAdminApiKeyEntity(updatedApiKey);
  }

  async deleteAdminApiKey(request: DeleteAdminApiKeyRequest): Promise<void> {
    const apiKey = await this.apiKeyRepository.findOne({
      where: { id: request.id },
    });

    if (!apiKey) {
      throw new NotFoundException('Admin API key not found');
    }

    await this.apiKeyRepository.remove(apiKey);
  }

  // 세션 조회
  async getAdminSession(request: GetAdminSessionRequest): Promise<AdminSessionEntity> {
    const session = await this.sessionRepository.findOne({
      where: { id: request.id },
    });

    if (!session) {
      throw new NotFoundException('Admin session not found');
    }

    return this.mapToAdminSessionEntity(session);
  }

  async listAdminSessions(request: ListAdminSessionsRequest): Promise<ListAdminSessionsResponse> {
    const query = this.sessionRepository.createQueryBuilder('session');
    
    if (request.adminId) {
      query.where('session.adminId = :adminId', { adminId: request.adminId });
    }
    
    query.skip((request.page - 1) * request.pageSize)
         .take(request.pageSize)
         .orderBy('session.createdAt', 'DESC');

    const [sessions, total] = await query.getManyAndCount();
    
    return {
      sessions: sessions.map(session => this.mapToAdminSessionEntity(session)),
    };
  }

  // 로그인 시도 조회
  async getAdminLoginAttempt(request: GetAdminLoginAttemptRequest): Promise<AdminLoginAttemptEntity> {
    const loginAttempt = await this.loginAttemptRepository.findOne({
      where: { id: request.id },
    });

    if (!loginAttempt) {
      throw new NotFoundException('Admin login attempt not found');
    }

    return this.mapToAdminLoginAttemptEntity(loginAttempt);
  }

  async listAdminLoginAttempts(request: ListAdminLoginAttemptsRequest): Promise<ListAdminLoginAttemptsResponse> {
    const query = this.loginAttemptRepository.createQueryBuilder('loginAttempt');
    
    if (request.adminId) {
      query.where('loginAttempt.adminId = :adminId', { adminId: request.adminId });
    }
    
    if (request.email) {
      query.andWhere('loginAttempt.email = :email', { email: request.email });
    }
    
    query.skip((request.page - 1) * request.pageSize)
         .take(request.pageSize)
         .orderBy('loginAttempt.createdAt', 'DESC');

    const [loginAttempts, total] = await query.getManyAndCount();
    
    return {
      attempts: loginAttempts.map(loginAttempt => this.mapToAdminLoginAttemptEntity(loginAttempt)),
    };
  }

  // 감사 로그 조회
  async getAdminAuditLog(request: GetAdminAuditLogRequest): Promise<AdminAuditLogEntry> {
    const auditLog = await this.auditLogRepository.findOne({
      where: { id: request.id },
    });

    if (!auditLog) {
      throw new NotFoundException('Admin audit log not found');
    }

    return this.mapToAdminAuditLogEntry(auditLog);
  }

  async listAdminAuditLogs(request: ListAdminAuditLogsRequest): Promise<ListAdminAuditLogsResponse> {
    const query = this.auditLogRepository.createQueryBuilder('auditLog');
    
    query.skip((request.page - 1) * request.pageSize)
         .take(request.pageSize)
         .orderBy('auditLog.createdAt', 'DESC');

    const [auditLogs, total] = await query.getManyAndCount();
    
    return {
      auditLogs: auditLogs.map(auditLog => this.mapToAdminAuditLogEntry(auditLog)),
    };
  }

  // 매핑 메서드들
  private mapToAdminEntity(admin: Admin): AdminEntity {
    return {
      id: admin.id,
      email: admin.email,
      displayName: admin.displayName,
      status: this.mapAdminStatusToProto(admin.status),
      passwordHash: admin.passwordHash,
      passwordAlgo: admin.passwordAlgo,
      passwordUpdatedAt: admin.passwordUpdatedAt ? { seconds: Math.floor(admin.passwordUpdatedAt.getTime() / 1000), nanos: 0 } : undefined,
      lastLoginAt: admin.lastLoginAt ? { seconds: Math.floor(admin.lastLoginAt.getTime() / 1000), nanos: 0 } : undefined,
      mfaSecret: admin.mfaSecret,
      isSuperAdmin: admin.isSuperAdmin,
      createdAt: admin.createdAt ? { seconds: Math.floor(admin.createdAt.getTime() / 1000), nanos: 0 } : undefined,
      updatedAt: admin.updatedAt ? { seconds: Math.floor(admin.updatedAt.getTime() / 1000), nanos: 0 } : undefined,
      deletedAt: admin.deletedAt ? { seconds: Math.floor(admin.deletedAt.getTime() / 1000), nanos: 0 } : undefined,
    };
  }

  // AdminStatus enum 매핑 헬퍼 메서드
  private mapAdminStatusToProto(status: any): any {
    switch (status) {
      case 'active':
        return 0; // ADMIN_STATUS_ACTIVE
      case 'locked':
        return 1; // ADMIN_STATUS_LOCKED
      case 'suspended':
        return 2; // ADMIN_STATUS_SUSPENDED
      default:
        return 0; // 기본값
    }
  }

  private mapProtoStatusToEntity(status: any): any {
    switch (status) {
      case 0: // ADMIN_STATUS_ACTIVE
        return 'active';
      case 1: // ADMIN_STATUS_LOCKED
        return 'locked';
      case 2: // ADMIN_STATUS_SUSPENDED
        return 'suspended';
      default:
        return 'active'; // 기본값
    }
  }

  private mapToAdminRoleEntity(role: Role): AdminRoleEntity {
    return {
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      createdAt: role.createdAt ? { seconds: Math.floor(role.createdAt.getTime() / 1000), nanos: 0 } : undefined,
      updatedAt: role.updatedAt ? { seconds: Math.floor(role.updatedAt.getTime() / 1000), nanos: 0 } : undefined,
      deletedAt: role.deletedAt ? { seconds: Math.floor(role.deletedAt.getTime() / 1000), nanos: 0 } : undefined,
    };
  }

  private mapToAdminPermissionEntity(permission: Permission): AdminPermissionEntity {
    return {
      id: permission.id,
      code: permission.code,
      name: permission.name,
      description: permission.description,
      createdAt: permission.createdAt ? { seconds: Math.floor(permission.createdAt.getTime() / 1000), nanos: 0 } : undefined,
      updatedAt: permission.updatedAt ? { seconds: Math.floor(permission.updatedAt.getTime() / 1000), nanos: 0 } : undefined,
      deletedAt: permission.deletedAt ? { seconds: Math.floor(permission.deletedAt.getTime() / 1000), nanos: 0 } : undefined,
    };
  }

  private mapToAdminApiKeyEntity(apiKey: AdminApiKey): AdminApiKeyEntity {
    return {
      id: apiKey.id,
      adminId: apiKey.adminId,
      name: apiKey.name,
      apiKeyHash: apiKey.apiKeyHash,
      expiresAt: apiKey.expiresAt ? { seconds: Math.floor(apiKey.expiresAt.getTime() / 1000), nanos: 0 } : undefined,
      isActive: apiKey.isActive,
      createdAt: apiKey.createdAt ? { seconds: Math.floor(apiKey.createdAt.getTime() / 1000), nanos: 0 } : undefined,
      updatedAt: apiKey.updatedAt ? { seconds: Math.floor(apiKey.updatedAt.getTime() / 1000), nanos: 0 } : undefined,
      deletedAt: apiKey.deletedAt ? { seconds: Math.floor(apiKey.deletedAt.getTime() / 1000), nanos: 0 } : undefined,
    };
  }

  private mapToAdminSessionEntity(session: AdminSession): AdminSessionEntity {
    return {
      id: session.id,
      adminId: session.adminId,
      createdAt: session.createdAt ? { seconds: Math.floor(session.createdAt.getTime() / 1000), nanos: 0 } : undefined,
      lastSeenAt: session.lastSeenAt ? { seconds: Math.floor(session.lastSeenAt.getTime() / 1000), nanos: 0 } : undefined,
      userAgent: session.userAgent || '',
      ipAddress: session.ipAddress || '',
      updatedAt: session.updatedAt ? { seconds: Math.floor(session.updatedAt.getTime() / 1000), nanos: 0 } : undefined,
      deletedAt: session.deletedAt ? { seconds: Math.floor(session.deletedAt.getTime() / 1000), nanos: 0 } : undefined,
    };
  }

  private mapToAdminLoginAttemptEntity(loginAttempt: AdminLoginAttempt): AdminLoginAttemptEntity {
    return {
      id: loginAttempt.id,
      adminId: loginAttempt.adminId || '',
      email: loginAttempt.email || '',
      success: loginAttempt.success,
      ipAddress: loginAttempt.ipAddress || '',
      userAgent: loginAttempt.userAgent || '',
      errorCode: loginAttempt.errorCode || '',
      createdAt: loginAttempt.createdAt ? { seconds: Math.floor(loginAttempt.createdAt.getTime() / 1000), nanos: 0 } : undefined,
      updatedAt: loginAttempt.updatedAt ? { seconds: Math.floor(loginAttempt.updatedAt.getTime() / 1000), nanos: 0 } : undefined,
      deletedAt: loginAttempt.deletedAt ? { seconds: Math.floor(loginAttempt.deletedAt.getTime() / 1000), nanos: 0 } : undefined,
    };
  }

  private mapToAdminAuditLogEntry(auditLog: AuditLog): AdminAuditLogEntry {
    return {
      id: auditLog.id,
      createdAt: auditLog.createdAt ? { seconds: Math.floor(auditLog.createdAt.getTime() / 1000), nanos: 0 } : undefined,
      actorAdminId: auditLog.actorAdminId || '',
      action: auditLog.action,
      resourceType: auditLog.resourceType,
      resourceId: auditLog.resourceId || '',
      description: auditLog.description || '',
      oldValue: auditLog.oldValue,
      newValue: auditLog.newValue,
      metadata: auditLog.metadata,
    };
  }
}
