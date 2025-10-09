import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ServiceRegistryService } from './service-registry.service';
import { CircuitBreakerService } from '@libs/common/circuit-breaker/circuit-breaker.service';

@Injectable()
export class GatewayService {
  private readonly logger = new Logger(GatewayService.name);

  constructor(
    private readonly serviceRegistry: ServiceRegistryService,
    private readonly circuitBreaker: CircuitBreakerService,
  ) {}

  async proxyRequest(
    serviceName: string,
    path: string,
    method: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    const service = this.serviceRegistry.getService(serviceName);

    if (!service) {
      throw new HttpException(`Service ${serviceName} not found`, HttpStatus.NOT_FOUND);
    }

    // ✅ Circuit Breaker로 요청 감싸기
    return this.circuitBreaker.execute(
      serviceName,
      async () => {
        const url = `${service.url}${path}`;
        this.logger.log(`Proxying ${method} request to ${url}`);

        const requestOptions: RequestInit = {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
        };

        if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
          requestOptions.body = JSON.stringify(body);
        }

        const response = await fetch(url, requestOptions);

        if (!response.ok) {
          throw new HttpException(
            `Service ${serviceName} returned ${response.status}`,
            response.status as HttpStatus,
          );
        }

        const responseData = await response.json();
        this.logger.debug(`Successfully proxied request to ${serviceName}`);

        return responseData;
      },
      {
        timeout: 5000,              // 5초 타임아웃
        errorThresholdPercentage: 50,  // 50% 실패 시 Circuit OPEN
        resetTimeout: 30000,        // 30초 후 HALF-OPEN으로 재시도
        rollingCountTimeout: 10000, // 10초 동안의 통계 수집
      }
    );
  }

  async proxyAuthRequest(
    path: string,
    method: string,
    body?: any,
    headers?: Record<string, string>,
  ): Promise<any> {
    return this.proxyRequest('auth', path, method, body, headers);
  }

  async proxyAdminRequest(
    path: string,
    method: string,
    body?: any,
    headers?: Record<string, string>,
  ): Promise<any> {
    return this.proxyRequest('admin', path, method, body, headers);
  }

  async proxyCameraRequest(
    path: string,
    method: string,
    body?: any,
    headers?: Record<string, string>,
  ): Promise<any> {
    return this.proxyRequest('camera', path, method, body, headers);
  }

  async proxyPartnerRequest(
    path: string,
    method: string,
    body?: any,
    headers?: Record<string, string>,
  ): Promise<any> {
    return this.proxyRequest('partner', path, method, body, headers);
  }

  getServiceStatus(serviceName: string): any {
    const service = this.serviceRegistry.getService(serviceName);
    if (!service) {
      throw new HttpException(`Service ${serviceName} not found`, HttpStatus.NOT_FOUND);
    }

    return {
      name: service.name,
      url: service.url,
      port: service.port,
      status: service.status,
      lastCheck: service.lastCheck,
    };
  }

  getAllServicesStatus(): any[] {
    return this.serviceRegistry.getAllServices().map((service) => ({
      name: service.name,
      url: service.url,
      port: service.port,
      status: service.status,
      lastCheck: service.lastCheck,
    }));
  }
}
