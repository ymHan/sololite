import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';

@Catch()
export class AdminExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AdminExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToRpc();
    const data = ctx.getData();

    let status: HttpStatus;
    let message: string;
    let errorCode: string;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = exception.message;
      errorCode = this.getErrorCodeFromStatus(status);
    } else if (exception instanceof RpcException) {
      // gRPC 예외 처리
      const error = exception.getError();
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = typeof error === 'string' ? error : 'Internal server error';
      errorCode = 'GRPC_ERROR';
    } else if (exception instanceof Error) {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = exception.message;
      errorCode = 'INTERNAL_ERROR';
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Unknown error occurred';
      errorCode = 'UNKNOWN_ERROR';
    }

    // 로그 기록
    this.logger.error(
      `Admin service error: ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    // gRPC 응답으로 에러 전송
    const rpcException = new RpcException({
      code: this.mapHttpStatusToGrpcCode(status),
      message,
      details: {
        error_code: errorCode,
        timestamp: new Date().toISOString(),
        request_id: data?.request_id || 'unknown',
        ...this.getAdditionalErrorDetails(exception),
      },
    });

    throw rpcException;
  }

  private getErrorCodeFromStatus(status: HttpStatus): string {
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
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'RATE_LIMITED';
      case HttpStatus.INTERNAL_SERVER_ERROR:
        return 'INTERNAL_ERROR';
      default:
        return 'UNKNOWN_ERROR';
    }
  }

  private mapHttpStatusToGrpcCode(status: HttpStatus): number {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 3; // INVALID_ARGUMENT
      case HttpStatus.UNAUTHORIZED:
        return 16; // UNAUTHENTICATED
      case HttpStatus.FORBIDDEN:
        return 7; // PERMISSION_DENIED
      case HttpStatus.NOT_FOUND:
        return 5; // NOT_FOUND
      case HttpStatus.CONFLICT:
        return 6; // ALREADY_EXISTS
      case HttpStatus.TOO_MANY_REQUESTS:
        return 8; // RESOURCE_EXHAUSTED
      case HttpStatus.INTERNAL_SERVER_ERROR:
        return 13; // INTERNAL
      default:
        return 13; // INTERNAL
    }
  }

  private getAdditionalErrorDetails(exception: unknown): Record<string, any> {
    const details: Record<string, any> = {};

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'object' && response !== null) {
        details.additional_info = response;
      }
    }

    // 특정 에러 타입별 추가 정보
    if (exception instanceof Error) {
      if (exception.name === 'ValidationError') {
        details.validation_errors = exception.message;
      } else if (exception.name === 'TypeError') {
        details.type_error = true;
      }
    }

    return details;
  }
}
