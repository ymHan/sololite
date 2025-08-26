import Joi from 'joi';

export const validationSchema = Joi.object({
  DB_HOST: Joi.string().hostname().required(),
  DB_WRITE_PORT: Joi.number().port().default(5432),
  DB_READ_PORT: Joi.number().port().default(6432),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_NAME: Joi.string().required(),
  GRPC_URL: Joi.string().default('0.0.0.0:50052'),
});
