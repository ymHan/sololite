import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthCheckService {
  async checkHealth(): Promise<{ status: string }> {
    return { status: 'ok' };
  }
}
