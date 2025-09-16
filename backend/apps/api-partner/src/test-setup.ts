// Mock process.env for Jest environment
global.process = {
  ...global.process,
  env: {
    ...global.process.env,
    PORT: '3003',
    NODE_ENV: 'test',
    REDIS_HOST: 'localhost',
    REDIS_PORT: '6379',
    REDIS_PASSWORD: '',
    DATABASE_URL: 'postgresql://user:password@localhost:5432/test_db',
    JWT_SECRET: 'test_jwt_secret',
    API_KEY_SECRET: 'test_api_key_secret',
    ALLOWED_ORIGINS: 'http://localhost:3000',
    GRPC_URL: '0.0.0.0:50053',
    JWT_PRIVATE_KEY_PATH: 'test/private.pem',
    JWT_PUBLIC_KEY_PATH: 'test/public.pem',
    JWT_ALG: 'RS256',
    CORS_ORIGIN: '*',
    CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
    CORS_METHODS: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    CORS_ALLOWED_HEADERS:
      'Origin,X-Requested-With,Content-Type,Accept,Authorization,X-API-Key,X-Request-ID',
    CORS_EXPOSED_HEADERS: 'X-RateLimit-Limit,X-RateLimit-Remaining,X-RateLimit-Reset,X-Request-ID',
    CORS_CREDENTIALS: 'true',
    CORS_MAX_AGE: '86400',
    CORS_PREFLIGHT_CONTINUE: 'false',
    CORS_ENABLED: 'true',
  },
};

// Mock console.error to prevent it from polluting test output

console.error = jest.fn();

// Mock global functions
global.setInterval = jest.fn() as any;
global.clearInterval = jest.fn() as any;
global.setTimeout = jest.fn() as any;
global.clearTimeout = jest.fn() as any;
