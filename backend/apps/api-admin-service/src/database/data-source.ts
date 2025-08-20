// apps/api-admin-service/src/database/data-source.ts
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Admin } from '@entities-admin/admin.entity';
import { AuditLog } from '@entities-admin/audit-log.entity';

export const AdminDataSource = new DataSource({
  type: 'postgres',
  host: process.env.ADMIN_DB_HOST,
  port: Number(process.env.ADMIN_DB_PORT ?? 5432), // 반드시 write로
  username: process.env.ADMIN_DB_USER,
  password: process.env.ADMIN_DB_PASS,
  database: process.env.ADMIN_DB_NAME,
  schema: process.env.ADMIN_DB_SCHEMA,
  entities: [Admin, AuditLog],
  migrations: [
    __filename.endsWith('.ts')
      ? 'apps/api-admin-service/src/database/migrations/*.ts'
      : 'dist/apps/api-admin-service/database/migrations/*.js',
  ],
  synchronize: false,
  logging: false,
});
