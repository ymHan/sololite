import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

@Controller()
export class QueueGrpcController {
  @GrpcMethod('BullmqService', 'GetQueueStatus')
  async getQueueStatus(data: any) {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }
}
