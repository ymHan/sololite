import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ConfigService } from '@nestjs/config';
import { getCorsConfig } from '../config/cors.config';

@Injectable()
export class CorsMiddleware implements NestMiddleware {
  private readonly logger = new Logger(CorsMiddleware.name);
  private corsConfig: ReturnType<typeof getCorsConfig>;

  constructor(private configService: ConfigService) {
    this.corsConfig = getCorsConfig(configService);
  }

  use(req: Request, res: Response, next: NextFunction): void {
    if (!this.corsConfig.enabled) {
      return next();
    }

    const origin = req.headers.origin as string;
    
    // Origin 검증
    if (this.isOriginAllowed(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }

    // CORS 헤더 설정
    res.setHeader('Access-Control-Allow-Methods', this.corsConfig.methods.join(', '));
    res.setHeader('Access-Control-Allow-Headers', this.corsConfig.allowedHeaders.join(', '));
    res.setHeader('Access-Control-Expose-Headers', this.corsConfig.exposedHeaders.join(', '));
    res.setHeader('Access-Control-Max-Age', this.corsConfig.maxAge.toString());

    if (this.corsConfig.credentials) {
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }

    // Preflight 요청 처리
    if (req.method === 'OPTIONS') {
      res.status(this.corsConfig.optionsSuccessStatus);
      res.end();
      return;
    }

    // CORS 로깅
    this.logCorsRequest(req, res);

    next();
  }

  private isOriginAllowed(origin: string): boolean {
    if (!origin) {
      return false;
    }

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

  private logCorsRequest(req: Request, res: Response): void {
    const origin = req.headers.origin;
    const method = req.method;
    const path = req.path;

    this.logger.debug(`CORS request: ${method} ${path} from origin: ${origin}`, {
      origin,
      method,
      path,
      userAgent: req.headers['user-agent'],
      ip: this.getClientIp(req),
    });
  }

  private getClientIp(req: Request): string {
    return (
      req.headers['x-forwarded-for']?.toString().split(',')[0] ||
      req.headers['x-real-ip']?.toString() ||
      req.connection?.remoteAddress ||
      req.socket?.remoteAddress ||
      req.ip ||
      'unknown'
    );
  }
}
