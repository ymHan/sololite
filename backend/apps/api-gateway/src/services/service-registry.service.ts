import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
// Config service import removed for simplification
import {
  ServiceConfig,
  ServiceRegistry,
  ServiceHealth,
  HealthCheckResult,
} from '../types/service.types';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';

@Injectable()
export class ServiceRegistryService implements OnModuleInit {
  private readonly logger = new Logger(ServiceRegistryService.name);
  private readonly services: ServiceRegistry = {};
  private readonly healthStatus: Map<string, ServiceHealth> = new Map();
  private readonly protoPackages: Map<string, any> = new Map();
  private readonly grpcClients: Map<string, any> = new Map();

  // Mock config service
  private mockConfigService = {
    get: (key: string, defaultValue?: string) => {
      return process.env[key] || defaultValue || 'localhost:5005';
    }
  };

  constructor() {}

  async onModuleInit() {
    await this.initializeServices();
    await this.startHealthChecks();
  }

  private async initializeServices() {
    this.logger.log('Initializing service registry...');

    // Admin Service
    this.registerService({
      name: 'admin-service',
      url: this.mockConfigService.get('ADMIN_SERVICE_URL', 'localhost:50051'),
      protoPath: '../../libs/proto/admin-service/admin.proto',
      package: 'admin',
      maxRetries: 3,
      timeout: 5000,
      healthCheckInterval: 30000,
      circuitBreakerThreshold: 5,
      loadBalancerStrategy: 'round-robin',
    });

    // Camera Service
    this.registerService({
      name: 'camera-service',
      url: this.mockConfigService.get('CAMERA_SERVICE_URL', 'localhost:50052'),
      protoPath: '../../libs/proto/camera-service/camera.proto',
      package: 'camera',
      maxRetries: 3,
      timeout: 5000,
      healthCheckInterval: 30000,
      circuitBreakerThreshold: 5,
      loadBalancerStrategy: 'round-robin',
    });

    // Partner Service
    this.registerService({
      name: 'partner-service',
      url: this.mockConfigService.get('PARTNER_SERVICE_URL', 'localhost:50053'),
      protoPath: '../../libs/proto/partner-service/partner.proto',
      package: 'partner',
      maxRetries: 3,
      timeout: 5000,
      healthCheckInterval: 30000,
      circuitBreakerThreshold: 5,
      loadBalancerStrategy: 'round-robin',
    });

    // WZA Monitor Service
    this.registerService({
      name: 'wza-monitor-service',
      url: this.mockConfigService.get('WZA_MONITOR_SERVICE_URL', 'localhost:50054'),
      protoPath: '../../libs/proto/wza-monitor/wza-monitor.proto',
      package: 'wza_monitor',
      maxRetries: 3,
      timeout: 5000,
      healthCheckInterval: 30000,
      circuitBreakerThreshold: 5,
      loadBalancerStrategy: 'round-robin',
    });

    // Auth Service
    this.registerService({
      name: 'auth-service',
      url: this.mockConfigService.get('AUTH_SERVICE_URL', 'localhost:50051'),
      protoPath: './libs/proto/auth-service/auth.proto',
      package: 'auth',
      maxRetries: 3,
      timeout: 5000,
      healthCheckInterval: 30000,
      circuitBreakerThreshold: 5,
      loadBalancerStrategy: 'round-robin',
    });

    this.logger.log(`Registered ${Object.keys(this.services).length} services`);
  }

  private registerService(config: ServiceConfig) {
    this.services[config.name] = config;
    this.healthStatus.set(config.name, {
      service: config.name,
      status: 'unhealthy',
      lastCheck: new Date(),
      responseTime: 0,
      errorRate: 0,
      uptime: 0,
    });

    this.loadProtoPackage(config);
    this.createGrpcClient(config);
  }

  private loadProtoPackage(config: ServiceConfig) {
    try {
      const packageDefinition = protoLoader.loadSync(config.protoPath, {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
      });

      const protoPackage = grpc.loadPackageDefinition(packageDefinition)[config.package];
      this.protoPackages.set(config.name, protoPackage);

      this.logger.log(`Loaded proto package for ${config.name}`);
    } catch (error) {
      this.logger.error(`Failed to load proto package for ${config.name}:`, error);
    }
  }

  private createGrpcClient(config: ServiceConfig) {
    try {
      const protoPackage = this.protoPackages.get(config.name);
      if (!protoPackage) {
        throw new Error(`Proto package not found for ${config.name}`);
      }

      // Create gRPC client based on service type
      let client;
      switch (config.name) {
        case 'admin-service':
          client = new protoPackage.AdminService(config.url, grpc.credentials.createInsecure(), {
            'grpc.keepalive_time_ms': 30000,
            'grpc.keepalive_timeout_ms': 5000,
            'grpc.keepalive_permit_without_calls': true,
            'grpc.http2.max_pings_without_data': 0,
            'grpc.http2.min_time_between_pings_ms': 10000,
            'grpc.http2.min_ping_interval_without_data_ms': 300000,
          });
          break;
        case 'camera-service':
          client = new protoPackage.CameraService(config.url, grpc.credentials.createInsecure(), {
            'grpc.keepalive_time_ms': 30000,
            'grpc.keepalive_timeout_ms': 5000,
            'grpc.keepalive_permit_without_calls': true,
            'grpc.http2.max_pings_without_data': 0,
            'grpc.http2.min_time_between_pings_ms': 10000,
            'grpc.http2.min_ping_interval_without_data_ms': 300000,
          });
          break;
        case 'partner-service':
          client = new protoPackage.PartnerService(config.url, grpc.credentials.createInsecure(), {
            'grpc.keepalive_time_ms': 30000,
            'grpc.keepalive_timeout_ms': 5000,
            'grpc.keepalive_permit_without_calls': true,
            'grpc.http2.max_pings_without_data': 0,
            'grpc.http2.min_time_between_pings_ms': 10000,
            'grpc.http2.min_ping_interval_without_data_ms': 300000,
          });
          break;
        case 'auth-service':
          client = new protoPackage.AuthService(
            config.url,
            grpc.credentials.createInsecure(),
            {
              'grpc.keepalive_time_ms': 30000,
              'grpc.keepalive_timeout_ms': 5000,
              'grpc.keepalive_permit_without_calls': true,
              'grpc.http2.max_pings_without_data': 0,
              'grpc.http2.min_time_between_pings_ms': 10000,
              'grpc.http2.min_ping_interval_without_data_ms': 300000,
            },
          );
          break;
        case 'wza-monitor-service':
          client = new protoPackage.WzaMonitorService(
            config.url,
            grpc.credentials.createInsecure(),
            {
              'grpc.keepalive_time_ms': 30000,
              'grpc.keepalive_timeout_ms': 5000,
              'grpc.keepalive_permit_without_calls': true,
              'grpc.http2.max_pings_without_data': 0,
              'grpc.http2.min_time_between_pings_ms': 10000,
              'grpc.http2.min_ping_interval_without_data_ms': 300000,
            },
          );
          break;
        default:
          throw new Error(`Unknown service type: ${config.name}`);
      }

      this.grpcClients.set(config.name, client);
      this.logger.log(`Created gRPC client for ${config.name}`);
    } catch (error) {
      this.logger.error(`Failed to create gRPC client for ${config.name}:`, error);
    }
  }

  private async startHealthChecks() {
    this.logger.log('Starting health checks for all services...');

    // Initial health check
    await this.performHealthChecks();

    // Set up periodic health checks
    const interval = parseInt(this.mockConfigService.get('HEALTH_CHECK_INTERVAL', '30000'));
    setInterval(async () => {
      await this.performHealthChecks();
    }, interval);
  }

  private async performHealthChecks() {
    const healthCheckPromises = Object.keys(this.services).map((serviceName) =>
      this.checkServiceHealth(serviceName),
    );

    await Promise.allSettled(healthCheckPromises);
  }

  private async checkServiceHealth(serviceName: string): Promise<HealthCheckResult> {
    const _config = this.services[serviceName];
    const startTime = Date.now();

    try {
      const client = this.grpcClients.get(serviceName);
      if (!client) {
        throw new Error('gRPC client not found');
      }

      // Perform a simple health check call
      await new Promise((resolve, reject) => {
        const deadline = new Date();
        deadline.setSeconds(deadline.getSeconds() + 5); // 5 second timeout

        // Try to call a simple method or ping
        client.waitForReady(deadline, (error) => {
          if (error) {
            reject(error);
          } else {
            resolve(true);
          }
        });
      });

      const responseTime = Date.now() - startTime;
      const health = this.healthStatus.get(serviceName);

      if (health) {
        health.status = 'healthy';
        health.lastCheck = new Date();
        health.responseTime = responseTime;
        health.errorRate = Math.max(0, health.errorRate - 0.1); // Gradually reduce error rate
        health.uptime = health.status === 'healthy' ? health.uptime + 1 : 0;
      }

      return {
        service: serviceName,
        healthy: true,
        responseTime,
        timestamp: new Date(),
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      const health = this.healthStatus.get(serviceName);

      if (health) {
        health.status = responseTime > 3000 ? 'degraded' : 'unhealthy';
        health.lastCheck = new Date();
        health.responseTime = responseTime;
        health.errorRate = Math.min(1, health.errorRate + 0.2); // Increase error rate
        health.uptime = 0;
      }

      this.logger.warn(`Health check failed for ${serviceName}:`, error.message);

      return {
        service: serviceName,
        healthy: false,
        responseTime,
        error: error.message,
        timestamp: new Date(),
      };
    }
  }

  getServiceConfig(serviceName: string): ServiceConfig | undefined {
    return this.services[serviceName];
  }

  getGrpcClient(serviceName: string): any {
    return this.grpcClients.get(serviceName);
  }

  getProtoPackage(serviceName: string): any {
    return this.protoPackages.get(serviceName);
  }

  getServiceHealth(serviceName: string): ServiceHealth | undefined {
    return this.healthStatus.get(serviceName);
  }

  getAllServicesHealth(): ServiceHealth[] {
    return Array.from(this.healthStatus.values());
  }

  getAllServices(): ServiceConfig[] {
    return Object.values(this.services);
  }

  isServiceHealthy(serviceName: string): boolean {
    const health = this.healthStatus.get(serviceName);
    return health?.status === 'healthy';
  }

  getHealthyServices(): string[] {
    return Array.from(this.healthStatus.entries())
      .filter(([_, health]) => health.status === 'healthy')
      .map(([serviceName, _]) => serviceName);
  }

  async callService<T = any>(
    serviceName: string,
    method: string,
    request: any,
    timeout?: number,
  ): Promise<T> {
    const client = this.getGrpcClient(serviceName);
    if (!client) {
      throw new Error(`Service ${serviceName} not found or not available`);
    }

    const config = this.getServiceConfig(serviceName);
    const callTimeout = timeout || config?.timeout || 5000;

    // 메서드가 존재하는지 확인
    if (typeof client[method] !== 'function') {
      throw new Error(`Method ${method} not found on gRPC client for service ${serviceName}`);
    }

    return new Promise((resolve, reject) => {
      const deadline = new Date();
      deadline.setMilliseconds(deadline.getMilliseconds() + callTimeout);

      this.logger.debug(`Calling gRPC method ${method} on service ${serviceName}`);

      client[method](request, { deadline }, (error: any, response: T) => {
        if (error) {
          this.logger.error(`gRPC call failed for ${serviceName}.${method}:`, {
            error: error.message,
            code: error.code,
            details: error.details,
          });
          reject(error);
        } else {
          this.logger.debug(`gRPC call successful for ${serviceName}.${method}`);
          resolve(response);
        }
      });
    });
  }

  async shutdown() {
    this.logger.log('Shutting down service registry...');

    for (const [serviceName, client] of this.grpcClients.entries()) {
      try {
        client.close();
        this.logger.log(`Closed gRPC client for ${serviceName}`);
      } catch (error) {
        this.logger.error(`Error closing gRPC client for ${serviceName}:`, error);
      }
    }

    this.grpcClients.clear();
    this.protoPackages.clear();
    this.healthStatus.clear();

    this.logger.log('Service registry shutdown complete');
  }
}
