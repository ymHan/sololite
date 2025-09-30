import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { ERROR_CODES, ERROR_MESSAGES, ERROR_HTTP_STATUS } from '../constants';
import { ErrorResponseDto } from '../dto';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status: number;
    let errorCode: string;
    let message: string;
    let details: any = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        errorCode = this.getErrorCodeFromStatus(status);
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || responseObj.error || 'Unknown error';
        errorCode = responseObj.errorCode || this.getErrorCodeFromStatus(status);
        details = responseObj.details;
      } else {
        message = 'Unknown error';
        errorCode = this.getErrorCodeFromStatus(status);
      }
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      errorCode = ERROR_CODES.COMMON.INTERNAL_SERVER_ERROR;
      message = ERROR_MESSAGES[errorCode as keyof typeof ERROR_MESSAGES] || '알 수 없는 오류가 발생했습니다.';
      
      // 로그에 상세 에러 정보 기록
      this.logger.error('Unhandled exception:', exception);
    }

    const errorResponse: ErrorResponseDto = {
      success: false,
      error: message,
      errorCode,
      timestamp: new Date().toISOString(),
      requestId: request.id || `req-${Date.now()}`,
      details,
    };

    // 로그 기록
    this.logger.error(
      `Error ${errorCode}: ${message}`,
      {
        status,
        errorCode,
        path: request.url,
        method: request.method,
        userAgent: request.get('User-Agent'),
        ip: request.ip,
        requestId: errorResponse.requestId,
      }
    );

    response.status(status).json(errorResponse);
  }

  private getErrorCodeFromStatus(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ERROR_CODES.COMMON.BAD_REQUEST;
      case HttpStatus.UNAUTHORIZED:
        return ERROR_CODES.COMMON.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ERROR_CODES.COMMON.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ERROR_CODES.COMMON.NOT_FOUND;
      case HttpStatus.METHOD_NOT_ALLOWED:
        return ERROR_CODES.COMMON.METHOD_NOT_ALLOWED;
      case HttpStatus.CONFLICT:
        return ERROR_CODES.COMMON.CONFLICT;
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return ERROR_CODES.COMMON.UNPROCESSABLE_ENTITY;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ERROR_CODES.COMMON.TOO_MANY_REQUESTS;
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ERROR_CODES.COMMON.SERVICE_UNAVAILABLE;
      default:
        return ERROR_CODES.COMMON.INTERNAL_SERVER_ERROR;
    }
  }
}
