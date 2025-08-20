import * as Joi from 'joi';

/** 서버 공통 스키마(NODE_ENV/PORT/LOG_LEVEL) */
export const makeServerJoi = () =>
  Joi.object({
    NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
    PORT: Joi.number().default(3000),
    LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'debug').default('info'),
  });

/** DB 스키마(prefix 예: 'ADMIN' | 'AUTH' | 'CAMERA') */
export const makeDbJoi = (
  prefix: string,
  opts?: { defaultSchema?: string; defaultSsl?: boolean },
) => {
  const p = (k: string) => `${prefix}_DB_${k}`;
  return Joi.object({
    [p('HOST')]: Joi.string().required(),
    [p('PORT')]: Joi.number().default(5432),
    [p('READ_HOST')]: Joi.string().default(Joi.ref(p('HOST'))),
    [p('READ_PORT')]: Joi.number().default(6432),
    [p('USER')]: Joi.string().required(),
    [p('PASS')]: Joi.string().allow('').required(),
    [p('NAME')]: Joi.string().required(),
    [p('SCHEMA')]: Joi.string().default(opts?.defaultSchema ?? undefined),
    [p('SSL')]: Joi.boolean()
      .truthy('true')
      .falsy('false')
      .default(opts?.defaultSsl ?? false),
  });
};

/** Redis 스키마(공통 REDIS_* 사용, prefix 기본값만 다르게) */
export const makeRedisJoi = (defaultKeyPrefix: string) =>
  Joi.object({
    REDIS_HOST: Joi.string().optional(),
    REDIS_PORT: Joi.number().default(6379),
    REDIS_DB: Joi.number().default(0),
    REDIS_PASSWORD: Joi.string().allow('').optional(),
    REDIS_PREFIX: Joi.string().default(defaultKeyPrefix),
  });

/** JWT 스키마(주로 auth 서비스) */
export const makeJwtJoi = () =>
  Joi.object({
    JWT_ISSUER: Joi.string().required(),
    JWT_AUDIENCE: Joi.string().required(),
    ACCESS_TOKEN_TTL: Joi.number().integer().min(60).default(3600),
    REFRESH_TOKEN_TTL: Joi.number().integer().min(3600).default(1209600),
    JWT_PRIVATE_KEY_PATH: Joi.string().required(),
    JWT_PUBLIC_KEY_PATH: Joi.string().required(),
    JWT_ALG: Joi.string().valid('RS256', 'RS384', 'RS512').default('RS256'),
  });

/** 여러 조각을 하나의 스키마로 합치기 */
export const mergeJoi = (...schemas: Joi.ObjectSchema[]) =>
  schemas.reduce((acc, s) => acc.keys(s.describe().keys ?? {}), Joi.object()) as Joi.ObjectSchema;
