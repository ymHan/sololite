import { registerAs } from '@nestjs/config';
import * as Joi from 'joi';

export const bullmqValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3006),
  GRPC_BIND: Joi.string().default('0.0.0.0:50055'),
  DATABASE_URL: Joi.string().required(),
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().optional().allow(''),
  CORS_ORIGIN: Joi.string().default('*'),
});

export default registerAs('bullmq', () => ({
  env: process.env.NODE_ENV,
  port: parseInt(process.env.PORT || '3006', 10),
  grpc: {
    bind: process.env.GRPC_BIND || '0.0.0.0:50055',
  },
  database: {
    url: process.env.DATABASE_URL,
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  corsOrigin: process.env.CORS_ORIGIN || '*',
}));
