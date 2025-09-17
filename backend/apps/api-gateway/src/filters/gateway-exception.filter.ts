import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    requestId?: string;
    path?: string;
    method?: string;
  };
  metadata?: {
    service?: string;
    responseTime?: number;
    version?: string;
  };
}

@Catch()
export class GatewayExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GatewayExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const errorResponse = this.buildErrorResponse(exception, request);

    // Log the error
    this.logError(exception, request, errorResponse);

    // Send error response
    response
      .status(
        errorResponse.error.code === 'UNAUTHORIZED'
          ? 401
          : errorResponse.error.code === 'FORBIDDEN'
            ? 403
            : errorResponse.error.code === 'NOT_FOUND'
              ? 404
              : 500,
      )
      .json(errorResponse);
  }

  private buildErrorResponse(exception: unknown, request: Request): ErrorResponse {
    const timestamp = new Date().toISOString();
    const requestId = (request.headers['x-request-id'] as string) || 'unknown';

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();

      let message: string;
      let code: string;
      let details: any;

      if (typeof response === 'string') {
        message = response;
        code = this.getErrorCodeFromStatus(status);
      } else if (typeof response === 'object' && response !== null) {
        const errorObj = response as any;
        message = errorObj.message || errorObj.error || 'Internal server error';
        code = errorObj.code || this.getErrorCodeFromStatus(status);
        details = errorObj.details || errorObj.stack;
      } else {
        message = 'Internal server error';
        code = 'INTERNAL_ERROR';
      }

      return {
        success: false,
        error: {
          code,
          message,
          details,
          timestamp,
          requestId,
          path: request.url,
          method: request.method,
        },
        metadata: {
          version: '1.0.0',
        },
      };
    }

    // Handle unknown errors
    const error = exception as Error;
    return {
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
        details: process.env['NODE_ENV'] === 'development' ? error.stack : undefined,
        timestamp,
        requestId,
        path: request.url,
        method: request.method,
      },
      metadata: {
        version: '1.0.0',
      },
    };
  }

  private getErrorCodeFromStatus(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'BAD_REQUEST';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return 'VALIDATION_ERROR';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'RATE_LIMIT_EXCEEDED';
      case HttpStatus.INTERNAL_SERVER_ERROR:
        return 'INTERNAL_ERROR';
      case HttpStatus.BAD_GATEWAY:
        return 'BAD_GATEWAY';
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 'SERVICE_UNAVAILABLE';
      case HttpStatus.GATEWAY_TIMEOUT:
        return 'GATEWAY_TIMEOUT';
      default:
        return 'UNKNOWN_ERROR';
    }
  }

  private logError(exception: unknown, request: Request, errorResponse: ErrorResponse): void {
    const logContext = {
      requestId: errorResponse.error.requestId,
      method: request.method,
      url: request.url,
      userAgent: request.headers['user-agent'],
      ip: request.ip || request.connection.remoteAddress,
      userId: (request as any).user?.id,
      errorCode: errorResponse.error.code,
      message: errorResponse.error.message,
    };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();

      if (status >= 500) {
        this.logger.error('Server error occurred', exception.stack, logContext);
      } else if (status >= 400) {
        this.logger.warn('Client error occurred', logContext);
      }
    } else {
      this.logger.error('Unexpected error occurred', (exception as Error).stack, logContext);
    }

    // Log to external monitoring service if configured
    this.logToMonitoringService(errorResponse, logContext);
  }

  private logToMonitoringService(errorResponse: ErrorResponse, logContext: any): void {
    // This would integrate with external monitoring services like:
    // - Sentry
    // - DataDog
    // - New Relic
    // - Custom logging service

    if (process.env['MONITORING_SERVICE_URL']) {
      // Example integration with external service
      this.logger.debug('Logging to monitoring service', {
        error: errorResponse.error,
        context: logContext,
      });
    }
  }
}
