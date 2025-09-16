import { registerAs } from '@nestjs/config';
import Joi from 'joi';

/**
 * Partner Service 설정
 *
 * @description
 * - 파트너 서비스의 환경변수 설정
 * - 데이터베이스 연결, gRPC 설정, Redis 설정 등
 * - 유효성 검증 스키마 포함
 */
export default registerAs('partner', () => ({
  // 데이터베이스 설정
  database: {
    host: (process as any).env.API_PARTNER_SERVICE_DB_HOST || 'localhost',
    port: parseInt((process as any).env.API_PARTNER_SERVICE_DB_PORT || '5432', 10),
    username: (process as any).env.API_PARTNER_SERVICE_DB_USER || 'postgres',
    password: (process as any).env.API_PARTNER_SERVICE_DB_PASS || 'password',
    database: (process as any).env.API_PARTNER_SERVICE_DB_NAME || 'partner_db',
    ssl: (process as any).env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    logging: (process as any).env.DB_LOGGING === 'true',
    pool: {
      min: parseInt((process as any).env.DB_POOL_MIN || '2', 10),
      max: parseInt((process as any).env.DB_POOL_MAX || '20', 10),
      acquire: parseInt((process as any).env.DB_POOL_ACQUIRE || '30000', 10),
      idle: parseInt((process as any).env.DB_POOL_IDLE || '10000', 10),
    },
  },

  // gRPC 설정
  grpc: {
    url: (process as any).env.API_PARTNER_SERVICE_GRPC_URL || '0.0.0.0:50053',
    package: (process as any).env.API_PARTNER_SERVICE_GRPC_PACKAGE || 'partner.v1',
    protoPath:
      (process as any).env.API_PARTNER_SERVICE_GRPC_PROTO_PATH ||
      'libs/proto/partner-service/partner.proto',
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  },

  // Redis 설정 (캐싱용)
  redis: {
    host: (process as any).env.REDIS_HOST || 'localhost',
    port: parseInt((process as any).env.REDIS_PORT || '6379', 10),
    password: (process as any).env.REDIS_PASSWORD || '',
    db: parseInt((process as any).env.REDIS_DB || '0', 10),
    prefix: (process as any).env.REDIS_PREFIX || 'api-partner',
    ttl: parseInt((process as any).env.REDIS_TTL || '3600', 10), // 1시간
  },

  // API Key 설정
  apiKey: {
    length: parseInt((process as any).env.API_KEY_LENGTH || '64', 10),
    algorithm: (process as any).env.API_KEY_ALGORITHM || 'sha256',
    expiresDefaultDays: parseInt((process as any).env.API_KEY_EXPIRES_DEFAULT_DAYS || '365', 10),
  },

  // 감사 로그 설정
  audit: {
    enabled: (process as any).env.AUDIT_ENABLED !== 'false',
    retentionDays: parseInt((process as any).env.AUDIT_RETENTION_DAYS || '90', 10),
    batchSize: parseInt((process as any).env.AUDIT_BATCH_SIZE || '100', 10),
  },

  // 사용량 추적 설정
  usage: {
    enabled: (process as any).env.USAGE_TRACKING_ENABLED !== 'false',
    aggregationInterval: parseInt((process as any).env.USAGE_AGGREGATION_INTERVAL || '3600', 10), // 1시간
    retentionMonths: parseInt((process as any).env.USAGE_RETENTION_MONTHS || '12', 10),
  },

  // 보안 설정
  security: {
    maxLoginAttempts: parseInt((process as any).env.MAX_LOGIN_ATTEMPTS || '5', 10),
    lockoutDuration: parseInt((process as any).env.LOCKOUT_DURATION || '900', 10), // 15분
    sessionTimeout: parseInt((process as any).env.SESSION_TIMEOUT || '3600', 10), // 1시간
  },

  // 알림 설정
  notification: {
    enabled: (process as any).env.NOTIFICATION_ENABLED !== 'false',
    webhookUrl: (process as any).env.WEBHOOK_URL || '',
    emailEnabled: (process as any).env.EMAIL_ENABLED === 'true',
    smsEnabled: (process as any).env.SMS_ENABLED === 'true',
  },

  // 성능 설정
  performance: {
    cacheEnabled: (process as any).env.CACHE_ENABLED !== 'false',
    cacheTtl: parseInt((process as any).env.CACHE_TTL || '300', 10), // 5분
    maxConcurrentRequests: parseInt((process as any).env.MAX_CONCURRENT_REQUESTS || '100', 10),
    requestTimeout: parseInt((process as any).env.REQUEST_TIMEOUT || '30000', 10), // 30초
  },
}));

/**
 * 환경변수 검증 스키마
 */
export const partnerValidationSchema = Joi.object({
  // 데이터베이스 설정
  API_PARTNER_SERVICE_DB_HOST: Joi.string().optional(),
  API_PARTNER_SERVICE_DB_PORT: Joi.number().default(5432),
  API_PARTNER_SERVICE_DB_USER: Joi.string().optional(),
  API_PARTNER_SERVICE_DB_PASS: Joi.string().allow('').optional(),
  API_PARTNER_SERVICE_DB_NAME: Joi.string().default('partner_db'),

  // gRPC 설정
  API_PARTNER_SERVICE_GRPC_URL: Joi.string().default('0.0.0.0:50053'),
  API_PARTNER_SERVICE_GRPC_PACKAGE: Joi.string().default('partner.v1'),
  API_PARTNER_SERVICE_GRPC_PROTO_PATH: Joi.string().default(
    'libs/proto/partner-service/partner.proto',
  ),

  // Redis 설정
  REDIS_HOST: Joi.string().optional(),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().default(0),
  REDIS_PREFIX: Joi.string().default('api-partner'),
  REDIS_TTL: Joi.number().default(3600),

  // API Key 설정
  API_KEY_LENGTH: Joi.number().default(64),
  API_KEY_ALGORITHM: Joi.string().default('sha256'),
  API_KEY_EXPIRES_DEFAULT_DAYS: Joi.number().default(365),

  // 감사 로그 설정
  AUDIT_ENABLED: Joi.boolean().default(true),
  AUDIT_RETENTION_DAYS: Joi.number().default(90),
  AUDIT_BATCH_SIZE: Joi.number().default(100),

  // 사용량 추적 설정
  USAGE_TRACKING_ENABLED: Joi.boolean().default(true),
  USAGE_AGGREGATION_INTERVAL: Joi.number().default(3600),
  USAGE_RETENTION_MONTHS: Joi.number().default(12),

  // 보안 설정
  MAX_LOGIN_ATTEMPTS: Joi.number().default(5),
  LOCKOUT_DURATION: Joi.number().default(900),
  SESSION_TIMEOUT: Joi.number().default(3600),

  // 알림 설정
  NOTIFICATION_ENABLED: Joi.boolean().default(false),
  WEBHOOK_URL: Joi.string().allow('').optional(),
  EMAIL_ENABLED: Joi.boolean().default(false),
  SMS_ENABLED: Joi.boolean().default(false),

  // 성능 설정
  CACHE_ENABLED: Joi.boolean().default(true),
  CACHE_TTL: Joi.number().default(300),
  MAX_CONCURRENT_REQUESTS: Joi.number().default(100),
  REQUEST_TIMEOUT: Joi.number().default(30000),
});
