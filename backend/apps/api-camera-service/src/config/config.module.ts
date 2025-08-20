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
      envFilePath: ['apps/api-camera-service/.env', '.env'],
      validationSchema: mergeJoi(
        makeServerJoi(),
        makeDbJoi('CAMERA', { defaultSchema: 'camera' }),
        makeRedisJoi('camera:'),
      ),
      load: [
        () => serverLoader(),
        () => dbLoader('CAMERA', { schema: 'camera' }),
        () => redisLoader('camera:'),
      ],
    }),
  ],
})
export class AppConfigModule {}
