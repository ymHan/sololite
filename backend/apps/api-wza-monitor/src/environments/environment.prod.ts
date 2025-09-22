export const environment = {
  production: true,
  nodeEnv: process.env['NODE_ENV'] || 'production',
  logLevel: process.env['LOG_LEVEL'] || 'info',
  
  // Database Configuration
  dbWriteHost: process.env['DB_WRITE_HOST'] || 'localhost',
  dbWritePort: parseInt(process.env['DB_WRITE_PORT'] || '5432'),
  dbReadHost: process.env['DB_READ_HOST'] || 'localhost',
  dbReadPort: parseInt(process.env['DB_READ_PORT'] || '5433'),
  dbUsername: process.env['DB_USERNAME'] || 'postgres',
  dbPassword: process.env['DB_PASSWORD'] || 'password',
  wzaDbName: process.env['WZA_DB_NAME'] || 'wza_service',
  
  // Service Configuration
  wzaMonitorServicePort: parseInt(process.env['WZA_MONITOR_SERVICE_PORT'] || '50057'),
  wzaMonitorHttpPort: parseInt(process.env['WZA_MONITOR_HTTP_PORT'] || '3007'),
  wzaMonitorServiceUrl: process.env['WZA_MONITOR_SERVICE_URL'] || 'http://localhost:3007',
  wzaMonitorServiceGrpcUrl: process.env['WZA_MONITOR_SERVICE_GRPC_URL'] || 'localhost:50057',
  
  // Redis Configuration
  redisHost: process.env['REDIS_HOST'] || 'localhost',
  redisPort: parseInt(process.env['REDIS_PORT'] || '6379'),
  redisPassword: process.env['REDIS_PASSWORD'] || 'password',
  
  // JWT Configuration
  jwtSecret: process.env['JWT_SECRET'] || 'production-secret-key',
  jwtExpiresIn: process.env['JWT_EXPIRES_IN'] || '1h',
  jwtRefreshSecret: process.env['JWT_REFRESH_SECRET'] || 'production-refresh-secret-key',
  jwtRefreshExpiresIn: process.env['JWT_REFRESH_EXPIRES_IN'] || '7d',
  
  // CORS Configuration
  corsOrigin: process.env['CORS_ORIGIN'] || 'http://localhost:3000',
  corsCredentials: process.env['CORS_CREDENTIALS'] === 'true',
};
