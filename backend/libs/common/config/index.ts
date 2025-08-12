// libs/common/config/src/index.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import Joi from 'joi';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      validationSchema: Joi.object({
        // Postgres (HAProxy VIP + 포트 분리)
        DB_WRITE_HOST: Joi.string().required(), // ex) 10.60.1.50
        DB_WRITE_PORT: Joi.number().default(5432),
        DB_READ_HOST: Joi.string().required(), // ex) 10.60.1.51
        DB_PORT: Joi.number().default(6432),

        // DB Credentials
        DB_USER: Joi.string().required(),
        DB_PASS: Joi.string().allow('').required(),
        DB_NAME: Joi.string().required(),

        DB_POOL_MAX: Joi.number().default(20),
        DB_POOL_MIN: Joi.number().default(0),
        DB_STATEMENT_TIMEOUT_MS: Joi.number().default(0), // 0이면 무제한

        // Redis (BullMQ)
        REDIS_HOST: Joi.string().required(),
        REDIS_PORT: Joi.number().default(6379),
        REDIS_PASS: Joi.string().allow('').optional(),
        // NODE
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
      }),
    }),
  ],
  exports: [ConfigModule],
})
export class CommonConfigModule {}
