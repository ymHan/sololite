import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class BullmqExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errorCode = 'INTERNAL_ERROR';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || responseObj.error || message;
        errorCode = responseObj.errorCode || errorCode;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      
      // BullMQ 관련 에러 처리
      if (message.includes('Redis')) {
        errorCode = 'REDIS_CONNECTION_ERROR';
        status = HttpStatus.SERVICE_UNAVAILABLE;
      } else if (message.includes('Queue')) {
        errorCode = 'QUEUE_ERROR';
        status = HttpStatus.BAD_REQUEST;
      } else if (message.includes('Reservation')) {
        errorCode = 'RESERVATION_ERROR';
        status = HttpStatus.BAD_REQUEST;
      }
    }

    // 로깅
    console.error(`[BullMQ Exception] ${request.method} ${request.url}`, {
      status,
      message,
      errorCode,
      timestamp: new Date().toISOString(),
      stack: exception instanceof Error ? exception.stack : undefined,
    });

    // 표준 응답 형식으로 반환
    const errorResponse = {
      success: false,
      error: {
        message,
        code: errorCode,
        status,
        details: {
          path: request.url,
          method: request.method,
          timestamp: new Date().toISOString(),
        }
      }
    };

    response.status(status).json(errorResponse);
  }
}
