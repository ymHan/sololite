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
  AUTH_SERVICE_URL: Joi.string().default('0.0.0.0:50051'),
  ADMIN_SERVICE_URL: Joi.string().default('0.0.0.0:50052'),
  
  // HTTP Ports
  GATEWAY_HTTP_PORT: Joi.number().port().default(3000),
  CAMERA_PORT: Joi.number().port().default(3003),
  PARTNER_PORT: Joi.number().port().default(3004),
  WZA_MONITOR_PORT: Joi.number().port().default(3005),
  BULLMQ_HTTP_PORT: Joi.number().port().default(3006),
  MEDIA_ROUTER_PORT: Joi.number().port().default(3007),
  
  // Redis Settings
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').default(''),
  
  // Logging
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'debug').default('debug'),
});
