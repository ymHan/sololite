import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';

export class GrpcUtils {
  static createRpcException(message: string, code: status = status.INTERNAL): RpcException {
    return new RpcException({
      code,
      message,
    });
  }

  static createNotFoundError(message: string = 'Resource not found'): RpcException {
    return this.createRpcException(message, status.NOT_FOUND);
  }

  static createInvalidArgumentError(message: string = 'Invalid argument'): RpcException {
    return this.createRpcException(message, status.INVALID_ARGUMENT);
  }

  static createUnauthenticatedError(message: string = 'Unauthenticated'): RpcException {
    return this.createRpcException(message, status.UNAUTHENTICATED);
  }

  static createPermissionDeniedError(message: string = 'Permission denied'): RpcException {
    return this.createRpcException(message, status.PERMISSION_DENIED);
  }

  static createAlreadyExistsError(message: string = 'Resource already exists'): RpcException {
    return this.createRpcException(message, status.ALREADY_EXISTS);
  }

  static createUnavailableError(message: string = 'Service unavailable'): RpcException {
    return this.createRpcException(message, status.UNAVAILABLE);
  }

  static formatGrpcError(error: any): { code: number; message: string; details?: any } {
    if (error.code && error.message) {
      return {
        code: error.code,
        message: error.message,
        details: error.details,
      };
    }

    return {
      code: status.INTERNAL,
      message: error.message || 'Internal server error',
      details: error,
    };
  }
}
