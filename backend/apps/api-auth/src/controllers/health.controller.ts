import { Controller, Get, HttpStatus, HttpCode } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  @HttpCode(HttpStatus.OK)
  async healthCheck() {
    return {
      success: true,
      message: 'Auth Service is healthy',
      timestamp: new Date().toISOString(),
      service: 'auth-service',
    };
  }
}