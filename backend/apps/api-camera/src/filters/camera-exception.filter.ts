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
export class CameraExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(CameraExceptionFilter.name);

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
      `Camera service error: ${message}`,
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
        service: 'camera',
        ...this.getAdditionalErrorDetails(exception, data),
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
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 'SERVICE_UNAVAILABLE';
      case HttpStatus.PARTIAL_CONTENT:
        return 'PARTIAL_CONTENT';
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
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 14; // UNAVAILABLE
      case HttpStatus.PARTIAL_CONTENT:
        return 13; // INTERNAL
      case HttpStatus.INTERNAL_SERVER_ERROR:
        return 13; // INTERNAL
      default:
        return 13; // INTERNAL
    }
  }

  private getAdditionalErrorDetails(exception: unknown, requestData: any): Record<string, any> {
    const details: Record<string, any> = {};

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'object' && response !== null) {
        details.additional_info = response;
      }
    }

    // 카메라 서비스 특화 에러 정보
    if (exception instanceof Error) {
      // 디바이스 관련 에러
      if (exception.message.includes('Device') && requestData?.device_id) {
        details.device_id = requestData.device_id;
      }

      // 스트림 프로필 관련 에러
      if (exception.message.includes('Stream profile') && requestData?.profile_id) {
        details.profile_id = requestData.profile_id;
      }

      // 네트워크 인터페이스 관련 에러
      if (exception.message.includes('Network interface') && requestData?.interface_id) {
        details.interface_id = requestData.interface_id;
      }

      // 펌웨어 관련 에러
      if (exception.message.includes('Firmware') && requestData?.firmware_id) {
        details.firmware_id = requestData.firmware_id;
      }

      // 파트너 관련 에러
      if (exception.message.includes('Partner') && requestData?.partner_id) {
        details.partner_id = requestData.partner_id;
      }

      // 모델 관련 에러
      if (exception.message.includes('Model') && requestData?.model_code) {
        details.model_code = requestData.model_code;
      }
    }

    // 요청 데이터에서 유용한 정보 추출
    if (requestData) {
      if (requestData.partner_id) {
        details.partner_id = requestData.partner_id;
      }
      
      if (requestData.device_id) {
        details.device_id = requestData.device_id;
      }

      if (requestData.operation) {
        details.operation = requestData.operation;
      }
    }

    // 특정 에러 타입별 추가 정보
    if (exception instanceof Error) {
      if (exception.name === 'ValidationError') {
        details.validation_errors = exception.message;
      } else if (exception.name === 'TypeError') {
        details.type_error = true;
      } else if (exception.message.includes('timeout')) {
        details.timeout = true;
      } else if (exception.message.includes('network')) {
        details.network_error = true;
      } else if (exception.message.includes('permission')) {
        details.permission_error = true;
      }
    }

    return details;
  }
}
