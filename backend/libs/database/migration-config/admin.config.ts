import { DataSource } from 'typeorm';
import { join } from 'path';
import {
  AdminUserEntity,
  AdminEntity,
  AdminSessionEntity,
  RoleEntity,
  PermissionEntity,
  AdminLoginAttemptEntity,
  AdminApiKeyEntity,
  IpAccessControlEntity,
  SecurityPolicyEntity,
  SystemConfigEntity,
  AdminAuditLogEntity,
} from '../../entities/admin-service/index';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_WRITE_HOST || 'localhost',
  port: parseInt(process.env.DB_WRITE_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.ADMIN_DB_NAME || 'admin_service',
  
  // 엔티티
  entities: [
    AdminUserEntity,
    AdminEntity,
    AdminSessionEntity,
    RoleEntity,
    PermissionEntity,
    AdminLoginAttemptEntity,
    AdminApiKeyEntity,
    IpAccessControlEntity,
    SecurityPolicyEntity,
    SystemConfigEntity,
    AdminAuditLogEntity,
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

