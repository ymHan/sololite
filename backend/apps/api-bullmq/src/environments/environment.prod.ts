export const environment = {
  production: true,
  port: (process as any).env.PORT || 3002,
  nodeEnv: (process as any).env.NODE_ENV || 'production',

  // BullMQ Service 설정
  service: {
    name: 'SoliLite BullMQ Service',
    version: '1.0.0',
    cors: {
      origins: (process as any).env.ALLOWED_ORIGINS?.split(',') || [],
      credentials: true,
    },
  },

  // Redis 설정
  redis: {
    host: (process as any).env.REDIS_HOST,
    port: parseInt((process as any).env.REDIS_PORT || '6379'),
    password: (process as any).env.REDIS_PASSWORD,
    db: parseInt((process as any).env.REDIS_DB || '0'),
  },

  // BullMQ 설정
  bullmq: {
    redis: {
      host: (process as any).env.REDIS_HOST,
      port: parseInt((process as any).env.REDIS_PORT || '6379'),
      password: (process as any).env.REDIS_PASSWORD,
      db: parseInt((process as any).env.REDIS_DB || '0'),
    },
    queue: {
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    },
  },

  // gRPC 설정
  grpc: {
    url: (process as any).env.GRPC_URL || '0.0.0.0:50051',
    protoPath: (process as any).env.GRPC_PROTO_PATH || 'libs/proto/bullmq-service/bullmq.proto',
  },

  // 데이터베이스 설정
  database: {
    host: (process as any).env.DATABASE_HOST,
    port: parseInt((process as any).env.DATABASE_PORT || '5432'),
    username: (process as any).env.DATABASE_USERNAME,
    password: (process as any).env.DATABASE_PASSWORD,
    database: (process as any).env.DATABASE_NAME,
  },

  // 로깅 설정
  logging: {
    level: (process as any).env.LOG_LEVEL || 'warn',
    pretty: false,
  },
};
