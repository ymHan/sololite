import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

// Controllers
import { GatewayController } from '../controllers/gateway.controller';
import { AdminProxyController } from '../controllers/admin-proxy.controller';
import { CameraProxyController } from '../controllers/camera-proxy.controller';
import { PartnerProxyController } from '../controllers/partner-proxy.controller';
import { WzaMonitorProxyController } from '../controllers/wza-monitor-proxy.controller';
import { AuthProxyController } from '../controllers/auth-proxy.controller';

// Services
import { GatewayService } from '../services/gateway.service';
import { ServiceRegistryService } from '../services/service-registry.service';
import { LoadBalancerService } from '../services/load-balancer.service';
import { CircuitBreakerService } from '../services/circuit-breaker.service';
import { AuthService } from '../services/auth.service';

// Guards
// Guards are imported but not used in module providers

// Filters
import { GatewayExceptionFilter } from '../filters/gateway-exception.filter';

// Interceptors
import { LoggingInterceptor } from '../interceptors/logging.interceptor';

// Middleware
import { ThrottlerGuard } from '@nestjs/throttler';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    JwtModule.registerAsync({
      global: true,
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '1h'),
        },
      }),
      inject: [ConfigService],
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        throttlers: [
          {
            ttl: configService.get<number>('RATE_LIMIT_TTL', 60) * 1000,
            limit: configService.get<number>('RATE_LIMIT_LIMIT', 100),
          },
        ],
        skipIf: (context) => {
          // Skip rate limiting for health checks
          const request = context.switchToHttp().getRequest();
          return request.url?.includes('/health');
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [
    GatewayController,
    AdminProxyController,
    CameraProxyController,
    PartnerProxyController,
    WzaMonitorProxyController,
    AuthProxyController,
  ],
  providers: [
    // Core Services
    GatewayService,
    ServiceRegistryService,
    LoadBalancerService,
    CircuitBreakerService,
    AuthService,

    // Global Guards
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },

    // Global Filters
    {
      provide: APP_FILTER,
      useClass: GatewayExceptionFilter,
    },

    // Global Interceptors
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
  exports: [
    GatewayService,
    ServiceRegistryService,
    LoadBalancerService,
    CircuitBreakerService,
    AuthService,
  ],
})
export class GatewayModule {}
