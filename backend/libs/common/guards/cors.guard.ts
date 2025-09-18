import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getCorsConfig } from '../config/cors.config';

@Injectable()
export class CorsGuard implements CanActivate {
  private readonly logger = new Logger(CorsGuard.name);
  private corsConfig: ReturnType<typeof getCorsConfig>;

  constructor(private configService: ConfigService) {
    this.corsConfig = getCorsConfig(configService);
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.corsConfig.enabled) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const origin = request.headers.origin;

    // Origin이 없는 경우 (같은 도메인 요청) 허용
    if (!origin) {
      return true;
    }

    // Origin 검증
    if (!this.isOriginAllowed(origin)) {
      this.logger.warn(`CORS: Origin not allowed: ${origin}`, {
        origin,
        method: request.method,
        path: request.path,
        ip: this.getClientIp(request),
      });

      throw new ForbiddenException(`Origin ${origin} is not allowed by CORS policy`);
    }

    return true;
  }

  private isOriginAllowed(origin: string): boolean {
    if (typeof this.corsConfig.origin === 'boolean') {
      return this.corsConfig.origin;
    }

    if (Array.isArray(this.corsConfig.origin)) {
      return this.corsConfig.origin.includes(origin);
    }

    if (typeof this.corsConfig.origin === 'function') {
      let allowed = false;
      this.corsConfig.origin(origin, (err, allow) => {
        if (!err) {
          allowed = allow || false;
        }
      });
      return allowed;
    }

    return false;
  }

  private getClientIp(request: any): string {
    return (
      request.headers['x-forwarded-for']?.split(',')[0] ||
      request.headers['x-real-ip'] ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      request.ip ||
      'unknown'
    );
  }
}
