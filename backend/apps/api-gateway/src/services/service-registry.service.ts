import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface ServiceConfig {
  name: string;
  url: string;
  port: number;
  healthCheck: string;
  status: 'healthy' | 'unhealthy' | 'unknown';
  lastCheck: Date;
}

@Injectable()
export class ServiceRegistryService {
  private readonly logger = new Logger(ServiceRegistryService.name);
  private services: Map<string, ServiceConfig> = new Map();

  // eslint-disable-next-line no-unused-vars
  constructor(private readonly configService: ConfigService) {
    this.initializeServices();
  }

  private initializeServices() {
    // Auth Service
    this.services.set('auth', {
      name: 'auth',
      url: this.configService.get('AUTH_SERVICE_URL', 'http://localhost:3008'),
      port: this.configService.get('AUTH_SERVICE_PORT', 50058),
      healthCheck: '/health',
      status: 'unknown',
      lastCheck: new Date(),
    });

    // Admin Service
    this.services.set('admin', {
      name: 'admin',
      url: this.configService.get('ADMIN_SERVICE_URL', 'http://localhost:3009'),
      port: this.configService.get('ADMIN_SERVICE_PORT', 50059),
      healthCheck: '/health',
      status: 'unknown',
      lastCheck: new Date(),
    });

    // Camera Service
    this.services.set('camera', {
      name: 'camera',
      url: this.configService.get('CAMERA_SERVICE_URL', 'http://localhost:3004'),
      port: this.configService.get('CAMERA_SERVICE_PORT', 50054),
      healthCheck: '/camera/health',
      status: 'unknown',
      lastCheck: new Date(),
    });

    // WZA Monitor Service
    this.services.set('wza-monitor', {
      name: 'wza-monitor',
      url: this.configService.get('WZA_MONITOR_SERVICE_URL', 'http://localhost:3001'),
      port: this.configService.get('WZA_MONITOR_SERVICE_PORT', 50051),
      healthCheck: '/wza-monitor/health',
      status: 'unknown',
      lastCheck: new Date(),
    });

    // Partner Service
    this.services.set('partner', {
      name: 'partner',
      url: this.configService.get('PARTNER_SERVICE_URL', 'http://localhost:3002'),
      port: this.configService.get('PARTNER_SERVICE_PORT', 50052),
      healthCheck: '/health',
      status: 'unknown',
      lastCheck: new Date(),
    });

    // BullMQ Service
    this.services.set('bullmq', {
      name: 'bullmq',
      url: this.configService.get('BULLMQ_SERVICE_URL', 'http://localhost:3007'),
      port: this.configService.get('BULLMQ_SERVICE_PORT', 50057),
      healthCheck: '/bullmq/health',
      status: 'unknown',
      lastCheck: new Date(),
    });

    // Media Router Service
    this.services.set('media-router', {
      name: 'media-router',
      url: this.configService.get('MEDIA_ROUTER_SERVICE_URL', 'http://localhost:3003'),
      port: this.configService.get('MEDIA_ROUTER_SERVICE_PORT', 50053),
      healthCheck: '/health',
      status: 'unknown',
      lastCheck: new Date(),
    });

    // File Upload Service
    this.services.set('api-file-upload', {
      name: 'api-file-upload',
      url: this.configService.get('FILE_UPLOAD_SERVICE_URL', 'http://localhost:3004'),
      port: this.configService.get('FILE_UPLOAD_SERVICE_PORT', 50054),
      healthCheck: '/health',
      status: 'unknown',
      lastCheck: new Date(),
    });

    this.logger.debug(
      'Service registry initialized with services:',
      Array.from(this.services.keys()),
    );
  }

  getService(serviceName: string): ServiceConfig | undefined {
    return this.services.get(serviceName);
  }

  async getServiceUrl(serviceName: string): Promise<string> {
    const service = this.services.get(serviceName);
    if (!service) {
      throw new Error(`Service ${serviceName} not found`);
    }
    return service.url;
  }

  getAllServices(): ServiceConfig[] {
    return Array.from(this.services.values());
  }

  updateServiceStatus(serviceName: string, status: 'healthy' | 'unhealthy' | 'unknown') {
    const service = this.services.get(serviceName);
    if (service) {
      service.status = status;
      service.lastCheck = new Date();
      this.logger.debug(`Service ${serviceName} status updated to ${status}`);
    }
  }

  getHealthyServices(): ServiceConfig[] {
    return Array.from(this.services.values()).filter((service) => service.status === 'healthy');
  }

  async checkServiceHealth(serviceName: string): Promise<boolean> {
    const service = this.services.get(serviceName);
    if (!service) {
      return false;
    }

    try {
      const response = await axios.get(`${service.url}${service.healthCheck}`, {
        timeout: 5000, // 5초 타임아웃
      });

      const isHealthy = response.status >= 200 && response.status < 300;
      this.updateServiceStatus(serviceName, isHealthy ? 'healthy' : 'unhealthy');
      return isHealthy;
    } catch (error) {
      this.logger.warn(
        `Health check failed for service ${serviceName}:`,
        error instanceof Error ? error.message : String(error),
      );
      this.updateServiceStatus(serviceName, 'unhealthy');
      return false;
    }
  }

  async checkAllServicesHealth(): Promise<void> {
    const promises = Array.from(this.services.keys()).map((serviceName) =>
      this.checkServiceHealth(serviceName),
    );

    await Promise.allSettled(promises);
    this.logger.log('Health check completed for all services');
  }
}
