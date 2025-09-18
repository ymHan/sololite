import { Injectable, Logger } from '@nestjs/common';
// Service registry import removed for simplification
import { LoadBalancerConfig, ServiceHealth } from '../types/service.types';

export type LoadBalancingStrategy = 'round-robin' | 'random' | 'weighted' | 'least-connections';

interface ServiceInstance {
  name: string;
  url: string;
  weight: number;
  activeConnections: number;
  lastUsed: Date;
  health: ServiceHealth;
}

@Injectable()
export class LoadBalancerService {
  private readonly logger = new Logger(LoadBalancerService.name);
  private readonly serviceInstances: Map<string, ServiceInstance[]> = new Map();
  private readonly roundRobinCounters: Map<string, number> = new Map();
  private readonly connectionCounts: Map<string, number> = new Map();

  // Mock service registry
  private mockServiceRegistry = {
    getAllServices: () => [
      { name: 'admin-service', url: 'localhost:50051' },
      { name: 'camera-service', url: 'localhost:50052' },
      { name: 'partner-service', url: 'localhost:50053' },
      { name: 'wza-monitor-service', url: 'localhost:50054' }
    ],
    getServiceHealth: (serviceName: string) => ({
      service: serviceName,
      status: 'healthy' as 'healthy' | 'unhealthy' | 'degraded',
      lastCheck: new Date(),
      responseTime: 50,
      errorRate: 0,
      uptime: 86400,
      error: null
    }),
    getServiceConfig: (serviceName: string) => ({
      loadBalancerStrategy: 'round-robin',
      maxRetries: 3,
      timeout: 5000,
      healthCheckInterval: 30000
    })
  };

  constructor() {
    this.initializeLoadBalancer();
  }

  private initializeLoadBalancer() {
    this.logger.log('Initializing load balancer...');

    // Initialize service instances for each service
    const services = this.mockServiceRegistry.getAllServices();
    for (const service of services) {
      this.createServiceInstances(service);
    }

    this.logger.log('Load balancer initialized');
  }

  private createServiceInstances(service: any) {
    const instances: ServiceInstance[] = [];

    // For now, create a single instance per service
    // In a real scenario, you might have multiple instances
    const instance: ServiceInstance = {
      name: service.name,
      url: service.url,
      weight: service.weight || 1,
      activeConnections: 0,
      lastUsed: new Date(),
      health: this.mockServiceRegistry.getServiceHealth(service.name) || {
        service: service.name,
        status: 'unhealthy',
        lastCheck: new Date(),
        responseTime: 0,
        errorRate: 0,
        uptime: 0,
      },
    };

    instances.push(instance);
    this.serviceInstances.set(service.name, instances);

    this.logger.log(`Created service instances for ${service.name}`);
  }

  selectService(serviceName: string, strategy?: LoadBalancingStrategy): ServiceInstance | null {
    const instances = this.serviceInstances.get(serviceName);
    if (!instances || instances.length === 0) {
      this.logger.warn(`No instances available for service ${serviceName}`);
      return null;
    }

    // Filter healthy instances
    const healthyInstances = instances.filter(
      (instance) => instance.health.status === 'healthy' || instance.health.status === 'degraded',
    );

    if (healthyInstances.length === 0) {
      this.logger.warn(`No healthy instances available for service ${serviceName}`);
      return null;
    }

    const config = this.mockServiceRegistry.getServiceConfig(serviceName);
    const selectedStrategy = strategy || config?.loadBalancerStrategy || 'round-robin';

    let selectedInstance: ServiceInstance;

    switch (selectedStrategy) {
      case 'round-robin':
        selectedInstance = this.selectRoundRobin(serviceName, healthyInstances);
        break;
      case 'random':
        selectedInstance = this.selectRandom(healthyInstances);
        break;
      case 'weighted':
        selectedInstance = this.selectWeighted(healthyInstances);
        break;
      case 'least-connections':
        selectedInstance = this.selectLeastConnections(healthyInstances);
        break;
      default:
        selectedInstance = this.selectRoundRobin(serviceName, healthyInstances);
    }

    // Update connection count and last used time
    this.updateInstanceUsage(selectedInstance);

    return selectedInstance;
  }

  private selectRoundRobin(serviceName: string, instances: ServiceInstance[]): ServiceInstance {
    const currentCount = this.roundRobinCounters.get(serviceName) || 0;
    const selectedIndex = currentCount % instances.length;
    this.roundRobinCounters.set(serviceName, currentCount + 1);

    return instances[selectedIndex];
  }

  private selectRandom(instances: ServiceInstance[]): ServiceInstance {
    const randomIndex = Math.floor(Math.random() * instances.length);
    return instances[randomIndex];
  }

  private selectWeighted(instances: ServiceInstance[]): ServiceInstance {
    const totalWeight = instances.reduce((sum, instance) => sum + instance.weight, 0);
    let random = Math.random() * totalWeight;

    for (const instance of instances) {
      random -= instance.weight;
      if (random <= 0) {
        return instance;
      }
    }

    // Fallback to first instance
    return instances[0];
  }

  private selectLeastConnections(instances: ServiceInstance[]): ServiceInstance {
    return instances.reduce((least, current) =>
      current.activeConnections < least.activeConnections ? current : least,
    );
  }

  private updateInstanceUsage(instance: ServiceInstance) {
    instance.activeConnections++;
    instance.lastUsed = new Date();
    this.connectionCounts.set(instance.name, instance.activeConnections);
  }

  releaseConnection(serviceName: string, instanceName: string) {
    const instances = this.serviceInstances.get(serviceName);
    if (!instances) return;

    const instance = instances.find((inst) => inst.name === instanceName);
    if (instance) {
      instance.activeConnections = Math.max(0, instance.activeConnections - 1);
      this.connectionCounts.set(instanceName, instance.activeConnections);
    }
  }

  updateServiceHealth(serviceName: string, health: ServiceHealth) {
    const instances = this.serviceInstances.get(serviceName);
    if (!instances) return;

    for (const instance of instances) {
      if (instance.name === serviceName) {
        instance.health = health;
        break;
      }
    }
  }

  getServiceStats(serviceName: string) {
    const instances = this.serviceInstances.get(serviceName);
    if (!instances) return null;

    const totalConnections = instances.reduce((sum, inst) => sum + inst.activeConnections, 0);
    const healthyInstances = instances.filter((inst) => inst.health.status === 'healthy').length;
    const degradedInstances = instances.filter((inst) => inst.health.status === 'degraded').length;
    const unhealthyInstances = instances.filter(
      (inst) => inst.health.status === 'unhealthy',
    ).length;

    return {
      service: serviceName,
      totalInstances: instances.length,
      healthyInstances,
      degradedInstances,
      unhealthyInstances,
      totalConnections,
      averageResponseTime:
        instances.reduce((sum, inst) => sum + inst.health.responseTime, 0) / instances.length,
      averageUptime:
        instances.reduce((sum, inst) => sum + inst.health.uptime, 0) / instances.length,
      averageErrorRate:
        instances.reduce((sum, inst) => sum + inst.health.errorRate, 0) / instances.length,
    };
  }

  getAllServicesStats() {
    const stats = [];
    for (const serviceName of this.serviceInstances.keys()) {
      const serviceStats = this.getServiceStats(serviceName);
      if (serviceStats) {
        stats.push(serviceStats);
      }
    }
    return stats;
  }

  addServiceInstance(serviceName: string, instance: Omit<ServiceInstance, 'health'>) {
    const instances = this.serviceInstances.get(serviceName) || [];
    const health = this.mockServiceRegistry.getServiceHealth(serviceName);

    instances.push({
      ...instance,
      health: health || {
        service: serviceName,
        status: 'unhealthy',
        lastCheck: new Date(),
        responseTime: 0,
        errorRate: 0,
        uptime: 0,
      },
    });

    this.serviceInstances.set(serviceName, instances);
    this.logger.log(`Added instance for service ${serviceName}: ${instance.url}`);
  }

  removeServiceInstance(serviceName: string, instanceUrl: string) {
    const instances = this.serviceInstances.get(serviceName);
    if (!instances) return;

    const filteredInstances = instances.filter((inst) => inst.url !== instanceUrl);
    this.serviceInstances.set(serviceName, filteredInstances);

    this.logger.log(`Removed instance for service ${serviceName}: ${instanceUrl}`);
  }

  updateLoadBalancerConfig(serviceName: string, config: LoadBalancerConfig) {
    const serviceConfig = this.mockServiceRegistry.getServiceConfig(serviceName);
    if (serviceConfig) {
      serviceConfig.loadBalancerStrategy = config.strategy;
      serviceConfig.maxRetries = config.maxRetries;
      serviceConfig.timeout = config.timeout;
      serviceConfig.healthCheckInterval = config.healthCheckInterval;
    }

    this.logger.log(`Updated load balancer config for service ${serviceName}`);
  }

  getLoadBalancerMetrics() {
    const metrics = {
      totalServices: this.serviceInstances.size,
      totalInstances: 0,
      healthyInstances: 0,
      degradedInstances: 0,
      unhealthyInstances: 0,
      totalConnections: 0,
      services: this.getAllServicesStats(),
    };

    for (const instances of this.serviceInstances.values()) {
      metrics.totalInstances += instances.length;

      for (const instance of instances) {
        if (instance.health.status === 'healthy') metrics.healthyInstances++;
        else if (instance.health.status === 'degraded') metrics.degradedInstances++;
        else metrics.unhealthyInstances++;

        metrics.totalConnections += instance.activeConnections;
      }
    }

    return metrics;
  }
}
