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
      envFilePath: ['apps/api-admin-service/.env', '.env'],
      validationSchema: mergeJoi(
        makeServerJoi(),
        makeDbJoi('ADMIN', { defaultSchema: 'admin', defaultSsl: false }),
        makeRedisJoi('admin:'),
      ),
      load: [
        () => serverLoader(),
        () => dbLoader('ADMIN', { schema: 'admin', ssl: false }),
        () => redisLoader('admin:'),
      ],
    }),
  ],
})
export class AppConfigModule {}
