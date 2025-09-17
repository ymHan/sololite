import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import {
  AdminService,
  RoleService,
  PermissionService,
  AdminApiKeyService,
  AdminSessionService,
  AdminLoginAttemptService,
  AuditLogService,
  SecurityPolicyService,
  IpAccessControlService,
} from '../services';
import {
  CreateAdminDto,
  UpdateAdminDto,
  ListAdminsDto,
  LoginDto,
  CreateRoleDto,
  UpdateRoleDto,
  ListRolesDto,
  CreatePermissionDto,
  UpdatePermissionDto,
  ListPermissionsDto,
  CreateAdminApiKeyDto,
  UpdateAdminApiKeyDto,
  ListAdminApiKeysDto,
  ListAdminSessionsDto,
  ListAdminLoginAttemptsDto,
  ListAuditLogsDto,
  ApproveAdminDto,
  LockAdminDto,
  UnlockAdminDto,
  CreateSecurityPolicyDto,
  UpdateSecurityPolicyDto,
  ListSecurityPoliciesDto,
  CreateIpAccessControlDto,
  UpdateIpAccessControlDto,
  ListIpAccessControlDto,
  CheckIpAccessDto,
} from '../dto';

@Controller()
export class AdminController {
  private readonly logger = new Logger(AdminController.name);

  constructor(
    private readonly adminService: AdminService,
    private readonly roleService: RoleService,
    private readonly permissionService: PermissionService,
    private readonly adminApiKeyService: AdminApiKeyService,
    private readonly adminSessionService: AdminSessionService,
    private readonly adminLoginAttemptService: AdminLoginAttemptService,
    private readonly auditLogService: AuditLogService,
    private readonly securityPolicyService: SecurityPolicyService,
    private readonly ipAccessControlService: IpAccessControlService,
  ) {}

  // =============================================================================
  // 관리자 계정 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'CreateAdmin')
  async createAdmin(data: any) {
    this.logger.debug(`Creating admin: ${data.email}`);
    
    try {
      const createAdminDto: CreateAdminDto = {
        email: data.email,
        displayName: data.display_name,
        password: data.password_hash, // 실제로는 평문 비밀번호를 받아야 함
        status: data.status,
        isSuperAdmin: data.is_super_admin,
        mfaSecret: data.mfa_secret,
      };

      const admin = await this.adminService.create(createAdminDto);
      
      return {
        admin: this.mapAdminToProto(admin),
        message: 'Admin created successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to create admin: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'GetAdmin')
  async getAdmin(data: { id: string }) {
    this.logger.debug(`Getting admin: ${data.id}`);
    
    try {
      const admin = await this.adminService.findOne(data.id);
      return {
        admin: this.mapAdminToProto(admin),
      };
    } catch (error) {
      this.logger.error(`Failed to get admin: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListAdmins')
  async listAdmins(data: any) {
    this.logger.debug(`Listing admins with filters`);
    
    try {
      const listAdminsDto: ListAdminsDto = {
        page: data.page || 1,
        pageSize: data.page_size || 20,
        status: data.status,
        isSuperAdmin: data.is_super_admin,
        search: data.search,
      };

      const admins = await this.adminService.findAll(listAdminsDto);
      
      return {
        admins: admins.map(admin => this.mapAdminToProto(admin)),
      };
    } catch (error) {
      this.logger.error(`Failed to list admins: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'UpdateAdmin')
  async updateAdmin(data: any) {
    this.logger.debug(`Updating admin: ${data.id}`);
    
    try {
      const updateAdminDto: UpdateAdminDto = {
        email: data.email,
        displayName: data.display_name,
        status: data.status,
        isSuperAdmin: data.is_super_admin,
        mfaSecret: data.mfa_secret,
      };

      const admin = await this.adminService.update(data.id, updateAdminDto);
      
      return {
        admin: this.mapAdminToProto(admin),
        message: 'Admin updated successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to update admin: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'DeleteAdmin')
  async deleteAdmin(data: { id: string }) {
    this.logger.debug(`Deleting admin: ${data.id}`);
    
    try {
      await this.adminService.remove(data.id);
      return {
        message: 'Admin deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete admin: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ApproveAdmin')
  async approveAdmin(data: any) {
    this.logger.debug(`Approving admin: ${data.admin_id}`);
    
    try {
      const approveAdminDto: ApproveAdminDto = {
        adminId: data.admin_id,
        reason: data.reason,
      };

      const admin = await this.adminService.approveAdmin(approveAdminDto);
      
      return {
        admin: this.mapAdminToProto(admin),
        message: 'Admin approved successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to approve admin: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'LockAdmin')
  async lockAdmin(data: any) {
    this.logger.debug(`Locking admin: ${data.admin_id}`);
    
    try {
      const lockAdminDto: LockAdminDto = {
        adminId: data.admin_id,
        durationMinutes: data.duration_minutes,
        reason: data.reason,
      };

      const admin = await this.adminService.lockAdminWithDuration(lockAdminDto);
      
      return {
        admin: this.mapAdminToProto(admin),
        message: 'Admin locked successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to lock admin: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'UnlockAdmin')
  async unlockAdmin(data: any) {
    this.logger.debug(`Unlocking admin: ${data.admin_id}`);
    
    try {
      const unlockAdminDto: UnlockAdminDto = {
        adminId: data.admin_id,
        reason: data.reason,
      };

      const admin = await this.adminService.unlockAdminWithReason(unlockAdminDto);
      
      return {
        admin: this.mapAdminToProto(admin),
        message: 'Admin unlocked successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to unlock admin: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'LoginAdmin')
  async loginAdmin(data: any) {
    this.logger.debug(`Login attempt for admin: ${data.email}`);
    
    try {
      const loginDto: LoginDto = {
        email: data.email,
        password: data.password,
        mfaCode: data.mfa_code,
        ipAddress: data.ip_address,
        userAgent: data.user_agent,
        deviceFingerprint: data.device_fingerprint,
      };

      // IP 접근 제어 확인
      if (loginDto.ipAddress) {
        const ipAccess = await this.ipAccessControlService.checkIpAccess({
          ipAddress: loginDto.ipAddress,
        });
        
        if (!ipAccess.allowed) {
          return {
            success: false,
            message: ipAccess.reason || 'IP access denied',
            error_code: 'IP_BLOCKED',
          };
        }
      }

      // 관리자 인증
      const admin = await this.adminService.validateCredentials(loginDto);
      
      if (!admin) {
        // 로그인 시도 기록
        await this.adminLoginAttemptService.recordFailedLogin(
          loginDto.email,
          'INVALID_CREDENTIALS',
          loginDto.ipAddress,
          loginDto.userAgent,
        );
        
        return {
          success: false,
          message: 'Invalid credentials',
          error_code: 'INVALID_CREDENTIALS',
        };
      }

      // 계정 상태 확인
      const lockStatus = await this.adminService.checkAccountLock(admin);
      if (lockStatus.isLocked) {
        await this.adminLoginAttemptService.recordFailedLogin(
          loginDto.email,
          'ACCOUNT_LOCKED',
          loginDto.ipAddress,
          loginDto.userAgent,
        );
        
        return {
          success: false,
          message: lockStatus.reason,
          error_code: 'ACCOUNT_LOCKED',
        };
      }

      // 성공적인 로그인 기록
      await this.adminLoginAttemptService.recordSuccessfulLogin(
        admin.id,
        loginDto.email,
        loginDto.ipAddress,
        loginDto.userAgent,
      );

      // 세션 생성
      const session = await this.adminSessionService.create({
        adminId: admin.id,
        userAgent: loginDto.userAgent,
        ipAddress: loginDto.ipAddress,
      });

      // 마지막 로그인 업데이트
      await this.adminService.updateLastLogin(admin.id);

      return {
        success: true,
        message: 'Login successful',
        admin: this.mapAdminToProto(admin),
        session: this.mapSessionToProto(session),
      };
    } catch (error) {
      this.logger.error(`Failed to login admin: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // 관리자 역할 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'CreateAdminRole')
  async createAdminRole(data: any) {
    this.logger.debug(`Creating role: ${data.code}`);
    
    try {
      const createRoleDto: CreateRoleDto = {
        code: data.code,
        name: data.name,
        description: data.description,
      };

      const role = await this.roleService.create(createRoleDto);
      
      return {
        role: this.mapRoleToProto(role),
        message: 'Role created successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to create role: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'GetAdminRole')
  async getAdminRole(data: { id: string }) {
    this.logger.debug(`Getting role: ${data.id}`);
    
    try {
      const role = await this.roleService.findOne(data.id);
      return {
        role: this.mapRoleToProto(role),
      };
    } catch (error) {
      this.logger.error(`Failed to get role: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListAdminRoles')
  async listAdminRoles(data: any) {
    this.logger.debug(`Listing roles`);
    
    try {
      const listRolesDto: ListRolesDto = {
        page: data.page || 1,
        pageSize: data.page_size || 20,
        search: data.search,
      };

      const roles = await this.roleService.findAll(listRolesDto);
      
      return {
        roles: roles.map(role => this.mapRoleToProto(role)),
      };
    } catch (error) {
      this.logger.error(`Failed to list roles: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'UpdateAdminRole')
  async updateAdminRole(data: any) {
    this.logger.debug(`Updating role: ${data.id}`);
    
    try {
      const updateRoleDto: UpdateRoleDto = {
        code: data.code,
        name: data.name,
        description: data.description,
      };

      const role = await this.roleService.update(data.id, updateRoleDto);
      
      return {
        role: this.mapRoleToProto(role),
        message: 'Role updated successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to update role: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'DeleteAdminRole')
  async deleteAdminRole(data: { id: string }) {
    this.logger.debug(`Deleting role: ${data.id}`);
    
    try {
      await this.roleService.remove(data.id);
      return {
        message: 'Role deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete role: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // 관리자 권한 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'CreateAdminPermission')
  async createAdminPermission(data: any) {
    this.logger.debug(`Creating permission: ${data.code}`);
    
    try {
      const createPermissionDto: CreatePermissionDto = {
        code: data.code,
        name: data.name,
        description: data.description,
      };

      const permission = await this.permissionService.create(createPermissionDto);
      
      return {
        permission: this.mapPermissionToProto(permission),
        message: 'Permission created successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to create permission: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'GetAdminPermission')
  async getAdminPermission(data: { id: string }) {
    this.logger.debug(`Getting permission: ${data.id}`);
    
    try {
      const permission = await this.permissionService.findOne(data.id);
      return {
        permission: this.mapPermissionToProto(permission),
      };
    } catch (error) {
      this.logger.error(`Failed to get permission: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListAdminPermissions')
  async listAdminPermissions(data: any) {
    this.logger.debug(`Listing permissions`);
    
    try {
      const listPermissionsDto: ListPermissionsDto = {
        page: data.page || 1,
        pageSize: data.page_size || 20,
        search: data.search,
      };

      const permissions = await this.permissionService.findAll(listPermissionsDto);
      
      return {
        permissions: permissions.map(permission => this.mapPermissionToProto(permission)),
      };
    } catch (error) {
      this.logger.error(`Failed to list permissions: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'UpdateAdminPermission')
  async updateAdminPermission(data: any) {
    this.logger.debug(`Updating permission: ${data.id}`);
    
    try {
      const updatePermissionDto: UpdatePermissionDto = {
        code: data.code,
        name: data.name,
        description: data.description,
      };

      const permission = await this.permissionService.update(data.id, updatePermissionDto);
      
      return {
        permission: this.mapPermissionToProto(permission),
        message: 'Permission updated successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to update permission: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'DeleteAdminPermission')
  async deleteAdminPermission(data: { id: string }) {
    this.logger.debug(`Deleting permission: ${data.id}`);
    
    try {
      await this.permissionService.remove(data.id);
      return {
        message: 'Permission deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete permission: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // 관리자 API 키 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'CreateAdminApiKey')
  async createAdminApiKey(data: any) {
    this.logger.debug(`Creating API key for admin: ${data.admin_id}`);
    
    try {
      const createApiKeyDto: CreateAdminApiKeyDto = {
        adminId: data.admin_id,
        name: data.name,
        expiresAt: data.expires_at,
      };

      const apiKey = await this.adminApiKeyService.create(createApiKeyDto);
      
      return {
        api_key: this.mapApiKeyToProto(apiKey),
        message: 'API key created successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to create API key: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'GetAdminApiKey')
  async getAdminApiKey(data: { id: string }) {
    this.logger.debug(`Getting API key: ${data.id}`);
    
    try {
      const apiKey = await this.adminApiKeyService.findOne(data.id);
      return {
        api_key: this.mapApiKeyToProto(apiKey),
      };
    } catch (error) {
      this.logger.error(`Failed to get API key: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListAdminApiKeys')
  async listAdminApiKeys(data: any) {
    this.logger.debug(`Listing API keys for admin: ${data.admin_id}`);
    
    try {
      const listApiKeysDto: ListAdminApiKeysDto = {
        adminId: data.admin_id,
        page: data.page || 1,
        pageSize: data.page_size || 20,
        isActive: data.is_active,
      };

      const apiKeys = await this.adminApiKeyService.findAll(listApiKeysDto);
      
      return {
        api_keys: apiKeys.map(apiKey => this.mapApiKeyToProto(apiKey)),
      };
    } catch (error) {
      this.logger.error(`Failed to list API keys: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'UpdateAdminApiKey')
  async updateAdminApiKey(data: any) {
    this.logger.debug(`Updating API key: ${data.id}`);
    
    try {
      const updateApiKeyDto: UpdateAdminApiKeyDto = {
        name: data.name,
        isActive: data.is_active,
        expiresAt: data.expires_at,
      };

      const apiKey = await this.adminApiKeyService.update(data.id, updateApiKeyDto);
      
      return {
        api_key: this.mapApiKeyToProto(apiKey),
        message: 'API key updated successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to update API key: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'DeleteAdminApiKey')
  async deleteAdminApiKey(data: { id: string }) {
    this.logger.debug(`Deleting API key: ${data.id}`);
    
    try {
      await this.adminApiKeyService.remove(data.id);
      return {
        message: 'API key deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete API key: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // 관리자 세션 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'GetAdminSession')
  async getAdminSession(data: { id: string }) {
    this.logger.debug(`Getting session: ${data.id}`);
    
    try {
      const session = await this.adminSessionService.findOne(data.id);
      return {
        session: this.mapSessionToProto(session),
      };
    } catch (error) {
      this.logger.error(`Failed to get session: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListAdminSessions')
  async listAdminSessions(data: any) {
    this.logger.debug(`Listing sessions for admin: ${data.admin_id}`);
    
    try {
      const listSessionsDto: ListAdminSessionsDto = {
        adminId: data.admin_id,
        page: data.page || 1,
        pageSize: data.page_size || 20,
        fromDate: data.from_date,
        toDate: data.to_date,
      };

      const sessions = await this.adminSessionService.findAll(listSessionsDto);
      
      return {
        sessions: sessions.map(session => this.mapSessionToProto(session)),
      };
    } catch (error) {
      this.logger.error(`Failed to list sessions: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // 관리자 로그인 시도 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'GetAdminLoginAttempt')
  async getAdminLoginAttempt(data: { id: string }) {
    this.logger.debug(`Getting login attempt: ${data.id}`);
    
    try {
      const loginAttempt = await this.adminLoginAttemptService.findAll({ 
        page: 1, 
        pageSize: 1 
      });
      
      if (loginAttempt.length === 0) {
        throw new Error('Login attempt not found');
      }

      return {
        login_attempt: this.mapLoginAttemptToProto(loginAttempt[0]),
      };
    } catch (error) {
      this.logger.error(`Failed to get login attempt: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListAdminLoginAttempts')
  async listAdminLoginAttempts(data: any) {
    this.logger.debug(`Listing login attempts`);
    
    try {
      const listLoginAttemptsDto: ListAdminLoginAttemptsDto = {
        adminId: data.admin_id,
        email: data.email,
        success: data.success,
        page: data.page || 1,
        pageSize: data.page_size || 20,
        fromDate: data.from_date,
        toDate: data.to_date,
      };

      const loginAttempts = await this.adminLoginAttemptService.findAll(listLoginAttemptsDto);
      
      return {
        login_attempts: loginAttempts.map(attempt => this.mapLoginAttemptToProto(attempt)),
      };
    } catch (error) {
      this.logger.error(`Failed to list login attempts: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // 관리자 감사 로그 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'GetAdminAuditLog')
  async getAdminAuditLog(data: { id: string }) {
    this.logger.debug(`Getting audit log: ${data.id}`);
    
    try {
      const auditLogs = await this.auditLogService.findAll({ 
        page: 1, 
        pageSize: 1 
      });
      
      if (auditLogs.length === 0) {
        throw new Error('Audit log not found');
      }

      return {
        audit_log: this.mapAuditLogToProto(auditLogs[0]),
      };
    } catch (error) {
      this.logger.error(`Failed to get audit log: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListAdminAuditLogs')
  async listAdminAuditLogs(data: any) {
    this.logger.debug(`Listing audit logs`);
    
    try {
      const listAuditLogsDto: ListAuditLogsDto = {
        actorAdminId: data.admin_id,
        action: data.action,
        resourceType: data.resource_type,
        resourceId: data.resource_id,
        page: data.page || 1,
        pageSize: data.page_size || 20,
        fromDate: data.from_date,
        toDate: data.to_date,
      };

      const auditLogs = await this.auditLogService.findAll(listAuditLogsDto);
      
      return {
        audit_logs: auditLogs.map(log => this.mapAuditLogToProto(log)),
      };
    } catch (error) {
      this.logger.error(`Failed to list audit logs: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // 보안 정책 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'CreateSecurityPolicy')
  async createSecurityPolicy(data: any) {
    this.logger.debug(`Creating security policy: ${data.name}`);
    
    try {
      const createPolicyDto: CreateSecurityPolicyDto = {
        name: data.name,
        description: data.description,
        policyType: data.policy_type,
        config: data.config,
        isActive: data.is_active,
      };

      const policy = await this.securityPolicyService.create(createPolicyDto);
      
      return {
        policy: this.mapSecurityPolicyToProto(policy),
        message: 'Security policy created successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to create security policy: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'GetSecurityPolicy')
  async getSecurityPolicy(data: { id: string }) {
    this.logger.debug(`Getting security policy: ${data.id}`);
    
    try {
      const policy = await this.securityPolicyService.findOne(data.id);
      return {
        policy: this.mapSecurityPolicyToProto(policy),
      };
    } catch (error) {
      this.logger.error(`Failed to get security policy: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListSecurityPolicies')
  async listSecurityPolicies(data: any) {
    this.logger.debug(`Listing security policies`);
    
    try {
      const listPoliciesDto: ListSecurityPoliciesDto = {
        page: data.page || 1,
        pageSize: data.page_size || 20,
        policyType: data.policy_type,
        isActive: data.is_active,
        search: data.search,
      };

      const policies = await this.securityPolicyService.findAll(listPoliciesDto);
      
      return {
        policies: policies.map(policy => this.mapSecurityPolicyToProto(policy)),
      };
    } catch (error) {
      this.logger.error(`Failed to list security policies: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'UpdateSecurityPolicy')
  async updateSecurityPolicy(data: any) {
    this.logger.debug(`Updating security policy: ${data.id}`);
    
    try {
      const updatePolicyDto: UpdateSecurityPolicyDto = {
        name: data.name,
        description: data.description,
        policyType: data.policy_type,
        config: data.config,
        isActive: data.is_active,
      };

      const policy = await this.securityPolicyService.update(data.id, updatePolicyDto);
      
      return {
        policy: this.mapSecurityPolicyToProto(policy),
        message: 'Security policy updated successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to update security policy: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'DeleteSecurityPolicy')
  async deleteSecurityPolicy(data: { id: string }) {
    this.logger.debug(`Deleting security policy: ${data.id}`);
    
    try {
      await this.securityPolicyService.remove(data.id);
      return {
        message: 'Security policy deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete security policy: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ValidatePassword')
  async validatePassword(data: { password: string }) {
    this.logger.debug(`Validating password strength`);
    
    try {
      const validation = await this.securityPolicyService.validatePassword(data.password);
      
      return {
        is_valid: validation.isValid,
        errors: validation.errors,
      };
    } catch (error) {
      this.logger.error(`Failed to validate password: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // IP 접근 제어 관리
  // =============================================================================

  @GrpcMethod('AdminService', 'CreateIpAccessControl')
  async createIpAccessControl(data: any) {
    this.logger.debug(`Creating IP access control: ${data.ip_address}`);
    
    try {
      const createIpControlDto: CreateIpAccessControlDto = {
        ipAddress: data.ip_address,
        ipRange: data.ip_range,
        accessType: data.access_type,
        reason: data.reason,
        expiresAt: data.expires_at,
        isActive: data.is_active,
      };

      const ipControl = await this.ipAccessControlService.create(createIpControlDto);
      
      return {
        ip_access_control: this.mapIpAccessControlToProto(ipControl),
        message: 'IP access control created successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to create IP access control: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'GetIpAccessControl')
  async getIpAccessControl(data: { id: string }) {
    this.logger.debug(`Getting IP access control: ${data.id}`);
    
    try {
      const ipControl = await this.ipAccessControlService.findOne(data.id);
      return {
        ip_access_control: this.mapIpAccessControlToProto(ipControl),
      };
    } catch (error) {
      this.logger.error(`Failed to get IP access control: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'ListIpAccessControls')
  async listIpAccessControls(data: any) {
    this.logger.debug(`Listing IP access controls`);
    
    try {
      const listIpControlsDto: ListIpAccessControlDto = {
        page: data.page || 1,
        pageSize: data.page_size || 20,
        accessType: data.access_type,
        isActive: data.is_active,
        search: data.search,
      };

      const ipControls = await this.ipAccessControlService.findAll(listIpControlsDto);
      
      return {
        ip_access_controls: ipControls.map(ipControl => this.mapIpAccessControlToProto(ipControl)),
      };
    } catch (error) {
      this.logger.error(`Failed to list IP access controls: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'CheckIpAccess')
  async checkIpAccess(data: { ip_address: string }) {
    this.logger.debug(`Checking IP access: ${data.ip_address}`);
    
    try {
      const checkIpAccessDto: CheckIpAccessDto = {
        ipAddress: data.ip_address,
      };

      const access = await this.ipAccessControlService.checkIpAccess(checkIpAccessDto);
      
      return {
        allowed: access.allowed,
        reason: access.reason,
      };
    } catch (error) {
      this.logger.error(`Failed to check IP access: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'AddToWhitelist')
  async addToWhitelist(data: any) {
    this.logger.debug(`Adding IP to whitelist: ${data.ip_address}`);
    
    try {
      const ipControl = await this.ipAccessControlService.addToWhitelist(
        data.ip_address,
        data.reason,
        data.expires_at ? new Date(data.expires_at) : undefined,
      );
      
      return {
        ip_access_control: this.mapIpAccessControlToProto(ipControl),
        message: 'IP added to whitelist successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to add IP to whitelist: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AdminService', 'AddToBlacklist')
  async addToBlacklist(data: any) {
    this.logger.debug(`Adding IP to blacklist: ${data.ip_address}`);
    
    try {
      const ipControl = await this.ipAccessControlService.addToBlacklist(
        data.ip_address,
        data.reason,
        data.expires_at ? new Date(data.expires_at) : undefined,
      );
      
      return {
        ip_access_control: this.mapIpAccessControlToProto(ipControl),
        message: 'IP added to blacklist successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to add IP to blacklist: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // Helper Methods - Entity to Proto Mapping
  // =============================================================================

  private mapAdminToProto(admin: any) {
    return {
      id: admin.id,
      email: admin.email,
      display_name: admin.displayName,
      status: admin.status,
      password_hash: '***', // 보안상 해시는 노출하지 않음
      password_algo: admin.passwordAlgo,
      password_updated_at: admin.passwordUpdatedAt,
      last_login_at: admin.lastLoginAt,
      mfa_secret: admin.mfaSecret ? '***' : null, // 보안상 MFA 시크릿은 노출하지 않음
      is_super_admin: admin.isSuperAdmin,
      created_at: admin.createdAt,
      updated_at: admin.updatedAt,
      deleted_at: admin.deletedAt,
    };
  }

  private mapRoleToProto(role: any) {
    return {
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      created_at: role.createdAt,
      updated_at: role.updatedAt,
      deleted_at: role.deletedAt,
    };
  }

  private mapPermissionToProto(permission: any) {
    return {
      id: permission.id,
      code: permission.code,
      name: permission.name,
      description: permission.description,
      created_at: permission.createdAt,
      updated_at: permission.updatedAt,
      deleted_at: permission.deletedAt,
    };
  }

  private mapApiKeyToProto(apiKey: any) {
    return {
      id: apiKey.id,
      admin_id: apiKey.adminId,
      name: apiKey.name,
      api_key_hash: apiKey.apiKeyHash,
      expires_at: apiKey.expiresAt,
      is_active: apiKey.isActive,
      created_at: apiKey.createdAt,
      updated_at: apiKey.updatedAt,
      deleted_at: apiKey.deletedAt,
    };
  }

  private mapSessionToProto(session: any) {
    return {
      id: session.id,
      admin_id: session.adminId,
      session_token_hash: session.sessionTokenHash || '***',
      expires_at: session.expiresAt,
      is_active: session.isActive,
      ip_address: session.ipAddress,
      user_agent: session.userAgent,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
      deleted_at: session.deletedAt,
    };
  }

  private mapLoginAttemptToProto(loginAttempt: any) {
    return {
      id: loginAttempt.id,
      admin_id: loginAttempt.adminId,
      ip_address: loginAttempt.ipAddress,
      user_agent: loginAttempt.userAgent,
      is_successful: loginAttempt.success,
      failure_reason: loginAttempt.errorCode,
      created_at: loginAttempt.createdAt,
    };
  }

  private mapAuditLogToProto(auditLog: any) {
    return {
      id: auditLog.id,
      admin_id: auditLog.actorAdminId,
      action: auditLog.action,
      resource_type: auditLog.resourceType,
      resource_id: auditLog.resourceId,
      details: auditLog.oldValue || auditLog.newValue || {},
      ip_address: auditLog.metadata?.ipAddress,
      user_agent: auditLog.metadata?.userAgent,
      created_at: auditLog.createdAt,
    };
  }

  private mapSecurityPolicyToProto(policy: any) {
    return {
      id: policy.id,
      name: policy.name,
      description: policy.description,
      policy_type: policy.policyType,
      config: policy.config,
      is_active: policy.isActive,
      created_by: policy.createdById,
      created_at: policy.createdAt,
      updated_at: policy.updatedAt,
      deleted_at: policy.deletedAt,
    };
  }

  private mapIpAccessControlToProto(ipControl: any) {
    return {
      id: ipControl.id,
      ip_address: ipControl.ipAddress,
      ip_range: ipControl.ipRange,
      access_type: ipControl.accessType,
      reason: ipControl.reason,
      expires_at: ipControl.expiresAt,
      is_active: ipControl.isActive,
      created_by: ipControl.createdById,
      created_at: ipControl.createdAt,
      updated_at: ipControl.updatedAt,
      deleted_at: ipControl.deletedAt,
    };
  }
}
