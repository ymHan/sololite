import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface RequestLog {
  requestId: string;
  method: string;
  url: string;
  userAgent: string;
  ip: string;
  userId?: string;
  partnerId?: string;
  timestamp: Date;
  responseTime: number;
  statusCode: number;
  success: boolean;
  error?: string;
  service?: string;
  responseSize?: number;
  memoryUsage?: number;
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    // Generate or get request ID
    const requestId = request.headers['x-request-id'] as string || uuidv4();
    request.headers['x-request-id'] = requestId;

    const startTime = Date.now();
    const timestamp = new Date();

    // Extract request information
    const requestInfo = {
      requestId,
      method: request.method,
      url: request.url,
      userAgent: request.headers['user-agent'] || 'unknown',
      ip: this.getClientIp(request),
      userId: (request as any).user?.id,
      partnerId: (request as any).user?.partnerId,
      timestamp,
    };

    // Log incoming request
    this.logRequest(requestInfo);

    return next.handle().pipe(
      tap((data) => {
        const responseTime = Date.now() - startTime;
        const statusCode = response.statusCode;

        const requestLog: RequestLog = {
          ...requestInfo,
          responseTime,
          statusCode,
          success: statusCode >= 200 && statusCode < 400,
          service: this.extractServiceFromUrl(request.url),
          responseSize: this.calculateResponseSize(data),
          memoryUsage: process.memoryUsage().heapUsed,
        };

        this.logResponse(requestLog, data);
      }),
      catchError((error) => {
        const responseTime = Date.now() - startTime;
        const statusCode = error.status || 500;

        const requestLog: RequestLog = {
          ...requestInfo,
          responseTime,
          statusCode,
          success: false,
          error: error.message,
          service: this.extractServiceFromUrl(request.url),
          memoryUsage: process.memoryUsage().heapUsed,
        };

        this.logError(requestLog, error);
        throw error;
      }),
    );
  }

  private getClientIp(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      request.headers['x-real-ip'] as string ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      'unknown'
    );
  }

  private logRequest(requestInfo: any): void {
    const logLevel = this.getLogLevel(requestInfo.url);
    
    if (logLevel === 'debug') {
      this.logger.debug('Incoming request', requestInfo);
    } else if (logLevel === 'log') {
      this.logger.log('Incoming request', requestInfo);
    }
  }

  private logResponse(requestLog: RequestLog, data: any): void {
    const logLevel = this.getLogLevel(requestLog.url);
    
    if (requestLog.success) {
      if (logLevel === 'debug') {
        this.logger.debug('Request completed successfully', {
          ...requestLog,
          responseSize: this.calculateResponseSize(data),
        });
      } else if (logLevel === 'log') {
        this.logger.log('Request completed successfully', {
          requestId: requestLog.requestId,
          method: requestLog.method,
          url: requestLog.url,
          statusCode: requestLog.statusCode,
          responseTime: requestLog.responseTime,
        });
      }
    } else {
      this.logger.warn('Request completed with error', {
        ...requestLog,
        responseSize: this.calculateResponseSize(data),
      });
    }
  }

  private logError(requestLog: RequestLog, error: any): void {
    this.logger.error('Request failed', {
      ...requestLog,
      errorStack: error.stack,
      errorCode: error.code,
    });
  }

  private getLogLevel(url: string): 'debug' | 'log' | 'warn' | 'error' {
    // Health check endpoints - debug level
    if (url.includes('/health') || url.includes('/metrics')) {
      return 'debug';
    }

    // API endpoints - log level
    if (url.startsWith('/api/')) {
      return 'log';
    }

    // Everything else - debug level
    return 'debug';
  }

  private calculateResponseSize(data: any): number {
    try {
      return JSON.stringify(data).length;
    } catch {
      return 0;
    }
  }

  private extractServiceFromUrl(url: string): string {
    // URL에서 서비스 이름 추출
    if (url.includes('/api/v1/admin')) return 'admin-service';
    if (url.includes('/api/v1/camera')) return 'camera-service';
    if (url.includes('/api/v1/partner')) return 'partner-service';
    if (url.includes('/api/v1/wza-monitor')) return 'wza-monitor-service';
    if (url.includes('/api/v1/gateway')) return 'gateway-service';
    return 'unknown';
  }
}
