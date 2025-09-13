export const environment = {
  production: false,
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // API Gateway 설정
  gateway: {
    name: 'SoliLite API Gateway',
    version: '1.0.0',
    cors: {
      origins: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
      credentials: true,
    },
  },

  // JWT 설정
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },

  // 서비스 URL 설정
  services: {
    apiPartner: process.env.API_PARTNER_URL || 'http://localhost:3001',
    apiBullmq: process.env.API_BULLMQ_URL || 'http://localhost:3002',
  },

  // 로깅 설정
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    pretty: process.env.NODE_ENV !== 'production',
  },

  // 헬스체크 설정
  healthCheck: {
    timeout: parseInt(process.env.HEALTH_CHECK_TIMEOUT || '5000'),
    interval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000'),
  },

  // 프록시 설정
  proxy: {
    timeout: parseInt(process.env.PROXY_TIMEOUT || '30000'),
    maxRedirects: parseInt(process.env.PROXY_MAX_REDIRECTS || '5'),
  },
};
