import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

export abstract class BaseGrpcController {
  protected readonly logger = new Logger(this.constructor.name);

  protected logMethodCall(method: string, data?: any): void {
    this.logger.log(`gRPC Method: ${method}`);
    if (data) {
      this.logger.debug(`Request data:`, data);
    }
  }

  protected logMethodResponse(method: string, response?: any): void {
    this.logger.log(`gRPC Response: ${method}`);
    if (response) {
      this.logger.debug(`Response data:`, response);
    }
  }

  protected handleError(method: string, error: any): never {
    this.logger.error(`gRPC Error in ${method}:`, error);
    throw error;
  }
}
