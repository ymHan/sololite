export const environment = {
  production: true,
  cameraControl: {
    port: parseInt(process.env.CAMERA_CONTROL_PORT || '3090', 10),
    maxRetries: parseInt(process.env.CAMERA_CONTROL_MAX_RETRIES || '3', 10),
    commandTimeoutMs: parseInt(process.env.CAMERA_CONTROL_COMMAND_TIMEOUT_MS || '5000', 10),
    sessionTimeoutSeconds: parseInt(process.env.CAMERA_CONTROL_SESSION_TIMEOUT_SECONDS || '3600', 10),
    rateLimitPerMinute: parseInt(process.env.CAMERA_CONTROL_RATE_LIMIT_PER_MINUTE || '1000', 10),
  },
  database: {
    write: {
      host: process.env.DB_WRITE_HOST,
      port: parseInt(process.env.DB_WRITE_PORT || '5432', 10),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.CAMERA_CONTROL_DB_NAME,
    },
    read: {
      host: process.env.DB_READ_HOST || process.env.DB_WRITE_HOST,
      port: parseInt(process.env.DB_READ_PORT || process.env.DB_WRITE_PORT || '5432', 10),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.CAMERA_CONTROL_DB_NAME,
    },
  },
  redis: {
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'https://your-domain.com',
    credentials: process.env.CORS_CREDENTIALS === 'true',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'error',
  },
};
