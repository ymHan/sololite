import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

/**
 * Partner Service 예외 필터
 * 
 * @description
 * - 파트너 서비스의 모든 예외를 처리하는 필터
 * - 표준화된 에러 응답 형식 제공
 * - 로깅 및 디버깅 정보 포함
 */
@Catch()
export class PartnerExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PartnerExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status: number;
    let message: string;
    let error: string;
    let details: any = null;

    // HTTP 예외 처리
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        error = exception.constructor.name;
      } else {
        message = (exceptionResponse as any).message || exception.message;
        error = (exceptionResponse as any).error || exception.constructor.name;
        details = (exceptionResponse as any).details || null;
      }
    }
    // 데이터베이스 예외 처리
    else if (exception instanceof QueryFailedError) {
      status = HttpStatus.BAD_REQUEST;
      error = 'DatabaseError';
      
      // PostgreSQL 특정 에러 처리
      if (exception.message.includes('duplicate key value')) {
        message = '중복된 데이터가 존재합니다.';
        details = { field: this.extractFieldFromError(exception.message) };
      } else if (exception.message.includes('foreign key constraint')) {
        message = '관련된 데이터가 존재하지 않습니다.';
        details = { constraint: this.extractConstraintFromError(exception.message) };
      } else if (exception.message.includes('not-null constraint')) {
        message = '필수 필드가 누락되었습니다.';
        details = { field: this.extractFieldFromError(exception.message) };
      } else {
        message = '데이터베이스 오류가 발생했습니다.';
        details = { originalError: exception.message };
      }
    }
    // 일반 예외 처리
    else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = '서버 내부 오류가 발생했습니다.';
      error = 'InternalServerError';
      details = process.env.NODE_ENV === 'development' ? {
        stack: (exception as Error).stack,
        message: (exception as Error).message,
      } : null;
    }

    // 에러 로깅
    this.logger.error(
      `Partner Service Error: ${error} - ${message}`,
      {
        status,
        path: request.url,
        method: request.method,
        userAgent: request.get('User-Agent'),
        ip: request.ip,
        details,
        stack: (exception as Error).stack,
      },
    );

    // 표준화된 에러 응답
    const errorResponse = {
      success: false,
      error: {
        code: error,
        message,
        status,
        timestamp: new Date().toISOString(),
        path: request.url,
        method: request.method,
        details,
      },
      data: null,
    };

    response.status(status).json(errorResponse);
  }

  /**
   * 에러 메시지에서 필드명 추출
   * @param errorMessage - 에러 메시지
   * @returns 추출된 필드명
   */
  private extractFieldFromError(errorMessage: string): string | null {
    const match = errorMessage.match(/Key \(([^)]+)\)/);
    return match ? match[1] : null;
  }

  /**
   * 에러 메시지에서 제약조건명 추출
   * @param errorMessage - 에러 메시지
   * @returns 추출된 제약조건명
   */
  private extractConstraintFromError(errorMessage: string): string | null {
    const match = errorMessage.match(/constraint "([^"]+)"/);
    return match ? match[1] : null;
  }
}
