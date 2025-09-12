import * as Joi from 'joi';

/** CORS 스키마 */
export const makeCorsJoi = () =>
  Joi.object({
    CORS_ENABLED: Joi.boolean().default(true),
    CORS_ALLOWED_ORIGINS: Joi.string().optional(),
    CORS_METHODS: Joi.string().default('GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS'),
    CORS_ALLOWED_HEADERS: Joi.string().default('Origin,X-Requested-With,Content-Type,Accept,Authorization,X-API-Key,X-Request-ID'),
    CORS_EXPOSED_HEADERS: Joi.string().default('X-RateLimit-Limit,X-RateLimit-Remaining,X-RateLimit-Reset,X-Request-ID'),
    CORS_CREDENTIALS: Joi.boolean().default(true),
    CORS_MAX_AGE: Joi.number().default(86400),
    CORS_PREFLIGHT_CONTINUE: Joi.boolean().default(false),
    CORS_OPTIONS_SUCCESS_STATUS: Joi.number().default(204),
  });
