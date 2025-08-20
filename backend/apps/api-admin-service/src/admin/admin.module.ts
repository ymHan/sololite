import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { Admin } from '@entities-admin/admin.entity';
import { AdminSession } from '@entities-admin/admin-session.entity';
import { AdminLoginAttempt } from '@entities-admin/admin-login-attempt.entity';
import { Role } from '@entities-admin/role.entity';
import { Permission } from '@entities-admin/permission.entity';
import { AdminApiKey } from '@entities-admin/admin-api-key.entity';
import { AuditLog } from '@entities-admin/audit-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Admin, 
      AdminSession, 
      AdminLoginAttempt, 
      Role, 
      Permission, 
      AdminApiKey, 
      AuditLog
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
