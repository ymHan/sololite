import { registerAs } from '@nestjs/config';
import Joi from 'joi';

export default registerAs('bullmq', () => ({
  redis: {
    host: (process as any).env.REDIS_HOST || 'localhost',
    port: parseInt((process as any).env.REDIS_PORT || '6379'),
    db: parseInt((process as any).env.REDIS_DB || '0'),
    password: (process as any).env.REDIS_PASSWORD,
    prefix: (process as any).env.REDIS_PREFIX || 'api-bullmq',
  },
  queue: {
    defaultJobOptions: {
      removeOnComplete: 10,
      removeOnFail: 5,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
  },
  grpc: {
    url: (process as any).env.GRPC_URL || '0.0.0.0:50051',
    protoPath: (process as any).env.GRPC_PROTO_PATH || 'libs/proto/bullmq-service/bullmq.proto',
  },
}));

// 환경변수 검증 스키마
export const bullmqValidationSchema = Joi.object({
  REDIS_HOST: Joi.string().optional(),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_DB: Joi.number().default(0),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_PREFIX: Joi.string().default('api-bullmq'),
  GRPC_URL: Joi.string().default('0.0.0.0:50051'),
  GRPC_PROTO_PATH: Joi.string().default('libs/proto/bullmq-service/bullmq.proto'),
});
