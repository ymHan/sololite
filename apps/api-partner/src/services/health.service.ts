import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'api-partner',
    };
  }

  getSystemStatus() {
    return {
      status: 'healthy',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };
  }

  getPartnerStatus() {
    return {
      totalPartners: 0,
      activePartners: 0,
      inactivePartners: 0,
    };
  }

  getPartnerMetrics() {
    return {
      totalRequests: 0,
      averageResponseTime: 0,
      errorRate: 0,
    };
  }
}
