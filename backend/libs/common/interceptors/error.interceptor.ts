import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { getCorrelationId } from '../logger/request-context';

@Injectable()
export class ErrorInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ErrorInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      catchError((error) => {
        const request = context.switchToHttp().getRequest();
        const correlationId = getCorrelationId();
        
        // 에러 로깅
        this.logError(error, request, correlationId);
        
        // 에러 변환 및 재발생
        return throwError(() => this.transformError(error, correlationId));
      }),
    );
  }

  private logError(error: any, request: any, correlationId: string): void {
    const errorInfo = {
      correlationId,
      method: request.method,
      url: request.url,
      userAgent: request.headers['user-agent'],
      ip: this.getClientIp(request),
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
    };

    if (error instanceof HttpException) {
      this.logger.warn(`HTTP Exception: ${error.message}`, errorInfo);
    } else {
      this.logger.error(`Unexpected Error: ${error.message}`, error.stack, errorInfo);
    }
  }

  private transformError(error: any, correlationId: string): HttpException {
    // 이미 HttpException인 경우 그대로 반환
    if (error instanceof HttpException) {
      return error;
    }

    // 데이터베이스 관련 에러
    if (error.code && error.code.startsWith('23')) {
      return new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          message: '데이터베이스 제약 조건 위반',
          error: 'Database Constraint Violation',
          correlationId,
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    // JWT 관련 에러
    if (error.name === 'JsonWebTokenError') {
      return new HttpException(
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          message: '유효하지 않은 토큰입니다',
          error: 'Unauthorized',
          correlationId,
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (error.name === 'TokenExpiredError') {
      return new HttpException(
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          message: '토큰이 만료되었습니다',
          error: 'Unauthorized',
          correlationId,
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    // 기본 서버 에러
    return new HttpException(
      {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: '서버 내부 오류가 발생했습니다',
        error: 'Internal Server Error',
        correlationId,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  private getClientIp(request: any): string {
    return (
      request.headers['x-forwarded-for']?.split(',')[0] ||
      request.headers['x-real-ip'] ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      request.ip ||
      'unknown'
    );
  }
}
