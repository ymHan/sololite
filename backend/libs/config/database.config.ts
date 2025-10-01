import { registerAs } from '@nestjs/config';
import { DatabaseConfig } from './validation';

export const databaseConfig = registerAs('database', (): DatabaseConfig => {
  const nodeEnv = process.env['NODE_ENV'] || 'development';
  
  const commonConfig = {
    autoLoadEntities: true,
    // DB_SYNCHRONIZE 환경변수로 제어 가능 (마이그레이션 전략 적용)
    synchronize: process.env['DB_SYNCHRONIZE'] === 'true' || (nodeEnv !== 'production' && process.env['DB_SYNCHRONIZE'] !== 'false'),
    logging: nodeEnv === 'development',
  };

  return {
    // Write Connection (Master) - 쓰기 작업용
    write: {
      ...commonConfig,
      name: 'write',
      host: process.env['DB_WRITE_HOST'] || 'localhost',
      port: parseInt(process.env['DB_WRITE_PORT'] || '5432', 10),
      username: process.env['DB_USERNAME'] || process.env['DB_WRITE_USERNAME'] || 'postgres',
      password: process.env['DB_PASSWORD'] || process.env['DB_WRITE_PASSWORD'] || 'password',
      database: process.env['DB_DATABASE'] || 'postgres',
    },
    
    // Read Connection (Slave) - 읽기 작업용
    read: {
      ...commonConfig,
      name: 'read',
      host: process.env['DB_READ_HOST'] || process.env['DB_WRITE_HOST'] || 'localhost',
      port: parseInt(process.env['DB_READ_PORT'] || process.env['DB_WRITE_PORT'] || '5432', 10),
      username: process.env['DB_USERNAME'] || process.env['DB_READ_USERNAME'] || 'postgres',
      password: process.env['DB_PASSWORD'] || process.env['DB_READ_PASSWORD'] || 'password',
      database: process.env['DB_DATABASE'] || 'postgres',
      synchronize: false, // Read connection은 동기화하지 않음
    },
  };
});

// 서비스별 데이터베이스 설정
export const getServiceDatabaseConfig = (serviceName: string): DatabaseConfig => {
  const baseConfig = databaseConfig();
  const serviceDbName = process.env[`${serviceName.toUpperCase()}_DB_NAME`];
  
  if (serviceDbName) {
    return {
      write: {
        ...baseConfig.write,
        database: serviceDbName,
      },
      read: {
        ...baseConfig.read,
        database: serviceDbName,
      },
    };
  }
  
  return baseConfig;
};
