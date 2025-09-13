import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Gateway Service
 * 
 * @description
 * - 게이트웨이의 핵심 비즈니스 로직
 * - 서비스 디스커버리 및 헬스체크
 * - 라우팅 규칙 관리
 * - 메트릭 수집 및 모니터링
 */
@Injectable()
export class GatewayService {
  private readonly logger = new Logger(GatewayService.name);
  private readonly services = new Map<string, any>();
  private readonly routingRules = new Map<string, any>();
  private readonly metrics = {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    averageResponseTime: 0,
    lastUpdated: new Date(),
  };

  constructor(private configService: ConfigService) {
    this.initializeDefaultServices();
    this.initializeDefaultRoutes();
  }

  /**
   * 게이트웨이 상태 조회
   */
  async getGatewayStatus() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      services: Array.from(this.services.keys()),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };
  }

  /**
   * 등록된 서비스 목록 조회
   */
  async getRegisteredServices() {
    return Array.from(this.services.values()).map(service => ({
      name: service.name,
      url: service.url,
      status: service.status,
      lastHealthCheck: service.lastHealthCheck,
      version: service.version,
    }));
  }

  /**
   * 특정 서비스 헬스체크
   */
  async checkServiceHealth(serviceName: string) {
    const service = this.services.get(serviceName);
    if (!service) {
      throw new Error(`Service ${serviceName} not found`);
    }

    try {
      // 실제 헬스체크 로직 구현
      const healthCheck = await this.performHealthCheck(service.url);
      service.lastHealthCheck = new Date();
      service.status = healthCheck.status;
      
      return {
        serviceName,
        status: healthCheck.status,
        timestamp: new Date().toISOString(),
        responseTime: healthCheck.responseTime,
        details: healthCheck.details,
      };
    } catch (error) {
      service.status = 'unhealthy';
      service.lastHealthCheck = new Date();
      
      this.logger.error(`Health check failed for ${serviceName}:`, error.message);
      
      return {
        serviceName,
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message,
      };
    }
  }

  /**
   * 라우팅 규칙 조회
   */
  async getRoutingRules() {
    return Array.from(this.routingRules.values());
  }

  /**
   * 서비스 등록
   */
  async registerService(serviceData: any) {
    const { name, url, version = '1.0.0' } = serviceData;
    
    if (this.services.has(name)) {
      throw new Error(`Service ${name} already registered`);
    }

    const service = {
      name,
      url,
      version,
      status: 'unknown',
      registeredAt: new Date(),
      lastHealthCheck: null,
    };

    this.services.set(name, service);
    
    // 초기 헬스체크 수행
    await this.checkServiceHealth(name);
    
    this.logger.log(`Service ${name} registered successfully`);
    
    return {
      message: `Service ${name} registered successfully`,
      service,
    };
  }

  /**
   * 서비스 등록 해제
   */
  async unregisterService(serviceName: string) {
    if (!this.services.has(serviceName)) {
      throw new Error(`Service ${serviceName} not found`);
    }

    this.services.delete(serviceName);
    
    this.logger.log(`Service ${serviceName} unregistered successfully`);
    
    return {
      message: `Service ${serviceName} unregistered successfully`,
    };
  }

  /**
   * 게이트웨이 메트릭 조회
   */
  async getGatewayMetrics() {
    return {
      ...this.metrics,
      services: {
        total: this.services.size,
        healthy: Array.from(this.services.values()).filter(s => s.status === 'healthy').length,
        unhealthy: Array.from(this.services.values()).filter(s => s.status === 'unhealthy').length,
        unknown: Array.from(this.services.values()).filter(s => s.status === 'unknown').length,
      },
    };
  }

  /**
   * 실제 헬스체크 수행
   */
  private async performHealthCheck(url: string): Promise<any> {
    const startTime = Date.now();
    
    try {
      // 실제 구현에서는 HTTP 요청을 보내서 헬스체크 수행
      // 현재는 mock 응답 반환
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'healthy',
        responseTime,
        details: {
          message: 'Service is healthy',
        },
      };
    } catch (error) {
      throw new Error(`Health check failed: ${error.message}`);
    }
  }

  /**
   * 기본 서비스 초기화
   */
  private initializeDefaultServices() {
    // API Partner 서비스
    this.services.set('api-partner', {
      name: 'api-partner',
      url: this.configService.get('API_PARTNER_URL', 'http://localhost:3001'),
      version: '1.0.0',
      status: 'unknown',
      registeredAt: new Date(),
      lastHealthCheck: null,
    });

    // API BullMQ 서비스
    this.services.set('api-bullmq', {
      name: 'api-bullmq',
      url: this.configService.get('API_BULLMQ_URL', 'http://localhost:3002'),
      version: '1.0.0',
      status: 'unknown',
      registeredAt: new Date(),
      lastHealthCheck: null,
    });
  }

  /**
   * 기본 라우팅 규칙 초기화
   */
  private initializeDefaultRoutes() {
    // 파트너 API 라우팅
    this.routingRules.set('partner', {
      path: '/api/partner/*',
      target: 'api-partner',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      authentication: 'required',
    });

    // 큐 관리 API 라우팅
    this.routingRules.set('queue', {
      path: '/api/queue/*',
      target: 'api-bullmq',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      authentication: 'required',
    });
  }

  /**
   * 메트릭 업데이트
   */
  updateMetrics(success: boolean, responseTime: number) {
    this.metrics.totalRequests++;
    if (success) {
      this.metrics.successfulRequests++;
    } else {
      this.metrics.failedRequests++;
    }
    
    // 평균 응답 시간 계산
    this.metrics.averageResponseTime = 
      (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / 
      this.metrics.totalRequests;
    
    this.metrics.lastUpdated = new Date();
  }
}
