import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { 
  bootstrapApp, 
  AuthModule as CommonAuthModule,
  DatabaseModule,
  CommonLoggerModule,
  AppConfigModule,
  getCorsConfig,
  getRateLimitConfig
} from '@libs/common';
import { GatewayModule } from './modules/gateway.module';
import { ProxyModule } from './modules/proxy.module';
import { AuthModule } from './modules/auth.module';
import { HealthModule } from './modules/health.module';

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
    // 공통 설정 모듈
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        '.env.local',
        '.env.development',
        '.env.common',
        '.env',
      ],
    }),
    
    // 공통 앱 설정 모듈
    AppConfigModule,
    
    // 공통 로거 모듈
    CommonLoggerModule,
    
    // 공통 인증 모듈
    CommonAuthModule,
    
    // 공통 데이터베이스 모듈 (필요시)
    // DatabaseModule,
    
    // 게이트웨이 모듈들
    GatewayModule,
    ProxyModule,
    AuthModule,
    HealthModule,
  ],
})
export class AppModule {}
