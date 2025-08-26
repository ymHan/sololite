import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { Admin, Role, Permission, RolePermission, AdminRole, AdminApiKey, AdminSession, AdminLoginAttempt, AuditLog } from '../entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Admin,
      Role,
      Permission,
      RolePermission,
      AdminRole,
      AdminApiKey,
      AdminSession,
      AdminLoginAttempt,
      AuditLog,
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
