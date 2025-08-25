// apps/api-gateway/src/config/environment.config.ts

export interface GatewayEnvironmentConfig {
  // Service Configuration
  nodeEnv: string;
  serviceName: string;
  logLevel: string;
  logFormat: 'human' | 'json';
  logTimestampFormat: string;
  logEnableColors: boolean;
  debug: boolean;

  // HTTP Server Configuration
  port: number;
  host: string;
  corsOrigin: string[];
  corsCredentials: boolean;

  // API Documentation
  swaggerEnabled: boolean;
  swaggerTitle: string;
  swaggerDescription: string;
  swaggerVersion: string;
  swaggerPath: string;

  // Authentication & Security
  jwtSecret: string;
  jwtExpiresIn: string;
  jwtRefreshExpiresIn: string;
  bcryptRounds: number;

  // Rate Limiting
  rateLimitEnabled: boolean;
  rateLimitWindow: number;
  rateLimitMaxRequests: number;
  rateLimitSkipSuccessfulRequests: boolean;

  // Request/Response Configuration
  requestTimeout: number;
  responseTimeout: number;
  maxRequestSize: string;
  compressionEnabled: boolean;

  // gRPC Client Configuration
  grpcTimeout: number;
  grpcKeepaliveTime: number;
  grpcKeepaliveTimeout: number;
  grpcKeepalivePermitWithoutCalls: boolean;

  // External gRPC Services
  adminServiceUrl: string;
  authServiceUrl: string;
  partnerServiceUrl: string;
  cameraServiceUrl: string;
  mediaServiceUrl: string;
  queueServiceUrl: string;

  // Validation
  validationWhitelist: boolean;
  validationTransform: boolean;
  validationForbidNonWhitelisted: boolean;
  validationForbidUnknownValues: boolean;
}

export const getGatewayEnvironmentConfig = (): GatewayEnvironmentConfig => {
  return {
    // Service Configuration
    nodeEnv: process.env.NODE_ENV || 'development',
    serviceName: process.env.SERVICE_NAME || 'api-gateway',
    logLevel: process.env.LOG_LEVEL || 'debug',
    logFormat: (process.env.LOG_FORMAT as 'human' | 'json') || 'human',
    logTimestampFormat: process.env.LOG_TIMESTAMP_FORMAT || 'YYYY-MM-DD HH:mm:ss',
    logEnableColors: process.env.LOG_ENABLE_COLORS === 'true',
    debug: process.env.DEBUG === 'true',

    // HTTP Server Configuration
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || '0.0.0.0',
    corsOrigin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
    corsCredentials: process.env.CORS_CREDENTIALS === 'true',

    // API Documentation
    swaggerEnabled: process.env.SWAGGER_ENABLED !== 'false', // 기본값을 true로 변경
    swaggerTitle: process.env.SWAGGER_TITLE || 'Sololite API Gateway',
    swaggerDescription: process.env.SWAGGER_DESCRIPTION || 'Sololite API Gateway - 통합 API 문서',
    swaggerVersion: process.env.SWAGGER_VERSION || '1.0.0',
    swaggerPath: process.env.SWAGGER_PATH || 'api-docs',

    // Authentication & Security
    jwtSecret: process.env.JWT_SECRET || 'dev-jwt-secret-key-change-in-production',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '10', 10),

    // Rate Limiting
    rateLimitEnabled: process.env.RATE_LIMIT_ENABLED === 'true',
    rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '900000', 10),
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    rateLimitSkipSuccessfulRequests: process.env.RATE_LIMIT_SKIP_SUCCESSFUL_REQUESTS === 'true',

    // Request/Response Configuration
    requestTimeout: parseInt(process.env.REQUEST_TIMEOUT || '30000', 10),
    responseTimeout: parseInt(process.env.RESPONSE_TIMEOUT || '30000', 10),
    maxRequestSize: process.env.MAX_REQUEST_SIZE || '10mb',
    compressionEnabled: process.env.COMPRESSION_ENABLED === 'true',

    // gRPC Client Configuration
    grpcTimeout: parseInt(process.env.GRPC_TIMEOUT || '10000', 10),
    grpcKeepaliveTime: parseInt(process.env.GRPC_KEEPALIVE_TIME || '120000', 10),
    grpcKeepaliveTimeout: parseInt(process.env.GRPC_KEEPALIVE_TIMEOUT || '20000', 10),
    grpcKeepalivePermitWithoutCalls: process.env.GRPC_KEEPALIVE_PERMIT_WITHOUT_CALLS === 'true',

    // External gRPC Services
    adminServiceUrl: process.env.ADMIN_SERVICE_URL || 'localhost:50051',
    authServiceUrl: process.env.AUTH_SERVICE_URL || 'localhost:50052',
    partnerServiceUrl: process.env.PARTNER_SERVICE_URL || 'localhost:50053',
    cameraServiceUrl: process.env.CAMERA_SERVICE_URL || 'localhost:50054',
    mediaServiceUrl: process.env.MEDIA_SERVICE_URL || 'localhost:50055',
    queueServiceUrl: process.env.QUEUE_SERVICE_URL || 'localhost:50056',

    // Validation
    validationWhitelist: process.env.VALIDATION_WHITELIST === 'true',
    validationTransform: process.env.VALIDATION_TRANSFORM === 'true',
    validationForbidNonWhitelisted: process.env.VALIDATION_FORBID_NON_WHITELISTED === 'true',
    validationForbidUnknownValues: process.env.VALIDATION_FORBID_UNKNOWN_VALUES === 'true',
  };
};

// 환경별 설정 가져오기
export const getConfig = () => {
  const config = getGatewayEnvironmentConfig();
  
  // 환경별 기본값 설정
  if (config.nodeEnv === 'production') {
    config.logLevel = 'warn';
    config.logFormat = 'json';
    config.logEnableColors = false;
    config.swaggerEnabled = false;
    config.debug = false;
  }
  
  return config;
};
