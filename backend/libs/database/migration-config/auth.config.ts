import { DataSource } from 'typeorm';
import { join } from 'path';
import { UserEntity } from '../../entities/auth-service/user.entity';
import { UserSessionEntity } from '../../entities/auth-service/user-session.entity';
import { UserLoginAttemptEntity } from '../../entities/auth-service/login-attempt.entity';
import { SecurityPolicy } from '../../entities/auth-service/security-policy.entity';
import { IpAccessControl } from '../../entities/auth-service/ip-access-control.entity';
import { ApiKey } from '../../entities/auth-service/api-key.entity';
import { AuditLog as AuthAuditLog } from '../../entities/auth-service/audit-log.entity';
import { CameraCredential } from '../../entities/auth-service/camera-credential.entity';
import { Camera } from '../../entities/auth-service/camera.entity';
import { Permission } from '../../entities/auth-service/permission.entity';
import { RevokedToken } from '../../entities/auth-service/revoked-token.entity';
import { Role } from '../../entities/auth-service/role.entity';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_WRITE_HOST || 'localhost',
  port: parseInt(process.env.DB_WRITE_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.AUTH_DB_NAME || 'auth_service',
  
  // 엔티티
  entities: [
    UserEntity,
    UserSessionEntity,
    UserLoginAttemptEntity,
    SecurityPolicy,
    IpAccessControl,
    ApiKey,
    AuthAuditLog,
    CameraCredential,
    Camera,
    Permission,
    RevokedToken,
    Role,
  ],
  
  // 마이그레이션 설정
  migrations: [join(__dirname, '../../../migrations/auth-service/*.ts')],
  migrationsTableName: 'typeorm_migrations',
  
  // 로깅
  logging: true,
  logger: 'advanced-console',
  
  // 동기화 비활성화 (마이그레이션 사용)
  synchronize: false,
});

