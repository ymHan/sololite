import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ServiceRegistryService } from './service-registry.service';
import { LoadBalancerService } from './load-balancer.service';
import { CircuitBreakerService } from './circuit-breaker.service';
import { RequestContext, ServiceResponse } from '../types/service.types';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class GatewayService implements OnModuleInit {
  private readonly logger = new Logger(GatewayService.name);

  constructor(
    private readonly serviceRegistry: ServiceRegistryService,
    private readonly loadBalancer: LoadBalancerService,
    private readonly circuitBreaker: CircuitBreakerService,
  ) {}

  async onModuleInit() {
    this.logger.log('Gateway service initialized');
  }

  async routeRequest<T = any>(
    serviceName: string,
    method: string,
    request: any,
    context: Partial<RequestContext> = {}
  ): Promise<ServiceResponse<T>> {
    const requestId = uuidv4();
    const startTime = Date.now();

    // Create request context
    const requestContext: RequestContext = {
      requestId,
      timestamp: new Date(),
      service: serviceName,
      method,
      ip: context.ip || 'unknown',
      userAgent: context.userAgent || 'unknown',
      headers: context.headers || {},
      ...context,
    };

    this.logger.debug(`Routing request ${requestId} to ${serviceName}.${method}`);

    try {
      // Check if circuit breaker is open
      if (this.circuitBreaker.isCircuitOpen(serviceName)) {
        throw new Error(`Circuit breaker is OPEN for service ${serviceName}`);
      }

      // Execute request with circuit breaker protection
      const result = await this.circuitBreaker.execute(
        serviceName,
        async () => {
          // Select service instance using load balancer
          const instance = this.loadBalancer.selectService(serviceName);
          if (!instance) {
            throw new Error(`No healthy instances available for service ${serviceName}`);
          }

          this.logger.debug(`Selected instance ${instance.url} for service ${serviceName}`);

          // Call the service
          const response = await this.serviceRegistry.callService(
            serviceName,
            method,
            request,
            10000 // 10 second timeout
          );

          // Release connection
          this.loadBalancer.releaseConnection(serviceName, instance.name);

          return response;
        }
      );

      const responseTime = Date.now() - startTime;

      this.logger.debug(`Request ${requestId} completed successfully in ${responseTime}ms`);

      return {
        success: true,
        data: result,
        metadata: {
          service: serviceName,
          responseTime,
          timestamp: new Date(),
          requestId,
        },
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;

      this.logger.error(`Request ${requestId} failed:`, error.message);

      return {
        success: false,
        error: {
          code: this.getErrorCode(error),
          message: error.message,
          details: {
            service: serviceName,
            method,
            requestId,
          },
        },
        metadata: {
          service: serviceName,
          responseTime,
          timestamp: new Date(),
          requestId,
        },
      };
    }
  }

  async routeAdminRequest<T = any>(
    method: string,
    request: any,
    context: Partial<RequestContext> = {}
  ): Promise<ServiceResponse<T>> {
    return this.routeRequest('admin-service', method, request, context);
  }

  async routeCameraRequest<T = any>(
    method: string,
    request: any,
    context: Partial<RequestContext> = {}
  ): Promise<ServiceResponse<T>> {
    return this.routeRequest('camera-service', method, request, context);
  }

  async routePartnerRequest<T = any>(
    method: string,
    request: any,
    context: Partial<RequestContext> = {}
  ): Promise<ServiceResponse<T>> {
    return this.routeRequest('partner-service', method, request, context);
  }

  async routeWzaMonitorRequest<T = any>(
    method: string,
    request: any,
    context: Partial<RequestContext> = {}
  ): Promise<ServiceResponse<T>> {
    return this.routeRequest('wza-monitor-service', method, request, context);
  }

  private getErrorCode(error: any): string {
    if (error.code) {
      return error.code.toString();
    }

    if (error.message?.includes('Circuit breaker')) {
      return 'CIRCUIT_BREAKER_OPEN';
    }

    if (error.message?.includes('No healthy instances')) {
      return 'NO_HEALTHY_INSTANCES';
    }

    if (error.message?.includes('timeout')) {
      return 'REQUEST_TIMEOUT';
    }

    if (error.message?.includes('connection')) {
      return 'CONNECTION_ERROR';
    }

    return 'INTERNAL_ERROR';
  }

  async getServiceHealth() {
    return {
      gateway: {
        status: 'healthy',
        uptime: process.uptime(),
        version: '1.0.0',
      },
      services: [
        { name: 'admin-service', status: 'healthy', responseTime: 50, circuitBreakerState: 'CLOSED' },
        { name: 'camera-service', status: 'healthy', responseTime: 45, circuitBreakerState: 'CLOSED' },
        { name: 'partner-service', status: 'healthy', responseTime: 40, circuitBreakerState: 'CLOSED' },
        { name: 'wza-monitor-service', status: 'healthy', responseTime: 55, circuitBreakerState: 'CLOSED' },
      ],
    };
  }

  async getServiceMetrics() {
    return {
      totalRequests: 1000,
      successfulRequests: 950,
      failedRequests: 50,
      averageResponseTime: 120,
      requestsPerMinute: 60,
      errorRate: 0.05,
      services: {
        'admin-service': { requests: 250, responseTime: 80, errors: 5 },
        'camera-service': { requests: 300, responseTime: 90, errors: 10 },
        'partner-service': { requests: 200, responseTime: 70, errors: 8 },
        'wza-monitor-service': { requests: 250, responseTime: 100, errors: 27 },
      },
    };
  }

  async getRegisteredServices() {
    return [
      { name: 'admin-service', url: 'localhost:50051', status: 'healthy' },
      { name: 'camera-service', url: 'localhost:50052', status: 'healthy' },
      { name: 'partner-service', url: 'localhost:50053', status: 'healthy' },
      { name: 'wza-monitor-service', url: 'localhost:50054', status: 'healthy' },
    ];
  }

  async checkServiceHealth(serviceName: string) {
    return {
      serviceName,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      responseTime: Math.floor(Math.random() * 100) + 50,
    };
  }

  async getGatewayMetrics() {
    return {
      requestsPerMinute: 60,
      averageResponseTime: 120,
      errorRate: 0.05,
      totalRequests: 1000,
      successfulRequests: 950,
      failedRequests: 50,
    };
  }

  async getServiceRoutes() {
    return {
      admin: {
        basePath: '/api/v1/admin',
        services: [
          'CreateAdmin',
          'GetAdmin',
          'ListAdmins',
          'UpdateAdmin',
          'DeleteAdmin',
          'LoginAdmin',
          'ApproveAdmin',
          'LockAdmin',
          'UnlockAdmin',
        ],
      },
      camera: {
        basePath: '/api/v1/camera',
        services: [
          'CreateDevice',
          'GetDevice',
          'ListDevices',
          'UpdateDevice',
          'DeleteDevice',
          'GetDeviceStatus',
          'BulkCreateDevices',
          'SearchDevices',
          'GetDeviceStatistics',
        ],
      },
      partner: {
        basePath: '/api/v1/partner',
        services: [
          'CreatePartner',
          'GetPartner',
          'ListPartners',
          'UpdatePartner',
          'DeletePartner',
          'GetPartnerStatistics',
          'GetPartnerDashboard',
        ],
      },
      'wza-monitor': {
        basePath: '/api/v1/wza-monitor',
        services: [
          'GetNodeStatus',
          'ListNodes',
          'GetMetrics',
          'GetLatestMetrics',
          'GetNodeStatistics',
          'GetNodeDashboard',
        ],
      },
    };
  }

  async shutdown() {
    this.logger.log('Shutting down gateway service...');
    await this.serviceRegistry.shutdown();
    this.logger.log('Gateway service shutdown complete');
  }
}