import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
// import { BullMQError } from 'bullmq'; // BullMQError doesn't exist in current version

@Catch()
export class BullmqExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(BullmqExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errorCode = 'INTERNAL_ERROR';
    let details: any = {};

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || responseObj.error || message;
        errorCode = responseObj.errorCode || errorCode;
        details = responseObj.details || {};
      }
    } else if (exception instanceof Error && 'code' in exception) {
      // BullMQ specific error handling
      status = HttpStatus.SERVICE_UNAVAILABLE;
      message = 'Queue service temporarily unavailable';
      errorCode = 'QUEUE_SERVICE_ERROR';
      details = {
        queueError: exception.message,
        code: (exception as any).code,
      };
    } else if (exception instanceof Error) {
      message = exception.message;

      // Categorize errors based on message content
      if (message.includes('Redis') || message.includes('Connection')) {
        errorCode = 'REDIS_CONNECTION_ERROR';
        status = HttpStatus.SERVICE_UNAVAILABLE;
        details = { service: 'Redis' };
      } else if (message.includes('Queue') || message.includes('Job')) {
        errorCode = 'QUEUE_ERROR';
        status = HttpStatus.BAD_REQUEST;
        details = { service: 'BullMQ' };
      } else if (message.includes('Reservation') || message.includes('Channel')) {
        errorCode = 'BUSINESS_LOGIC_ERROR';
        status = HttpStatus.BAD_REQUEST;
        details = { domain: 'Reservation/Channel' };
      } else if (message.includes('Database') || message.includes('SQL')) {
        errorCode = 'DATABASE_ERROR';
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        details = { service: 'Database' };
      } else if (message.includes('Validation')) {
        errorCode = 'VALIDATION_ERROR';
        status = HttpStatus.BAD_REQUEST;
        details = { type: 'Input Validation' };
      }
    }

    // Enhanced logging with structured data
    const logData = {
      requestId: request.headers['x-request-id'] || 'unknown',
      method: request.method,
      url: request.url,
      status,
      message,
      errorCode,
      timestamp: new Date().toISOString(),
      userAgent: request.get('User-Agent'),
      ip: request.ip || request.connection.remoteAddress,
      stack: exception instanceof Error ? exception.stack : undefined,
      details,
    };

    if (status >= 500) {
      this.logger.error(`[${logData.requestId}] Server Error`, logData);
    } else if (status >= 400) {
      this.logger.warn(`[${logData.requestId}] Client Error`, logData);
    } else {
      this.logger.log(`[${logData.requestId}] Request Processed`, logData);
    }

    // Standardized error response format
    const errorResponse = {
      success: false,
      error: {
        message,
        code: errorCode,
        status,
        timestamp: logData.timestamp,
        requestId: logData.requestId,
        details: {
          path: request.url,
          method: request.method,
          ...details,
        },
      },
    };

    // Include stack trace in development
    if (process.env.NODE_ENV === 'development' && exception instanceof Error) {
      (errorResponse.error as any).stack = exception.stack;
    }

    response.status(status).json(errorResponse);
  }
}
