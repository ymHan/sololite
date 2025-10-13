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

  @Get('camera')
  getCameraStatus() {
    return this.healthService.getCameraStatus();
  }

  @Get('test')
  testCamera() {
    return this.healthService.testCamera();
  }

  @Get('metrics')
  getCameraMetrics() {
    return this.healthService.getCameraMetrics();
  }
}
