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
        'apps/api-admin-service/.env',              // 1순위: 서비스별 고유 설정
        '.env.development',                         // 2순위: 개발 환경 공통 설정
        '.env.production',                          // 3순위: 프로덕션 환경 공통 설정
        '.env.common'                               // 4순위: 모든 환경 공통 설정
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
