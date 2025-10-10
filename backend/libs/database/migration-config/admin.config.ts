import { DataSource } from 'typeorm';
import { join } from 'path';
import { AdminUser } from '../../entities/admin-service/admin-user.entity';
import { Admin } from '../../entities/admin-service/admin.entity';
import { AdminSession } from '../../entities/admin-service/admin-session.entity';
import { Role } from '../../entities/admin-service/role.entity';
import { Permission } from '../../entities/admin-service/permission.entity';
import { AdminLoginAttempt } from '../../entities/admin-service/admin-login-attempt.entity';
import { AdminApiKey } from '../../entities/admin-service/admin-api-key.entity';
import { IpAccessControl } from '../../entities/admin-service/ip-access-control.entity';
import { SecurityPolicy } from '../../entities/admin-service/security-policy.entity';
import { SystemConfig } from '../../entities/admin-service/system-config.entity';
import { AdminAuditLog } from '../../entities/admin-service/audit-log.entity';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_WRITE_HOST || 'localhost',
  port: parseInt(process.env.DB_WRITE_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.ADMIN_DB_NAME || 'admin_service',

  // 엔티티
  entities: [
    AdminUser,
    Admin,
    AdminSession,
    Role,
    Permission,
    AdminLoginAttempt,
    AdminApiKey,
    IpAccessControl,
    SecurityPolicy,
    SystemConfig,
    AdminAuditLog,
  ],

  // 마이그레이션 설정
  migrations: [join(__dirname, '../../../migrations/admin-service/*.ts')],
  migrationsTableName: 'typeorm_migrations',

  // 로깅
  logging: true,
  logger: 'advanced-console',

  // 동기화 비활성화 (마이그레이션 사용)
  synchronize: false,
});
