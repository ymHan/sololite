import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import {
  AdminUserEntity,
  AdminEntity,
  RoleEntity,
  PermissionEntity,
  SystemConfigEntity,
  AdminAuditLogEntity,
  AdminSessionEntity,
  AdminApiKeyEntity,
  AdminLoginAttemptEntity,
  IpAccessControlEntity,
  SecurityPolicyEntity,
} from '@libs/entities/admin-service';
import { AccessType } from '@libs/entities/admin-service/ip-access-control.entity';
import { hashPassword, comparePassword } from '@libs/shared';
import {
  CreateAdminUserDto,
  UpdateAdminUserDto,
  ListAdminUsersDto,
  CreateSystemConfigDto,
  UpdateSystemConfigDto,
  ListSystemConfigsDto,
  ListAuditLogsDto,
} from '../types/admin.types';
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
import { randomBytes } from 'crypto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    // Admin Users (deprecated)
    @InjectRepository(AdminUserEntity, 'write')
    private userWriteRepository: Repository<AdminUserEntity>,
    @InjectRepository(AdminUserEntity, 'read')
    private userReadRepository: Repository<AdminUserEntity>,

    // Admins (RBAC)
    @InjectRepository(AdminEntity, 'write')
    private adminWriteRepository: Repository<AdminEntity>,
    @InjectRepository(AdminEntity, 'read')
    private adminReadRepository: Repository<AdminEntity>,

    // Roles
    @InjectRepository(RoleEntity, 'write')
    private roleWriteRepository: Repository<RoleEntity>,
    @InjectRepository(RoleEntity, 'read')
    private roleReadRepository: Repository<RoleEntity>,

    // Permissions
    @InjectRepository(PermissionEntity, 'write')
    private permissionWriteRepository: Repository<PermissionEntity>,
    @InjectRepository(PermissionEntity, 'read')
    private permissionReadRepository: Repository<PermissionEntity>,

    // System Configs
    @InjectRepository(SystemConfigEntity, 'write')
    private configWriteRepository: Repository<SystemConfigEntity>,
    @InjectRepository(SystemConfigEntity, 'read')
    private configReadRepository: Repository<SystemConfigEntity>,

    // Audit Logs
    @InjectRepository(AdminAuditLogEntity, 'write')
    private auditWriteRepository: Repository<AdminAuditLogEntity>,
    @InjectRepository(AdminAuditLogEntity, 'read')
    private auditReadRepository: Repository<AdminAuditLogEntity>,

    // Admin Sessions
    @InjectRepository(AdminSessionEntity, 'write')
    private sessionWriteRepository: Repository<AdminSessionEntity>,
    @InjectRepository(AdminSessionEntity, 'read')
    private sessionReadRepository: Repository<AdminSessionEntity>,

    // Admin API Keys
    @InjectRepository(AdminApiKeyEntity, 'write')
    private apiKeyWriteRepository: Repository<AdminApiKeyEntity>,
    @InjectRepository(AdminApiKeyEntity, 'read')
    private apiKeyReadRepository: Repository<AdminApiKeyEntity>,

    // Admin Login Attempts
    @InjectRepository(AdminLoginAttemptEntity, 'read')
    private loginAttemptReadRepository: Repository<AdminLoginAttemptEntity>,

    // IP Access Control
    @InjectRepository(IpAccessControlEntity, 'write')
    private ipAccessWriteRepository: Repository<IpAccessControlEntity>,
    @InjectRepository(IpAccessControlEntity, 'read')
    private ipAccessReadRepository: Repository<IpAccessControlEntity>,

    // Security Policies
    @InjectRepository(SecurityPolicyEntity, 'write')
    private securityPolicyWriteRepository: Repository<SecurityPolicyEntity>,
    @InjectRepository(SecurityPolicyEntity, 'read')
    private securityPolicyReadRepository: Repository<SecurityPolicyEntity>,
  ) {}

  // Admin User Management
  async createAdminUser(dto: CreateAdminUserDto): Promise<AdminUserEntity> {
    this.logger.log(`Creating admin user: ${dto.username}`);

    // Check if username or email already exists
    const existingUser = await this.userReadRepository.findOne({
      where: [{ username: dto.username }, { email: dto.email }],
    });

    if (existingUser) {
      throw new ConflictException('Username or email already exists');
    }

    const hashedPassword = await hashPassword(dto.password);

    const user = this.userWriteRepository.create({
      username: dto.username,
      email: dto.email,
      password: hashedPassword,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: dto.role,
      permissions: dto.permissions,
      createdBy: dto.createdBy,
    });

    const savedUser = await this.userWriteRepository.save(user);

    // Create audit log
    await this.createAuditLog({
      userId: dto.createdBy,
      username: 'system',
      action: 'CREATE_ADMIN_USER',
      resourceType: 'ADMIN_USER',
      resourceId: savedUser.id,
      newValues: JSON.stringify({ username: dto.username, email: dto.email, role: dto.role }),
      ipAddress: 'system',
      userAgent: 'admin-service',
      description: `Admin user ${dto.username} created`,
      isSuccess: true,
    });

    return savedUser;
  }

  async getAdminUser(id: string): Promise<AdminUserEntity> {
    this.logger.log(`Getting admin user with ID: ${id}`);

    const user = await this.userReadRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!user) {
      throw new NotFoundException(`Admin user with ID ${id} not found`);
    }

    return user;
  }

  async listAdminUsers(
    dto: ListAdminUsersDto,
  ): Promise<{ users: AdminUserEntity[]; total: number }> {
    this.logger.log(`Listing admin users with query: ${JSON.stringify(dto)}`);

    const { page = 1, limit = 10, search, role, isActive } = dto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.userReadRepository
      .createQueryBuilder('user')
      .where('user.deletedAt IS NULL');

    if (search) {
      queryBuilder.andWhere(
        '(user.username ILIKE :search OR user.email ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (role) {
      queryBuilder.andWhere('user.role = :role', { role });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('user.isActive = :isActive', { isActive });
    }

    const [users, total] = await queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { users, total };
  }

  async updateAdminUser(id: string, dto: UpdateAdminUserDto): Promise<AdminUserEntity> {
    this.logger.log(`Updating admin user with ID: ${id}`);

    const user = await this.getAdminUser(id);
    const oldValues = JSON.stringify({
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isActive: user.isActive,
    });

    Object.assign(user, {
      ...dto,
      updatedAt: new Date(),
    });

    const updatedUser = await this.userWriteRepository.save(user);

    // Create audit log
    await this.createAuditLog({
      userId: 'system',
      username: 'system',
      action: 'UPDATE_ADMIN_USER',
      resourceType: 'ADMIN_USER',
      resourceId: updatedUser.id,
      oldValues,
      newValues: JSON.stringify(dto),
      ipAddress: 'system',
      userAgent: 'admin-service',
      description: `Admin user ${user.username} updated`,
      isSuccess: true,
    });

    return updatedUser;
  }

  async deleteAdminUser(id: string): Promise<void> {
    this.logger.log(`Deleting admin user with ID: ${id}`);

    const user = await this.getAdminUser(id);

    user.deletedAt = new Date();
    await this.userWriteRepository.save(user);

    // Create audit log
    await this.createAuditLog({
      userId: 'system',
      username: 'system',
      action: 'DELETE_ADMIN_USER',
      resourceType: 'ADMIN_USER',
      resourceId: user.id,
      oldValues: JSON.stringify({ username: user.username, email: user.email }),
      ipAddress: 'system',
      userAgent: 'admin-service',
      description: `Admin user ${user.username} deleted`,
      isSuccess: true,
    });
  }

  // System Config Management
  async createSystemConfig(dto: CreateSystemConfigDto): Promise<SystemConfigEntity> {
    this.logger.log(`Creating system config: ${dto.configKey}`);

    const config = this.configWriteRepository.create({
      configKey: dto.configKey,
      category: dto.category,
      configValue: dto.configValue,
      description: dto.description,
      valueType: dto.valueType || 'string',
      isEncrypted: dto.isEncrypted || false,
    });

    return await this.configWriteRepository.save(config);
  }

  async getSystemConfig(configKey: string): Promise<SystemConfigEntity> {
    this.logger.log(`Getting system config: ${configKey}`);

    const config = await this.configReadRepository.findOne({
      where: { configKey, isActive: true },
    });

    if (!config) {
      throw new NotFoundException(`System config ${configKey} not found`);
    }

    return config;
  }

  async listSystemConfigs(
    dto: ListSystemConfigsDto,
  ): Promise<{ configs: SystemConfigEntity[]; total: number }> {
    this.logger.log(`Listing system configs with query: ${JSON.stringify(dto)}`);

    const { page = 1, limit = 10, category, search } = dto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.configReadRepository
      .createQueryBuilder('config')
      .where('config.isActive = true');

    if (category) {
      queryBuilder.andWhere('config.category = :category', { category });
    }

    if (search) {
      queryBuilder.andWhere(
        '(config.configKey ILIKE :search OR config.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const [configs, total] = await queryBuilder
      .orderBy('config.configKey', 'ASC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { configs, total };
  }

  async updateSystemConfig(
    configKey: string,
    dto: UpdateSystemConfigDto,
  ): Promise<SystemConfigEntity> {
    this.logger.log(`Updating system config: ${configKey}`);

    const config = await this.getSystemConfig(configKey);

    Object.assign(config, {
      ...dto,
      version: config.version + 1,
      updatedAt: new Date(),
    });

    return await this.configWriteRepository.save(config);
  }

  // Audit Log Management
  async listAuditLogs(
    dto: ListAuditLogsDto,
  ): Promise<{ logs: AdminAuditLogEntity[]; total: number }> {
    this.logger.log(`Listing audit logs with query: ${JSON.stringify(dto)}`);

    const { page = 1, limit = 10, userId, action, resourceType, startDate, endDate } = dto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.auditReadRepository.createQueryBuilder('log');

    if (userId) {
      queryBuilder.andWhere('log.userId = :userId', { userId });
    }

    if (action) {
      queryBuilder.andWhere('log.action = :action', { action });
    }

    if (resourceType) {
      queryBuilder.andWhere('log.resourceType = :resourceType', { resourceType });
    }

    if (startDate) {
      queryBuilder.andWhere('log.createdAt >= :startDate', { startDate });
    }

    if (endDate) {
      queryBuilder.andWhere('log.createdAt <= :endDate', { endDate });
    }

    const [logs, total] = await queryBuilder
      .orderBy('log.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { logs, total };
  }

  private async createAuditLog(data: {
    userId: string;
    username: string;
    action: string;
    resourceType: string;
    resourceId: string;
    oldValues?: string;
    newValues?: string;
    ipAddress: string;
    userAgent: string;
    description?: string;
    isSuccess: boolean;
    errorMessage?: string;
  }): Promise<AdminAuditLogEntity> {
    const auditLog = this.auditWriteRepository.create({
      ...data,
    });

    return await this.auditWriteRepository.save(auditLog);
  }

  /**
   * Auth Service에서 호출하는 Admin 검증 메서드
   * @param email Admin 이메일
   * @param password 비밀번호
   * @returns Admin 정보 및 권한 목록
   */
  async validateAdmin(
    email: string,
    password: string,
  ): Promise<{
    admin: AdminEntity;
    permissions: string[];
  }> {
    this.logger.log(`Validating admin: ${email}`);

    // 1. Admin 조회 (roles와 permissions 포함)
    const admin = await this.adminReadRepository.findOne({
      where: { email, deletedAt: IsNull() },
      relations: ['roles', 'roles.permissions'],
    });

    if (!admin) {
      this.logger.warn(`Admin not found: ${email}`);
      throw new UnauthorizedException('Invalid credentials');
    }

    // 2. 계정 상태 확인
    if (admin.status === 'locked') {
      throw new UnauthorizedException('Account is locked');
    }

    if (admin.status === 'suspended') {
      throw new UnauthorizedException('Account is suspended');
    }

    if (admin.status !== 'active') {
      throw new UnauthorizedException('Account is not active');
    }

    // 3. 비밀번호 검증
    const isPasswordValid = await comparePassword(password, admin.passwordHash);
    if (!isPasswordValid) {
      this.logger.warn(`Invalid password for admin: ${email}`);
      throw new UnauthorizedException('Invalid credentials');
    }

    this.logger.log(
      `Admin roles type: ${typeof admin.roles}, isArray: ${Array.isArray(admin.roles)}, value: ${JSON.stringify(admin.roles)?.substring(0, 200)}`,
    );

    // 4. 권한 목록 추출
    const permissions: string[] = [];
    if (admin.roles && Array.isArray(admin.roles)) {
      this.logger.log(`Processing ${admin.roles.length} roles`);
      for (const role of admin.roles as Array<{ permissions?: Array<{ code: string }> }>) {
        const permCount = role.permissions ? role.permissions.length : 0;
        this.logger.log(`Role has ${permCount} permissions`);
        if (role.permissions && Array.isArray(role.permissions)) {
          for (const permission of role.permissions) {
            if (permission.code && !permissions.includes(permission.code)) {
              permissions.push(permission.code);
            }
          }
        }
      }
    }

    this.logger.log(
      `Admin validated successfully: ${email} with ${permissions.length} permissions`,
    );

    return { admin, permissions };
  }

  // =====================================================================
  // Permissions Management
  // =====================================================================

  async createPermission(dto: CreatePermissionDto): Promise<PermissionEntity> {
    this.logger.log(`Creating permission: ${dto.code}`);

    const existing = await this.permissionReadRepository.findOne({
      where: { code: dto.code, deletedAt: IsNull() },
    });

    if (existing) {
      throw new ConflictException(`Permission with code ${dto.code} already exists`);
    }

    const permission = this.permissionWriteRepository.create({
      code: dto.code,
      name: dto.name,
      description: dto.description,
      category: dto.resource, // resource → category
      isSystemPermission: dto.isSystem || false,
      createdById: dto.createdBy,
    });

    return await this.permissionWriteRepository.save(permission);
  }

  async listPermissions(
    dto: ListPermissionsDto,
  ): Promise<{ permissions: PermissionEntity[]; total: number }> {
    this.logger.log(`Listing permissions with filters: ${JSON.stringify(dto)}`);

    const page = dto.page || 1;
    const limit = dto.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.permissionReadRepository
      .createQueryBuilder('permission')
      .where('permission.deletedAt IS NULL');

    if (dto.search) {
      queryBuilder.andWhere(
        '(permission.code ILIKE :search OR permission.name ILIKE :search OR permission.description ILIKE :search)',
        { search: `%${dto.search}%` },
      );
    }

    if (dto.resource) {
      queryBuilder.andWhere('permission.category = :category', { category: dto.resource });
    }

    if (dto.isSystem !== undefined) {
      queryBuilder.andWhere('permission.isSystemPermission = :isSystem', {
        isSystem: dto.isSystem,
      });
    }

    const [permissions, total] = await queryBuilder
      .orderBy('permission.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { permissions, total };
  }

  async getPermission(id: string): Promise<PermissionEntity> {
    this.logger.log(`Getting permission: ${id}`);

    const permission = await this.permissionReadRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!permission) {
      throw new NotFoundException(`Permission with ID ${id} not found`);
    }

    return permission;
  }

  async updatePermission(id: string, dto: UpdatePermissionDto): Promise<PermissionEntity> {
    this.logger.log(`Updating permission: ${id}`);

    const permission = await this.getPermission(id);

    if (dto.name) permission.name = dto.name;
    if (dto.description !== undefined) permission.description = dto.description;
    if (dto.resource !== undefined) permission.category = dto.resource;

    return await this.permissionWriteRepository.save(permission);
  }

  async deletePermission(id: string): Promise<void> {
    this.logger.log(`Deleting permission: ${id}`);

    const permission = await this.getPermission(id);

    if (permission.isSystemPermission) {
      throw new ConflictException('Cannot delete system permission');
    }

    permission.deletedAt = new Date();
    await this.permissionWriteRepository.save(permission);
  }

  // =====================================================================
  // Roles Management
  // =====================================================================

  async createRole(dto: CreateRoleDto): Promise<RoleEntity> {
    this.logger.log(`Creating role: ${dto.code}`);

    const existing = await this.roleReadRepository.findOne({
      where: { code: dto.code, deletedAt: IsNull() },
    });

    if (existing) {
      throw new ConflictException(`Role with code ${dto.code} already exists`);
    }

    const role = this.roleWriteRepository.create({
      code: dto.code,
      name: dto.name,
      description: dto.description,
      isSystemRole: dto.isSystem || false,
      priority: dto.level || 0,
      createdById: dto.createdBy,
    });

    return await this.roleWriteRepository.save(role);
  }

  async listRoles(dto: ListRolesDto): Promise<{ roles: RoleEntity[]; total: number }> {
    this.logger.log(`Listing roles with filters: ${JSON.stringify(dto)}`);

    const page = dto.page || 1;
    const limit = dto.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.roleReadRepository
      .createQueryBuilder('role')
      .where('role.deletedAt IS NULL');

    if (dto.search) {
      queryBuilder.andWhere(
        '(role.code ILIKE :search OR role.name ILIKE :search OR role.description ILIKE :search)',
        { search: `%${dto.search}%` },
      );
    }

    if (dto.isSystem !== undefined) {
      queryBuilder.andWhere('role.isSystemRole = :isSystem', { isSystem: dto.isSystem });
    }

    const [roles, total] = await queryBuilder
      .orderBy('role.priority', 'DESC')
      .addOrderBy('role.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { roles, total };
  }

  async getRole(id: string): Promise<RoleEntity> {
    this.logger.log(`Getting role: ${id}`);

    const role = await this.roleReadRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return role;
  }

  async updateRole(id: string, dto: UpdateRoleDto): Promise<RoleEntity> {
    this.logger.log(`Updating role: ${id}`);

    const role = await this.getRole(id);

    if (role.isSystemRole) {
      throw new ConflictException('Cannot update system role');
    }

    if (dto.name) role.name = dto.name;
    if (dto.description !== undefined) role.description = dto.description;
    if (dto.level !== undefined) role.priority = dto.level;

    return await this.roleWriteRepository.save(role);
  }

  async deleteRole(id: string): Promise<void> {
    this.logger.log(`Deleting role: ${id}`);

    const role = await this.getRole(id);

    if (role.isSystemRole) {
      throw new ConflictException('Cannot delete system role');
    }

    role.deletedAt = new Date();
    await this.roleWriteRepository.save(role);
  }

  async getRolePermissions(roleId: string): Promise<PermissionEntity[]> {
    this.logger.log(`Getting permissions for role: ${roleId}`);

    const role = await this.roleReadRepository.findOne({
      where: { id: roleId, deletedAt: IsNull() },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${roleId} not found`);
    }

    return (role.permissions || []) as PermissionEntity[];
  }

  async addPermissionsToRole(roleId: string, dto: AddPermissionsToRoleDto): Promise<RoleEntity> {
    this.logger.log(`Adding ${dto.permissionIds.length} permissions to role: ${roleId}`);

    const role = await this.roleWriteRepository.findOne({
      where: { id: roleId, deletedAt: IsNull() },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${roleId} not found`);
    }

    if (role.isSystemRole) {
      throw new ConflictException('Cannot modify system role permissions');
    }

    const permissions = await this.permissionReadRepository.find({
      where: dto.permissionIds.map((id) => ({ id, deletedAt: IsNull() })),
    });

    if (permissions.length !== dto.permissionIds.length) {
      throw new NotFoundException('One or more permissions not found');
    }

    // Add new permissions (avoid duplicates)
    const existingPermissionIds = new Set(
      (role.permissions || []).map((p: PermissionEntity) => p.id),
    );
    const newPermissions = permissions.filter((p) => !existingPermissionIds.has(p.id));

    if (newPermissions.length === 0) {
      throw new ConflictException('All permissions already assigned to this role');
    }

    role.permissions = [...(role.permissions || []), ...newPermissions];
    return await this.roleWriteRepository.save(role);
  }

  async removePermissionFromRole(roleId: string, permissionId: string): Promise<void> {
    this.logger.log(`Removing permission ${permissionId} from role: ${roleId}`);

    const role = await this.roleWriteRepository.findOne({
      where: { id: roleId, deletedAt: IsNull() },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${roleId} not found`);
    }

    if (role.isSystemRole) {
      throw new ConflictException('Cannot modify system role permissions');
    }

    const permissions = (role.permissions || []) as PermissionEntity[];
    const updatedPermissions = permissions.filter((p) => p.id !== permissionId);

    if (updatedPermissions.length === permissions.length) {
      throw new NotFoundException(`Permission ${permissionId} not found in role`);
    }

    role.permissions = updatedPermissions;
    await this.roleWriteRepository.save(role);
  }

  // =====================================================================
  // Admin-Role Mapping
  // =====================================================================

  async getAdminRoles(adminId: string): Promise<RoleEntity[]> {
    this.logger.log(`Getting roles for admin: ${adminId}`);

    const admin = await this.adminReadRepository.findOne({
      where: { id: adminId, deletedAt: IsNull() },
      relations: ['roles'],
    });

    if (!admin) {
      throw new NotFoundException(`Admin with ID ${adminId} not found`);
    }

    return (admin.roles || []) as RoleEntity[];
  }

  async assignRolesToAdmin(adminId: string, dto: AssignRolesToAdminDto): Promise<AdminEntity> {
    this.logger.log(`Assigning ${dto.roleIds.length} roles to admin: ${adminId}`);

    const admin = await this.adminWriteRepository.findOne({
      where: { id: adminId, deletedAt: IsNull() },
      relations: ['roles'],
    });

    if (!admin) {
      throw new NotFoundException(`Admin with ID ${adminId} not found`);
    }

    const roles = await this.roleReadRepository.find({
      where: dto.roleIds.map((id) => ({ id, deletedAt: IsNull() })),
    });

    if (roles.length !== dto.roleIds.length) {
      throw new NotFoundException('One or more roles not found');
    }

    // Add new roles (avoid duplicates)
    const existingRoleIds = new Set((admin.roles || []).map((r: unknown) => (r as RoleEntity).id));
    const newRoles = roles.filter((r) => !existingRoleIds.has(r.id));

    if (newRoles.length === 0) {
      throw new ConflictException('All roles already assigned to this admin');
    }

    admin.roles = [...(admin.roles || []), ...newRoles];
    return await this.adminWriteRepository.save(admin);
  }

  async removeRoleFromAdmin(adminId: string, roleId: string): Promise<void> {
    this.logger.log(`Removing role ${roleId} from admin: ${adminId}`);

    const admin = await this.adminWriteRepository.findOne({
      where: { id: adminId, deletedAt: IsNull() },
      relations: ['roles'],
    });

    if (!admin) {
      throw new NotFoundException(`Admin with ID ${adminId} not found`);
    }

    const roles = (admin.roles || []) as RoleEntity[];
    const updatedRoles = roles.filter((r) => r.id !== roleId);

    if (updatedRoles.length === roles.length) {
      throw new NotFoundException(`Role ${roleId} not found in admin`);
    }

    admin.roles = updatedRoles;
    await this.adminWriteRepository.save(admin);
  }

  // =====================================================================
  // Admin Management (RBAC)
  // =====================================================================

  async createAdmin(dto: CreateAdminDto): Promise<AdminEntity> {
    this.logger.log(`Creating admin (RBAC): ${dto.email}`);

    const existing = await this.adminReadRepository.findOne({
      where: { email: dto.email, deletedAt: IsNull() },
    });

    if (existing) {
      throw new ConflictException(`Admin with email ${dto.email} already exists`);
    }

    const passwordHash = await hashPassword(dto.password);

    const admin = this.adminWriteRepository.create({
      email: dto.email,
      passwordHash,
      displayName: dto.name,
      status: dto.status,
    });

    if (dto.createdBy) {
      admin.createdBy = dto.createdBy;
    }

    return await this.adminWriteRepository.save(admin);
  }

  async listAdmins(dto: ListAdminsDto): Promise<{ admins: AdminEntity[]; total: number }> {
    this.logger.log(`Listing admins with filters: ${JSON.stringify(dto)}`);

    const page = dto.page || 1;
    const limit = dto.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.adminReadRepository
      .createQueryBuilder('admin')
      .where('admin.deletedAt IS NULL');

    if (dto.search) {
      queryBuilder.andWhere('(admin.displayName ILIKE :search OR admin.email ILIKE :search)', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status) {
      queryBuilder.andWhere('admin.status = :status', { status: dto.status });
    }

    const [admins, total] = await queryBuilder
      .orderBy('admin.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { admins, total };
  }

  async getAdmin(id: string): Promise<AdminEntity> {
    this.logger.log(`Getting admin: ${id}`);

    const admin = await this.adminReadRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['roles'],
    });

    if (!admin) {
      throw new NotFoundException(`Admin with ID ${id} not found`);
    }

    return admin;
  }

  async updateAdmin(id: string, dto: UpdateAdminDto): Promise<AdminEntity> {
    this.logger.log(`Updating admin: ${id}`);

    const admin = await this.getAdmin(id);

    if (dto.name) admin.displayName = dto.name;
    if (dto.status) admin.status = dto.status;

    return await this.adminWriteRepository.save(admin);
  }

  async deleteAdmin(id: string): Promise<void> {
    this.logger.log(`Deleting admin: ${id}`);

    const admin = await this.getAdmin(id);

    admin.deletedAt = new Date();
    await this.adminWriteRepository.save(admin);
  }

  // =====================================================================
  // Admin Sessions
  // =====================================================================

  async listSessions(
    dto: ListSessionsDto,
  ): Promise<{ sessions: AdminSessionEntity[]; total: number }> {
    this.logger.log(`Listing sessions with filters: ${JSON.stringify(dto)}`);

    const page = dto.page || 1;
    const limit = dto.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.sessionReadRepository.createQueryBuilder('session');

    if (dto.adminId) {
      queryBuilder.where('session.adminId = :adminId', { adminId: dto.adminId });
    }

    if (dto.isActive !== undefined) {
      queryBuilder.andWhere('session.isActive = :isActive', { isActive: dto.isActive });
    }

    const [sessions, total] = await queryBuilder
      .orderBy('session.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { sessions, total };
  }

  async getSession(id: string): Promise<AdminSessionEntity> {
    this.logger.log(`Getting session: ${id}`);

    const session = await this.sessionReadRepository.findOne({
      where: { id },
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${id} not found`);
    }

    return session;
  }

  async deleteSession(id: string): Promise<void> {
    this.logger.log(`Deleting session (revoke): ${id}`);

    await this.sessionWriteRepository.delete(id);
  }

  // =====================================================================
  // Admin API Keys
  // =====================================================================

  async createApiKey(
    dto: CreateApiKeyDto,
  ): Promise<{ apiKey: AdminApiKeyEntity; plainKey: string }> {
    this.logger.log(`Creating API key: ${dto.name} for admin: ${dto.adminId}`);

    const _admin = await this.getAdmin(dto.adminId);

    // Generate random API key
    const plainKey = `sk_${randomBytes(32).toString('hex')}`;
    const apiKeyHash = await hashPassword(plainKey);
    const apiKeyPrefix = plainKey.substring(0, 10);

    const expiresAt = dto.expiresInDays
      ? new Date(Date.now() + dto.expiresInDays * 24 * 60 * 60 * 1000)
      : null;

    const apiKey = this.apiKeyWriteRepository.create({
      adminId: dto.adminId,
      apiKeyHash,
      apiKeyPrefix,
      name: dto.name,
      scopes: dto.scopes || [],
      expiresAt,
    });

    const saved = await this.apiKeyWriteRepository.save(apiKey);

    return { apiKey: saved, plainKey };
  }

  async listApiKeys(
    adminId?: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ apiKeys: AdminApiKeyEntity[]; total: number }> {
    this.logger.log(`Listing API keys for admin: ${adminId}`);

    const skip = (page - 1) * limit;

    const queryBuilder = this.apiKeyReadRepository
      .createQueryBuilder('key')
      .where('key.deletedAt IS NULL');

    if (adminId) {
      queryBuilder.andWhere('key.adminId = :adminId', { adminId });
    }

    const [apiKeys, total] = await queryBuilder
      .orderBy('key.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { apiKeys, total };
  }

  async getApiKey(id: string): Promise<AdminApiKeyEntity> {
    this.logger.log(`Getting API key: ${id}`);

    const apiKey = await this.apiKeyReadRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!apiKey) {
      throw new NotFoundException(`API key with ID ${id} not found`);
    }

    return apiKey;
  }

  async updateApiKey(id: string, dto: UpdateApiKeyDto): Promise<AdminApiKeyEntity> {
    this.logger.log(`Updating API key: ${id}`);

    const apiKey = await this.getApiKey(id);

    if (dto.name) apiKey.name = dto.name;
    if (dto.scopes) apiKey.scopes = dto.scopes;
    if (dto.isActive !== undefined) apiKey.isActive = dto.isActive;

    return await this.apiKeyWriteRepository.save(apiKey);
  }

  async deleteApiKey(id: string): Promise<void> {
    this.logger.log(`Deleting API key: ${id}`);

    const apiKey = await this.getApiKey(id);

    apiKey.deletedAt = new Date();
    await this.apiKeyWriteRepository.save(apiKey);
  }

  // =====================================================================
  // Login Attempts
  // =====================================================================

  async listLoginAttempts(
    dto: ListLoginAttemptsDto,
  ): Promise<{ attempts: AdminLoginAttemptEntity[]; total: number }> {
    this.logger.log(`Listing login attempts with filters: ${JSON.stringify(dto)}`);

    const page = dto.page || 1;
    const limit = dto.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.loginAttemptReadRepository.createQueryBuilder('attempt');

    if (dto.email) {
      queryBuilder.where('attempt.email = :email', { email: dto.email });
    }

    if (dto.adminId) {
      queryBuilder.andWhere('attempt.adminId = :adminId', { adminId: dto.adminId });
    }

    if (dto.success !== undefined) {
      queryBuilder.andWhere('attempt.success = :success', { success: dto.success });
    }

    const [attempts, total] = await queryBuilder
      .orderBy('attempt.attemptedAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { attempts, total };
  }

  async getLoginAttempt(id: string): Promise<AdminLoginAttemptEntity> {
    this.logger.log(`Getting login attempt: ${id}`);

    const attempt = await this.loginAttemptReadRepository.findOne({
      where: { id },
    });

    if (!attempt) {
      throw new NotFoundException(`Login attempt with ID ${id} not found`);
    }

    return attempt;
  }

  // =====================================================================
  // IP Access Control
  // =====================================================================

  async createIpAccessControl(dto: CreateIpAccessControlDto): Promise<IpAccessControlEntity> {
    this.logger.log(`Creating IP access control: ${dto.ipAddress}`);

    const ipControl = this.ipAccessWriteRepository.create({
      ipAddress: dto.ipAddress,
      accessType: dto.ruleType === 'whitelist' ? AccessType.WHITELIST : AccessType.BLACKLIST,
      reason: dto.description,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
      createdById: dto.createdBy,
    });

    return await this.ipAccessWriteRepository.save(ipControl);
  }

  async listIpAccessControls(
    page: number = 1,
    limit: number = 20,
    ruleType?: string,
  ): Promise<{ controls: IpAccessControlEntity[]; total: number }> {
    this.logger.log(`Listing IP access controls`);

    const skip = (page - 1) * limit;

    const queryBuilder = this.ipAccessReadRepository
      .createQueryBuilder('control')
      .where('control.deletedAt IS NULL');

    if (ruleType) {
      queryBuilder.andWhere('control.accessType = :accessType', { accessType: ruleType });
    }

    const [controls, total] = await queryBuilder
      .orderBy('control.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { controls, total };
  }

  async getIpAccessControl(id: string): Promise<IpAccessControlEntity> {
    this.logger.log(`Getting IP access control: ${id}`);

    const control = await this.ipAccessReadRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!control) {
      throw new NotFoundException(`IP access control with ID ${id} not found`);
    }

    return control;
  }

  async updateIpAccessControl(
    id: string,
    dto: UpdateIpAccessControlDto,
  ): Promise<IpAccessControlEntity> {
    this.logger.log(`Updating IP access control: ${id}`);

    const control = await this.getIpAccessControl(id);

    if (dto.description !== undefined) control.reason = dto.description;
    if (dto.isActive !== undefined) control.isActive = dto.isActive;

    return await this.ipAccessWriteRepository.save(control);
  }

  async deleteIpAccessControl(id: string): Promise<void> {
    this.logger.log(`Deleting IP access control: ${id}`);

    const control = await this.getIpAccessControl(id);

    control.deletedAt = new Date();
    await this.ipAccessWriteRepository.save(control);
  }

  // =====================================================================
  // Security Policies
  // =====================================================================

  async createSecurityPolicy(dto: CreateSecurityPolicyDto): Promise<SecurityPolicyEntity> {
    this.logger.log(`Creating security policy: ${dto.policyKey}`);

    const existing = await this.securityPolicyReadRepository.findOne({
      where: { name: dto.policyKey },
    });

    if (existing) {
      throw new ConflictException(`Security policy with key ${dto.policyKey} already exists`);
    }

    const policy = this.securityPolicyWriteRepository.create({
      name: dto.policyKey,
      policyType: 'custom',
      config: JSON.parse(dto.policyValue),
      description: dto.description,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
      createdById: dto.updatedBy,
    });

    return await this.securityPolicyWriteRepository.save(policy);
  }

  async listSecurityPolicies(
    page: number = 1,
    limit: number = 20,
  ): Promise<{ policies: SecurityPolicyEntity[]; total: number }> {
    this.logger.log(`Listing security policies`);

    const skip = (page - 1) * limit;

    const [policies, total] = await this.securityPolicyReadRepository.findAndCount({
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return { policies, total };
  }

  async getSecurityPolicy(key: string): Promise<SecurityPolicyEntity> {
    this.logger.log(`Getting security policy: ${key}`);

    const policy = await this.securityPolicyReadRepository.findOne({
      where: { name: key },
    });

    if (!policy) {
      throw new NotFoundException(`Security policy with key ${key} not found`);
    }

    return policy;
  }

  async updateSecurityPolicy(
    key: string,
    dto: UpdateSecurityPolicyDto,
  ): Promise<SecurityPolicyEntity> {
    this.logger.log(`Updating security policy: ${key}`);

    const policy = await this.getSecurityPolicy(key);

    if (dto.policyValue) policy.config = JSON.parse(dto.policyValue);
    if (dto.description !== undefined) policy.description = dto.description;
    if (dto.isActive !== undefined) policy.isActive = dto.isActive;

    return await this.securityPolicyWriteRepository.save(policy);
  }

  async deleteSecurityPolicy(key: string): Promise<void> {
    this.logger.log(`Deleting security policy: ${key}`);

    const policy = await this.getSecurityPolicy(key);

    await this.securityPolicyWriteRepository.remove(policy);
  }
}
