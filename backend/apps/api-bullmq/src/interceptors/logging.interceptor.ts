import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const { method, url, body, query, params } = request;
    const userAgent = request.get('User-Agent') || '';
    const ip = request.ip || request.connection.remoteAddress;
    const requestId = request.headers['x-request-id'] || 'unknown';

    const startTime = Date.now();

    this.logger.log(`[${requestId}] ${method} ${url} - ${ip} - ${userAgent}`, 'Request');

    if (Object.keys(body || {}).length > 0) {
      this.logger.debug(`[${requestId}] Request Body: ${JSON.stringify(body)}`);
    }

    if (Object.keys(query || {}).length > 0) {
      this.logger.debug(`[${requestId}] Query Params: ${JSON.stringify(query)}`);
    }

    if (Object.keys(params || {}).length > 0) {
      this.logger.debug(`[${requestId}] Route Params: ${JSON.stringify(params)}`);
    }

    return next.handle().pipe(
      tap((data) => {
        const endTime = Date.now();
        const duration = endTime - startTime;

        this.logger.log(
          `[${requestId}] ${method} ${url} - ${response.statusCode} - ${duration}ms`,
          'Response',
        );

        if (process.env.NODE_ENV === 'development') {
          this.logger.debug(`[${requestId}] Response Data: ${JSON.stringify(data)}`);
        }
      }),
      catchError((error) => {
        const endTime = Date.now();
        const duration = endTime - startTime;

        this.logger.error(
          `[${requestId}] ${method} ${url} - ERROR - ${duration}ms`,
          error.stack,
          'Error',
        );

        this.logger.error(
          `[${requestId}] Error Details: ${JSON.stringify({
            message: error.message,
            status: error.status || 500,
            code: error.code || 'INTERNAL_ERROR',
          })}`,
        );

        return throwError(() => error);
      }),
    );
  }
}
