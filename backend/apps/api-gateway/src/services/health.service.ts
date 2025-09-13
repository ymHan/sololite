import { Injectable, Logger } from '@nestjs/common';
import { GatewayService } from './gateway.service';

/**
 * Health Service
 * 
 * @description
 * - 헬스체크 관련 비즈니스 로직
 * - 서비스 상태 모니터링
 * - 시스템 메트릭 수집
 */
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private gatewayService: GatewayService) {}

  /**
   * 기본 헬스체크 상태 조회
   */
  async getHealthStatus() {
    const uptime = process.uptime();
    const memory = process.memoryUsage();
    
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor(uptime),
        human: this.formatUptime(uptime),
      },
      memory: {
        rss: `${Math.round(memory.rss / 1024 / 1024)}MB`,
        heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)}MB`,
        heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)}MB`,
        external: `${Math.round(memory.external / 1024 / 1024)}MB`,
      },
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
    };
  }

  /**
   * 상세 헬스체크 상태 조회
   */
  async getDetailedHealthStatus() {
    const basicHealth = await this.getHealthStatus();
    const servicesHealth = await this.getServicesHealthStatus();
    const systemMetrics = await this.getSystemMetrics();

    // 전체 상태 결정
    const allServicesHealthy = Object.values(servicesHealth.services).every(
      (service: any) => service.status === 'healthy'
    );

    return {
      ...basicHealth,
      status: allServicesHealthy ? 'healthy' : 'degraded',
      services: servicesHealth,
      metrics: systemMetrics,
      checks: {
        database: 'healthy', // 실제 구현에서는 DB 연결 확인
        redis: 'healthy',    // 실제 구현에서는 Redis 연결 확인
        external_apis: allServicesHealthy ? 'healthy' : 'degraded',
      },
    };
  }

  /**
   * 서비스별 헬스체크 상태 조회
   */
  async getServicesHealthStatus() {
    const services = await this.gatewayService.getRegisteredServices();
    const serviceHealthChecks = {};

    // 각 서비스에 대한 헬스체크 수행
    for (const service of services) {
      try {
        const healthCheck = await this.gatewayService.checkServiceHealth(service.name);
        serviceHealthChecks[service.name] = healthCheck;
      } catch (error) {
        serviceHealthChecks[service.name] = {
          serviceName: service.name,
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
          error: error.message,
        };
      }
    }

    return {
      services: serviceHealthChecks,
      summary: {
        total: services.length,
        healthy: Object.values(serviceHealthChecks).filter(
          (service: any) => service.status === 'healthy'
        ).length,
        unhealthy: Object.values(serviceHealthChecks).filter(
          (service: any) => service.status === 'unhealthy'
        ).length,
        unknown: Object.values(serviceHealthChecks).filter(
          (service: any) => service.status === 'unknown'
        ).length,
      },
    };
  }

  /**
   * 시스템 메트릭 조회
   */
  async getSystemMetrics() {
    const gatewayMetrics = await this.gatewayService.getGatewayMetrics();
    const memory = process.memoryUsage();
    const cpuUsage = process.cpuUsage();

    return {
      gateway: gatewayMetrics,
      system: {
        memory: {
          rss: memory.rss,
          heapTotal: memory.heapTotal,
          heapUsed: memory.heapUsed,
          external: memory.external,
          arrayBuffers: memory.arrayBuffers,
        },
        cpu: {
          user: cpuUsage.user,
          system: cpuUsage.system,
        },
        uptime: process.uptime(),
        pid: process.pid,
        platform: process.platform,
        nodeVersion: process.version,
      },
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 업타임을 사람이 읽기 쉬운 형태로 변환
   */
  private formatUptime(uptime: number): string {
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m ${seconds}s`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    } else {
      return `${seconds}s`;
    }
  }
}
