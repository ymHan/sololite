import { ConfigService } from '@nestjs/config';

export interface CorsConfig {
  enabled: boolean;
  origin: string | string[] | boolean | ((origin: string, callback: (err: Error | null, allow?: boolean) => void) => void);
  methods: string[];
  allowedHeaders: string[];
  exposedHeaders: string[];
  credentials: boolean;
  maxAge: number;
  preflightContinue: boolean;
  optionsSuccessStatus: number;
}

export const getCorsConfig = (configService: ConfigService): CorsConfig => {
  const environment = configService.get('NODE_ENV', 'development');
  
  // 환경별 기본 설정
  const defaultOrigins = {
    development: [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:8080',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:8080',
    ],
    production: [],
    test: ['http://localhost:3000'],
  };

  // 환경변수에서 허용된 오리진 가져오기
  const allowedOrigins = configService.get('CORS_ALLOWED_ORIGINS');
  const origins = allowedOrigins 
    ? allowedOrigins.split(',').map((origin: string) => origin.trim())
    : defaultOrigins[environment as keyof typeof defaultOrigins] || [];

  return {
    enabled: configService.get('CORS_ENABLED', 'true') === 'true',
    origin: origins.length > 0 ? origins : true, // 모든 오리진 허용
    methods: configService.get('CORS_METHODS', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS').split(',').map((method: string) => method.trim()),
    allowedHeaders: configService.get('CORS_ALLOWED_HEADERS', 'Origin,X-Requested-With,Content-Type,Accept,Authorization,X-API-Key,X-Request-ID').split(',').map((header: string) => header.trim()),
    exposedHeaders: configService.get('CORS_EXPOSED_HEADERS', 'X-RateLimit-Limit,X-RateLimit-Remaining,X-RateLimit-Reset,X-Request-ID').split(',').map((header: string) => header.trim()),
    credentials: configService.get('CORS_CREDENTIALS', 'true') === 'true',
    maxAge: parseInt(configService.get('CORS_MAX_AGE', '86400'), 10), // 24시간
    preflightContinue: configService.get('CORS_PREFLIGHT_CONTINUE', 'false') === 'true',
    optionsSuccessStatus: parseInt(configService.get('CORS_OPTIONS_SUCCESS_STATUS', '204'), 10),
  };
};

export const CORS_CONFIG_KEY = 'CORS_CONFIG';
