import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { 
  Admin,
  Role,
  Permission,
  AdminApiKey,
  AdminSession,
  AdminLoginAttempt,
  AuditLog,
  SecurityPolicy,
  IpAccessControl,
} from '@libs/entities/admin-service';

import { AdminController } from '../controllers';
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

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Admin,
      Role,
      Permission,
      AdminApiKey,
      AdminSession,
      AdminLoginAttempt,
      AuditLog,
      SecurityPolicy,
      IpAccessControl,
    ]),
  ],
  controllers: [AdminController],
  providers: [
    AdminService,
    RoleService,
    PermissionService,
    AdminApiKeyService,
    AdminSessionService,
    AdminLoginAttemptService,
    AuditLogService,
    SecurityPolicyService,
    IpAccessControlService,
  ],
  exports: [
    AdminService,
    RoleService,
    PermissionService,
    AdminApiKeyService,
    AdminSessionService,
    AdminLoginAttemptService,
    AuditLogService,
    SecurityPolicyService,
    IpAccessControlService,
  ],
})
export class AdminModule {}
