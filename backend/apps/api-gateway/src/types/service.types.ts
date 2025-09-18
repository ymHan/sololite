export interface ServiceConfig {
  name: string;
  url: string;
  protoPath: string;
  package: string;
  maxRetries: number;
  timeout: number;
  healthCheckInterval: number;
  circuitBreakerThreshold: number;
  loadBalancerStrategy: 'round-robin' | 'random' | 'weighted' | 'least-connections';
  weight?: number;
}

export interface ServiceHealth {
  service: string;
  status: 'healthy' | 'unhealthy' | 'degraded';
  lastCheck: Date;
  responseTime: number;
  errorRate: number;
  uptime: number;
  version?: string;
}

export interface LoadBalancerConfig {
  strategy: 'round-robin' | 'random' | 'weighted' | 'least-connections';
  healthCheckInterval: number;
  maxRetries: number;
  timeout: number;
  weights?: Record<string, number>;
}

export interface CircuitBreakerConfig {
  threshold: number;
  timeout: number;
  resetTimeout: number;
  monitoringPeriod: number;
}

export interface RequestContext {
  requestId: string;
  userId?: string;
  partnerId?: string;
  service: string;
  method: string;
  timestamp: Date;
  ip: string;
  userAgent: string;
  headers: Record<string, string>;
}

export interface ServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    service: string;
    responseTime: number;
    timestamp: Date;
    requestId: string;
  };
}

export interface ServiceRegistry {
  [serviceName: string]: ServiceConfig;
}

export interface HealthCheckResult {
  service: string;
  healthy: boolean;
  responseTime: number;
  error?: string;
  timestamp: Date;
}
