import { DataSource } from 'typeorm';
import { join } from 'path';

// Auth Service Entities
import { User } from '../libs/entities/auth-service/user.entity';
import { UserSession } from '../libs/entities/auth-service/user-session.entity';
import { LoginAttempt } from '../libs/entities/auth-service/login-attempt.entity';
import { SecurityPolicy as AuthSecurityPolicy } from '../libs/entities/auth-service/security-policy.entity';
import { IpAccessControl as AuthIpAccessControl } from '../libs/entities/auth-service/ip-access-control.entity';
import { ApiKey } from '../libs/entities/auth-service/api-key.entity';
import { AuditLog as AuthAuditLog } from '../libs/entities/auth-service/audit-log.entity';
import { CameraCredential } from '../libs/entities/auth-service/camera-credential.entity';
import { Camera as AuthCamera } from '../libs/entities/auth-service/camera.entity';
import { Permission as AuthPermission } from '../libs/entities/auth-service/permission.entity';
import { RevokedToken } from '../libs/entities/auth-service/revoked-token.entity';
import { Role as AuthRole } from '../libs/entities/auth-service/role.entity';

// Admin Service Entities
import { AdminUser } from '../libs/entities/admin-service/admin-user.entity';
import { Admin } from '../libs/entities/admin-service/admin.entity';
import { AdminSession } from '../libs/entities/admin-service/admin-session.entity';
import { AdminLoginAttempt } from '../libs/entities/admin-service/admin-login-attempt.entity';
import { SecurityPolicy as AdminSecurityPolicy } from '../libs/entities/admin-service/security-policy.entity';
import { IpAccessControl as AdminIpAccessControl } from '../libs/entities/admin-service/ip-access-control.entity';
import { AdminApiKey } from '../libs/entities/admin-service/admin-api-key.entity';
import { AdminAuditLog } from '../libs/entities/admin-service/audit-log.entity';
import { SystemConfig } from '../libs/entities/admin-service/system-config.entity';
import { Permission as AdminPermission } from '../libs/entities/admin-service/permission.entity';
import { Role as AdminRole } from '../libs/entities/admin-service/role.entity';

async function syncDatabase(dbName: string, entities: any[], schema?: string) {
  console.log(`\n📊 Syncing ${dbName} database...`);

  const dataSource = new DataSource({
    type: 'postgres',
    host: 'localhost',
    port: 5432,
    username: 'postgres',
    password: 'postgres123',
    database: dbName,
    entities,
    synchronize: true, // 자동으로 스키마 생성/업데이트
    logging: true,
    schema,
  });

  try {
    await dataSource.initialize();
    console.log(`✅ ${dbName} database synced successfully!`);
    await dataSource.destroy();
  } catch (error: any) {
    console.error(`❌ Error syncing ${dbName}:`, error?.message || error);
    throw error;
  }
}

async function main() {
  console.log('🚀 Starting database schema synchronization...\n');

  try {
    // Auth Service
    await syncDatabase(
      'auth_service',
      [
        User,
        UserSession,
        LoginAttempt,
        AuthSecurityPolicy,
        AuthIpAccessControl,
        ApiKey,
        AuthAuditLog,
        CameraCredential,
        AuthCamera,
        AuthPermission,
        RevokedToken,
        AuthRole,
      ],
      'auth',
    );

    // Admin Service
    await syncDatabase(
      'admin_service',
      [
        AdminUser,
        Admin,
        AdminSession,
        AdminLoginAttempt,
        AdminSecurityPolicy,
        AdminIpAccessControl,
        AdminApiKey,
        AdminAuditLog,
        SystemConfig,
        AdminPermission,
        AdminRole,
      ],
      'admin',
    );

    console.log('\n\n🎉 All databases synchronized successfully!');
  } catch (error) {
    console.error('\n❌ Synchronization failed:', error);
    process.exit(1);
  }
}

main();
