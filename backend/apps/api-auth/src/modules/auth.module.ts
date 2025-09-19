import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

// Controllers
import { AuthController } from '../controllers/auth.controller';

// Services
import { UserService } from '../services/user.service';
import { AuthService } from '../services/auth.service';
import { SessionService } from '../services/session.service';

// Entities from libs
import { User, Role, Permission, UserSession, LoginAttempt, ApiKey, AuditLog } from '@libs/entities/auth-service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Role,
      Permission,
      UserSession,
      LoginAttempt,
      ApiKey,
      AuditLog,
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
  providers: [UserService, AuthService, SessionService],
  exports: [UserService, AuthService, SessionService],
})
export class AuthModule {}
