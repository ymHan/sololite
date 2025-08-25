import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PartnerAuthGuard } from './guards/partner-auth.guard';
import { JwtStrategy } from './strategies/jwt.strategy';
import { Partner } from '../api-partner-service/src/partner/partner.entity';
import { ApiKey } from '../api-partner-service/src/partner/api-key.entity';
import { ApiKeyHistory } from '../api-partner-service/src/partner/api-key-history.entity';
import { Admin } from '../api-admin-service/src/admin/admin.entity';
import { AdminSession } from '../api-admin-service/src/admin/admin-session.entity';
import { AdminLoginAttempt } from '../api-admin-service/src/admin/admin-login-attempt.entity';
import { Role } from '../api-admin-service/src/admin/role.entity';
import { Permission } from '../api-admin-service/src/admin/permission.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        'apps/api-auth-service/.env',
        '.env.development',
        '.env.production',
        '.env.common'
      ],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cs: ConfigService) => ({
        type: 'postgres',
        host: cs.get('DB_WRITE_HOST') || 'localhost',
        port: cs.get('DB_WRITE_PORT') || 5432,
        username: cs.get('DB_USER') || 'postgres',
        password: cs.get('DB_PASS') || 'password',
        database: cs.get('DB_NAME') || 'sololite',
        entities: [Partner, ApiKey, ApiKeyHistory, Admin, AdminSession, AdminLoginAttempt, Role, Permission],
        synchronize: false,
        autoLoadEntities: true,
        logging: cs.get('NODE_ENV') === 'development',
      }),
    }),
    TypeOrmModule.forFeature([
      Partner, 
      ApiKey, 
      ApiKeyHistory, 
      Admin, 
      AdminSession, 
      AdminLoginAttempt, 
      Role, 
      Permission
    ]),
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (cs: ConfigService) => ({
        secret: cs.get('JWT_SECRET') || 'dev-jwt-secret-key-change-in-production',
        signOptions: { 
          expiresIn: cs.get('JWT_EXPIRES_IN') || '24h' 
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    {
      provide: APP_GUARD,
      useClass: PartnerAuthGuard,
    },
  ],
  exports: [AuthService, JwtModule],
})
export class AppModule {}
