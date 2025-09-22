export const environment = {
  production: false,
  nodeEnv: 'development',
  logLevel: 'debug',
  
  // Database Configuration
  dbWriteHost: 'localhost',
  dbWritePort: 5432,
  dbReadHost: 'localhost',
  dbReadPort: 5433,
  dbUsername: 'postgres',
  dbPassword: 'password',
  wzaDbName: 'wza_service',
  
  // Service Configuration
  wzaMonitorServicePort: 50057,
  wzaMonitorHttpPort: 3007,
  wzaMonitorServiceUrl: 'http://localhost:3007',
  wzaMonitorServiceGrpcUrl: 'localhost:50057',
  
  // Redis Configuration
  redisHost: 'localhost',
  redisPort: 6379,
  redisPassword: 'password',
  
  // JWT Configuration
  jwtSecret: 'development-secret-key',
  jwtExpiresIn: '1h',
  jwtRefreshSecret: 'development-refresh-secret-key',
  jwtRefreshExpiresIn: '7d',
  
  // CORS Configuration
  corsOrigin: 'http://localhost:3000',
  corsCredentials: true,
};
