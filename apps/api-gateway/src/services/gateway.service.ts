import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ServiceRegistryService } from './service-registry.service';
import { CircuitBreakerService } from '@libs/common/circuit-breaker/circuit-breaker.service';
import axios, { AxiosError } from 'axios';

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

        try {
          const requestHeaders: Record<string, string> = { ...headers };

          // POST, PUT, PATCH 요청에만 Content-Type 설정
          if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase()) && body) {
            requestHeaders['Content-Type'] = 'application/json';
          }

          this.logger.debug(`Request body: ${JSON.stringify(body)?.substring(0, 200)}`);

          const response = await axios({
            method: method.toLowerCase() as 'get' | 'post' | 'put' | 'delete' | 'patch',
            url,
            data: body,
            headers: {
              ...requestHeaders,
              'Accept-Charset': 'utf-8',
              'Content-Length': Buffer.byteLength(JSON.stringify(body || {})),
            },
            responseType: 'json',
            timeout: 10000,
            maxContentLength: 50 * 1024 * 1024, // 50MB
            maxBodyLength: 50 * 1024 * 1024, // 50MB
          });

          this.logger.debug(`Successfully proxied request to ${serviceName}`);
          return response.data;
        } catch (error) {
          if (axios.isAxiosError(error)) {
            const axiosError = error as AxiosError;
            const status = axiosError.response?.status || HttpStatus.INTERNAL_SERVER_ERROR;
            throw new HttpException(`Service ${serviceName} returned ${status}`, status);
          }
          throw error;
        }
      },
      {
        timeout: 15000, // 15초 타임아웃
        errorThresholdPercentage: 50, // 50% 실패 시 Circuit OPEN
        resetTimeout: 30000, // 30초 후 HALF-OPEN으로 재시도
        rollingCountTimeout: 10000, // 10초 동안의 통계 수집
      },
    );
  }

  async proxyAuthRequest(
    path: string,
    method: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    return this.proxyRequest('auth', path, method, body, headers);
  }

  async proxyAdminRequest(
    path: string,
    method: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    return this.proxyRequest('admin', path, method, body, headers);
  }

  async proxyCameraRequest(
    path: string,
    method: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    return this.proxyRequest('camera', path, method, body, headers);
  }

  async proxyPartnerRequest(
    path: string,
    method: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    return this.proxyRequest('partner', path, method, body, headers);
  }

  getServiceStatus(serviceName: string): unknown {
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

  getAllServicesStatus(): unknown[] {
    return this.serviceRegistry.getAllServices().map((service) => ({
      name: service.name,
      url: service.url,
      port: service.port,
      status: service.status,
      lastCheck: service.lastCheck,
    }));
  }
}
