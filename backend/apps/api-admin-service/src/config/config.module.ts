import { Module } from '@nestjs/common';
import {
  CommonConfigModule,
  makeServerJoi,
  makeDbJoi,
  makeRedisJoi,
  mergeJoi,
  serverLoader,
  dbLoader,
  redisLoader,
} from '@common/config';

@Module({
  imports: [
    CommonConfigModule.register({
      envFilePath: [
        'apps/api-admin-service/.env.development',
        'apps/api-admin-service/.env.production', 
        'apps/api-admin-service/.env',
        '.env.development',
        '.env.production',
        '.env'
      ],
      validationSchema: mergeJoi(
        makeServerJoi(),
        makeDbJoi('ADMIN', { defaultSsl: false }),
        makeRedisJoi('admin:'),
      ),
      load: [
        () => serverLoader(),
        () => dbLoader('ADMIN', { ssl: false }),
        () => redisLoader('admin:'),
      ],
    }),
  ],
})
export class AppConfigModule {}
