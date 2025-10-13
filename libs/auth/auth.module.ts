import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { jwtConfig } from '@libs/config';
import { SagaModule } from '@libs/saga';
import { AuthService } from './services/auth.service';
import { JwtService } from './services/jwt.service';
import { UserService } from './services/user.service';
import { SessionService } from './services/session.service';
import { PermissionService } from './services/permission.service';
import { RedisService } from '@libs/shared/services/redis.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { User } from '@libs/entities/auth-service/user.entity';
import { UserSession } from '@libs/entities/auth-service/user-session.entity';
import { Role } from '@libs/entities/auth-service/role.entity';
import { Permission } from '@libs/entities/auth-service/permission.entity';

/**
 * 인증 모듈
 * 
 * 애플리케이션의 인증 및 인가 기능을 제공하는 핵심 모듈입니다.
 * JWT 토큰 기반 인증과 Passport 전략을 통합하여 사용자 인증을 처리합니다.
 * 
 * 주요 기능:
 * - JWT 토큰 생성 및 검증
 * - Passport 전략 등록 및 관리
 * - 인증 관련 설정 관리
 * - 인증 서비스 및 가드 제공
 * - 사용자, 세션, 권한 관리
 * 
 * @Module AuthModule
 */
@Module({
  imports: [
    /** Passport 모듈 등록 - JWT를 기본 전략으로 설정 */
    PassportModule.register({ defaultStrategy: 'jwt' }),
    
    /** JWT 모듈 비동기 등록 - 설정 서비스를 통해 동적 구성 */
    JwtModule.registerAsync({
      imports: [ConfigModule.forFeature(jwtConfig)],
      useFactory: (configService: ConfigService) => ({
        /** JWT 서명에 사용할 비밀키 */
        secret: configService.get('jwt.secret'),
        signOptions: {
          /** 토큰 만료 시간 설정 */
          expiresIn: configService.get('jwt.expiresIn'),
        },
      }),
      inject: [ConfigService],
    }),
    
    /** Saga 모듈 - ReadWriteSplitService 제공 */
    SagaModule,
    
    /** TypeORM 엔티티 등록 - ReadWriteSplitService 사용으로 제거 */
    // TypeOrmModule.forFeature([
    //   User,
    //   UserSession,
    //   Role,
    //   Permission,
    // ]),
  ],
  /** 인증 관련 서비스들 등록 */
  providers: [
    AuthService,
    JwtService,
    UserService,
    SessionService,
    PermissionService,
    RedisService,
    JwtStrategy,
    JwtRefreshStrategy,
    LocalStrategy,
    JwtAuthGuard,
  ],
  /** 다른 모듈에서 사용할 수 있도록 서비스 및 모듈 내보내기 */
  exports: [
    JwtModule, 
    PassportModule,
    AuthService,
    JwtService,
    UserService,
    SessionService,
    PermissionService,
    RedisService,
    JwtAuthGuard,
  ],
})
export class AuthModule {}
