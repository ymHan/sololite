import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';

@Injectable()
export class PerformanceInterceptor implements NestInterceptor {
  private readonly logger = new Logger(PerformanceInterceptor.name);
  private readonly slowRequestThreshold = 1000; // 1초

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const requestId = request.headers['x-request-id'] as string;

    const startTime = Date.now();
    const { method, url } = request;

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        const { statusCode } = response;

        // 느린 요청 감지 및 로깅
        if (duration > this.slowRequestThreshold) {
          this.logger.warn(`Slow Request Detected: ${method} ${url} - ${duration}ms`, {
            requestId,
            method,
            url,
            duration,
            statusCode,
            threshold: this.slowRequestThreshold,
            timestamp: new Date().toISOString(),
          });
        }

        // 성능 메트릭 헤더 추가
        response.setHeader('x-response-time', `${duration}ms`);
        response.setHeader('x-performance-threshold', `${this.slowRequestThreshold}ms`);
      }),
    );
  }
}
