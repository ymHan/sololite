import { Module } from '@nestjs/common';
import {
  CommonConfigModule,
  makeServerJoi,
  makeDbJoi,
  makeRedisJoi,
  makeJwtJoi,
  mergeJoi,
  serverLoader,
  dbLoader,
  redisLoader,
  jwtLoader,
} from '@common/config';

@Module({
  imports: [
    CommonConfigModule.register({
      envFilePath: ['apps/api-auth-service/.env', '.env'],
      validationSchema: mergeJoi(
        makeServerJoi(),
        makeDbJoi('AUTH', { defaultSchema: 'auth' }),
        makeRedisJoi('auth:'),
        makeJwtJoi(),
      ),
      load: [
        () => serverLoader(),
        () => dbLoader('AUTH', { schema: 'auth' }),
        () => redisLoader('auth:'),
        () => jwtLoader(),
      ],
    }),
  ],
})
export class AppConfigModule {}
