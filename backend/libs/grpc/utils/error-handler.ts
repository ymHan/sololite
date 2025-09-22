import { RpcException } from '@nestjs/microservices';

export class GrpcErrorHandler {
  static handleError(error: any): RpcException {
    if (error instanceof RpcException) {
      return error;
    }

    // Convert common errors to gRPC errors
    if (error.code === 'ENOTFOUND') {
      return new RpcException({
        code: 14, // UNAVAILABLE
        message: 'Service unavailable',
      });
    }

    if (error.code === 'ECONNREFUSED') {
      return new RpcException({
        code: 14, // UNAVAILABLE
        message: 'Connection refused',
      });
    }

    // Default to internal error
    return new RpcException({
      code: 13, // INTERNAL
      message: error.message || 'Internal server error',
    });
  }
}
