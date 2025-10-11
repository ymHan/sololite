import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AdminUserEntity,
  AdminEntity,
  RoleEntity,
  PermissionEntity,
  SystemConfigEntity,
  AdminAuditLogEntity,
} from '@libs/entities/admin-service';
import { AdminService } from '../services/admin.service';
import { AdminController } from '../controllers/admin.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        AdminUserEntity,
        AdminEntity,
        RoleEntity,
        PermissionEntity,
        SystemConfigEntity,
        AdminAuditLogEntity,
      ],
      'write',
    ),
    TypeOrmModule.forFeature(
      [
        AdminUserEntity,
        AdminEntity,
        RoleEntity,
        PermissionEntity,
        SystemConfigEntity,
        AdminAuditLogEntity,
      ],
      'read',
    ),
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
