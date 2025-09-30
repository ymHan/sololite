import * as Joi from 'joi';

export interface DatabaseConfig {
  write: {
    name: string;
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
    autoLoadEntities: boolean;
    synchronize: boolean;
    logging: boolean;
  };
  read: {
    name: string;
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
    autoLoadEntities: boolean;
    synchronize: boolean;
    logging: boolean;
  };
}

export const envValidation = Joi.object({
  // Environment
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  
  // Database Write Connection
  DB_WRITE_HOST: Joi.string().default('localhost'),
  DB_WRITE_PORT: Joi.number().port().default(5432),
  DB_WRITE_USERNAME: Joi.string().default('postgres'),
  DB_WRITE_PASSWORD: Joi.string().default('password'),
  
  // Database Read Connection
  DB_READ_HOST: Joi.string().default('localhost'),
  DB_READ_PORT: Joi.number().port().default(6432),
  DB_READ_USERNAME: Joi.string().default('postgres'),
  DB_READ_PASSWORD: Joi.string().default('password'),
  
  // Common Database Settings
  DB_USERNAME: Joi.string().default('postgres'),
  DB_PASSWORD: Joi.string().default('password'),
  DB_DATABASE: Joi.string().default('postgres'),
  
  // Service-specific Database Names
  AUTH_DB_NAME: Joi.string().default('auth_service'),
  ADMIN_DB_NAME: Joi.string().default('admin_service'),
  CAMERA_DB_NAME: Joi.string().default('camera_service'),
  PARTNER_DB_NAME: Joi.string().default('partner_service'),
  BULLMQ_DB_NAME: Joi.string().default('bullmq_service'),
  SAGA_DB_NAME: Joi.string().default('saga_service'),
  BASIC_DB_NAME: Joi.string().default('basic_service'),
  MEDIA_DB_NAME: Joi.string().default('media_service'),
  
  // JWT Settings
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().default('1h'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
  
  // Service URLs
  AUTH_SERVICE_URL: Joi.string().default('http://localhost:3008'),
  ADMIN_SERVICE_URL: Joi.string().default('http://localhost:3009'),
  CAMERA_SERVICE_URL: Joi.string().default('http://localhost:3006'),
  PARTNER_SERVICE_URL: Joi.string().default('http://localhost:3002'),
  BULLMQ_SERVICE_URL: Joi.string().default('http://localhost:3007'),
  WZA_MONITOR_SERVICE_URL: Joi.string().default('http://localhost:3001'),
  MEDIA_ROUTER_SERVICE_URL: Joi.string().default('http://localhost:3003'),
  FILE_UPLOAD_SERVICE_URL: Joi.string().default('http://localhost:3004'),
  
  // Service Ports (gRPC)
  AUTH_SERVICE_PORT: Joi.number().port().default(50058),
  ADMIN_SERVICE_PORT: Joi.number().port().default(50059),
  CAMERA_SERVICE_PORT: Joi.number().port().default(50056),
  PARTNER_SERVICE_PORT: Joi.number().port().default(50052),
  BULLMQ_SERVICE_PORT: Joi.number().port().default(50057),
  WZA_MONITOR_SERVICE_PORT: Joi.number().port().default(50051),
  MEDIA_ROUTER_SERVICE_PORT: Joi.number().port().default(50053),
  FILE_UPLOAD_SERVICE_PORT: Joi.number().port().default(50054),
  
  // HTTP Ports (표준화된 패턴)
  GATEWAY_PORT: Joi.number().port().default(3000),
  ADMIN_HTTP_PORT: Joi.number().port().default(3009),
  PARTNER_HTTP_PORT: Joi.number().port().default(3002),
  CAMERA_HTTP_PORT: Joi.number().port().default(3006),
  WZA_MONITOR_HTTP_PORT: Joi.number().port().default(3001),
  AUTH_HTTP_PORT: Joi.number().port().default(3008),
  FILE_UPLOAD_HTTP_PORT: Joi.number().port().default(3004),
  BULLMQ_HTTP_PORT: Joi.number().port().default(3007),
  MEDIA_ROUTER_HTTP_PORT: Joi.number().port().default(3003),
  
  // Legacy HTTP Ports (호환성 유지)
  HTTP_PORT: Joi.number().port().default(3008),
  PORT: Joi.number().port().default(3004),
  
  // Redis Settings
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').default(''),
  REDIS_DB: Joi.number().default(0),
  
  // CORS Settings
  CORS_ORIGIN: Joi.string().default('*'),
  CORS_ORIGINS: Joi.string().default('http://localhost:3000,https://api.sololite.local'),
  CORS_CREDENTIALS: Joi.boolean().default(true),
  
  // Security Settings
  HELMET_CSP_ENABLED: Joi.boolean().default(true),
  HELMET_HSTS_MAX_AGE: Joi.number().default(31536000),
  HELMET_HSTS_INCLUDE_SUBDOMAINS: Joi.boolean().default(true),
  HELMET_HSTS_PRELOAD: Joi.boolean().default(true),
  
  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: Joi.number().default(900000),
  RATE_LIMIT_MAX_REQUESTS: Joi.number().default(100),
  AUTH_RATE_LIMIT_MAX_REQUESTS: Joi.number().default(5),
  
  // Logging
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'debug').default('debug'),
});
