#!/usr/bin/env ts-node

import { DataSource } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { runAdminSeed } from './admin-initial-seed';

/**
 * Admin Service 시드 데이터 실행 스크립트 (RBAC 모델)
 *
 * 사용법:
 * npx tsx apps/api-admin/src/database/seeds/seed-runner.ts
 *
 * 또는 package.json에 추가:
 * "seed:admin": "npx tsx apps/api-admin/src/database/seeds/seed-runner.ts"
 */

async function main() {
  console.log('🌱 Admin Service Seed Runner (RBAC Model)');
  console.log('==========================================');

  // 환경 변수에서 데이터베이스 설정 가져오기
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_ADMIN_HOST || process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_ADMIN_PORT || process.env.DB_PORT || '5432'),
    username: process.env.DB_ADMIN_USER || process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_ADMIN_PASSWORD || process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_ADMIN_NAME || process.env.DB_NAME || 'admin_service',
    entities: [], // Raw SQL 사용으로 entity 불필요
    synchronize: false, // 프로덕션에서는 반드시 false
    logging: ['error', 'warn'],
  });

  try {
    console.log('📡 Connecting to database...');
    await dataSource.initialize();
    console.log('✅ Database connected!');
    const options = dataSource.options as PostgresConnectionOptions;
    console.log(`   Database: ${options.database}`);
    console.log(`   Host: ${options.host}`);
    console.log('');

    // 시드 데이터 실행
    await runAdminSeed(dataSource);

    console.log('');
    console.log('🎉 Seed data completed successfully!');
    console.log('');
    console.log('📝 Next steps:');
    console.log('   1. Login with Super Admin account:');
    console.log('      Email: ymhan@hogak.co.kr');
    console.log('      Password: kscore24!@');
    console.log('');
    console.log('   2. 🔒 CHANGE THE DEFAULT PASSWORD IMMEDIATELY!');
    console.log('');
    console.log('   3. Check created data:');
    console.log('      - 4 Roles (SUPER_ADMIN, ADMIN, MODERATOR, VIEWER)');
    console.log('      - 27 Permissions (admin, users, config, partner, camera, system, audit)');
    console.log('      - 1 Super Admin account');
    console.log('');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
      console.log('📡 Database connection closed.');
    }
  }
}

// 스크립트 실행
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
