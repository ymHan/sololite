import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  async getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'wza-monitor',
      version: '1.0.0',
    };
  }

  async getServicesHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: [
        {
          name: 'wza-monitor',
          status: 'healthy',
          uptime: '100%',
        },
      ],
    };
  }
}
