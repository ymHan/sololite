import { DataSource } from 'typeorm';
import { join } from 'path';
import {
  FileMetadata,
  FileAccessLog,
} from '../../entities/file-upload-service/index';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_WRITE_HOST || 'localhost',
  port: parseInt(process.env.DB_WRITE_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.FILE_UPLOAD_DB_NAME || 'file_upload_service',
  
  // 엔티티
  entities: [
    FileMetadata,
    FileAccessLog,
  ],
  
  // 마이그레이션 설정
  migrations: [join(__dirname, '../../../migrations/file-upload-service/*.ts')],
  migrationsTableName: 'typeorm_migrations',
  
  // 로깅
  logging: true,
  logger: 'advanced-console',
  
  // 동기화 비활성화 (마이그레이션 사용)
  synchronize: false,
});

