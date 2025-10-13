import { Test, TestingModule } from '@nestjs/testing';
import { ServiceRegistryService } from '../services/service-registry.service';

describe('ServiceRegistryService', () => {
  let service: ServiceRegistryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ServiceRegistryService],
    }).compile();

    service = module.get<ServiceRegistryService>(ServiceRegistryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should initialize services from configuration', () => {
    const services = service.getAllServices();
    expect(services).toBeDefined();
    expect(Array.isArray(services)).toBe(true);
  });

  it('should get service by name', () => {
    const authService = service.getService('auth');
    expect(authService).toBeDefined();
    expect(authService?.name).toBe('auth');
  });

  it('should return undefined for non-existent service', () => {
    const nonExistentService = service.getService('non-existent');
    expect(nonExistentService).toBeUndefined();
  });

  it('should update service status', () => {
    service.updateServiceStatus('auth', 'healthy');
    const authService = service.getService('auth');
    expect(authService?.status).toBe('healthy');
  });

  it('should get healthy services', () => {
    service.updateServiceStatus('auth', 'healthy');
    service.updateServiceStatus('admin', 'unhealthy');
    
    const healthyServices = service.getHealthyServices();
    expect(healthyServices).toBeDefined();
    expect(Array.isArray(healthyServices)).toBe(true);
  });
});