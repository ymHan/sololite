import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

// Entities
import {
  User,
  UserSession,
  LoginAttempt,
  SecurityPolicy,
  IpAccessControl,
} from '../entities';

// Services
import {
  UserService,
  AuthService,
  UserSessionService,
  LoginAttemptService,
  IpAccessControlService,
  SecurityPolicyService,
} from '../services';

// Controllers
import { AuthController } from '../controllers/auth.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UserSession,
      LoginAttempt,
      SecurityPolicy,
      IpAccessControl,
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET', 'your-secret-key'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '1h'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    UserService,
    AuthService,
    UserSessionService,
    LoginAttemptService,
    IpAccessControlService,
    SecurityPolicyService,
  ],
  exports: [
    UserService,
    AuthService,
    UserSessionService,
    LoginAttemptService,
    IpAccessControlService,
    SecurityPolicyService,
  ],
})
export class AuthModule {}
