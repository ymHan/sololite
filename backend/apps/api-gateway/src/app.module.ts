import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

/**
 * API Gateway 애플리케이션 모듈
 * 
 * @description
 * - 게이트웨이의 모든 모듈을 통합 관리
 * - 환경 설정 및 로깅 설정
 * - 프록시, 인증, 헬스체크 모듈 통합
 */
@Module({
  imports: [
    // 환경 설정 모듈
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        '.env.local',
        '.env.development',
        '.env.common',
        '.env',
      ],
    }),
  ],
})
export class AppModule {}
