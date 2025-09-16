import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { RpcException } from '@nestjs/microservices';

export interface ErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  method: string;
  message: string;
  error?: string;
  details?: any;
  requestId?: string;
}

@Catch()
export class MediaRouterExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(MediaRouterExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = request.headers['x-request-id'] as string;

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let error = 'InternalServerError';
    let details: any = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || message;
        error = responseObj.error || error;
        details = responseObj.details;
      }
    } else if (exception instanceof RpcException) {
      status = HttpStatus.BAD_GATEWAY;
      message = 'gRPC service error';
      error = 'GrpcServiceError';
      details = exception.getError();
    } else if (exception instanceof Error) {
      message = exception.message;
      error = exception.name;
      details = exception.stack;
    }

    const errorResponse: ErrorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      error,
      details,
      requestId,
    };

    // 로깅
    if (status >= 500) {
      this.logger.error(
        `HTTP ${status} Error: ${message}`,
        {
          ...errorResponse,
          userAgent: request.headers['user-agent'],
          ip: request.ip,
          body: request.body,
          query: request.query,
          params: request.params,
        },
        exception instanceof Error ? exception.stack : undefined,
      );
    } else if (status >= 400) {
      this.logger.warn(`HTTP ${status} Error: ${message}`, {
        ...errorResponse,
        userAgent: request.headers['user-agent'],
        ip: request.ip,
      });
    }

    // 프로덕션에서는 민감한 정보 제거
    if (process.env.NODE_ENV === 'production') {
      delete errorResponse.details;
      if (status >= 500) {
        errorResponse.message = 'Internal server error';
      }
    }

    response.status(status).json(errorResponse);
  }
}
