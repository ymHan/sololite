import { Controller, Get } from '@nestjs/common';
import { HealthService } from '../services/health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  getHealth() {
    return this.healthService.getHealth();
  }

  @Get('system')
  getSystemStatus() {
    return this.healthService.getSystemStatus();
  }

  @Get('partner')
  getPartnerStatus() {
    return this.healthService.getPartnerStatus();
  }

  @Get('metrics')
  getPartnerMetrics() {
    return this.healthService.getPartnerMetrics();
  }
}
