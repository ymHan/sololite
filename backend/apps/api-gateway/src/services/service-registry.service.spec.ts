import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceRegistryService } from '../services/service-registry.service';
import { Service } from '@libs/entities/gateway-service/service.entity';

describe('ServiceRegistryService - Database Tests', () => {
  let service: ServiceRegistryService;
  let serviceRepository: Repository<Service>;

  const mockServiceRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    count: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServiceRegistryService,
        {
          provide: getRepositoryToken(Service),
          useValue: mockServiceRepository,
        },
      ],
    }).compile();

    service = module.get<ServiceRegistryService>(ServiceRegistryService);
    serviceRepository = module.get<Repository<Service>>(getRepositoryToken(Service));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('registerService', () => {
    it('should register a new service', async () => {
      const serviceData = {
        name: 'api-auth',
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
        description: 'Authentication service',
      };
      const newService = {
        id: '1',
        ...serviceData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockServiceRepository.create.mockReturnValue(newService);
      mockServiceRepository.save.mockResolvedValue(newService);

      const result = await service.registerService(serviceData);
      expect(result).toEqual(newService);
      expect(mockServiceRepository.create).toHaveBeenCalledWith(serviceData);
      expect(mockServiceRepository.save).toHaveBeenCalledWith(newService);
    });
  });

  describe('unregisterService', () => {
    it('should unregister a service', async () => {
      const serviceName = 'api-auth';
      mockServiceRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.unregisterService(serviceName);
      expect(mockServiceRepository.softDelete).toHaveBeenCalledWith({ name: serviceName });
    });
  });

  describe('getService', () => {
    it('should return a service if found', async () => {
      const serviceName = 'api-auth';
      const serviceEntity = {
        id: '1',
        name: serviceName,
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };
      mockServiceRepository.findOne.mockResolvedValue(serviceEntity);

      const result = await service.getService(serviceName);
      expect(result).toEqual(serviceEntity);
      expect(mockServiceRepository.findOne).toHaveBeenCalledWith({ where: { name: serviceName } });
    });

    it('should return null if service not found', async () => {
      mockServiceRepository.findOne.mockResolvedValue(null);

      const result = await service.getService('nonexistent-service');
      expect(result).toBeNull();
    });
  });

  describe('getAllServices', () => {
    it('should return all services', async () => {
      const services = [
        { id: '1', name: 'api-gateway', url: 'http://localhost:3000', port: 3000, status: 'healthy' },
        { id: '2', name: 'api-auth', url: 'http://localhost:3001', port: 3001, status: 'healthy' },
        { id: '3', name: 'api-camera', url: 'http://localhost:3002', port: 3002, status: 'unhealthy' },
      ];
      mockServiceRepository.find.mockResolvedValue(services);

      const result = await service.getAllServices();
      expect(result).toEqual(services);
      expect(mockServiceRepository.find).toHaveBeenCalled();
    });
  });

  describe('updateServiceStatus', () => {
    it('should update service status', async () => {
      const serviceName = 'api-auth';
      const newStatus = 'unhealthy';
      const existingService = {
        id: '1',
        name: serviceName,
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
        save: jest.fn().mockResolvedValue(true),
      };
      const updatedService = { ...existingService, status: newStatus };

      mockServiceRepository.findOne.mockResolvedValue(existingService);
      mockServiceRepository.save.mockResolvedValue(updatedService);

      const result = await service.updateServiceStatus(serviceName, newStatus);
      expect(result).toEqual(updatedService);
      expect(mockServiceRepository.findOne).toHaveBeenCalledWith({ where: { name: serviceName } });
      expect(mockServiceRepository.save).toHaveBeenCalledWith({ ...existingService, status: newStatus });
    });

    it('should return null if service not found for status update', async () => {
      mockServiceRepository.findOne.mockResolvedValue(null);

      const result = await service.updateServiceStatus('nonexistent-service', 'healthy');
      expect(result).toBeNull();
    });
  });

  describe('getServiceHealth', () => {
    it('should return service health', async () => {
      const serviceName = 'api-auth';
      const serviceEntity = {
        id: '1',
        name: serviceName,
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };
      const expectedHealth = {
        name: serviceName,
        status: serviceEntity.status,
        url: serviceEntity.url,
        port: serviceEntity.port,
        health: 'healthy',
        lastChecked: expect.any(Date),
      };

      mockServiceRepository.findOne.mockResolvedValue(serviceEntity);

      const result = await service.getServiceHealth(serviceName);
      expect(result).toEqual(expectedHealth);
      expect(mockServiceRepository.findOne).toHaveBeenCalledWith({ where: { name: serviceName } });
    });

    it('should return null for nonexistent service', async () => {
      mockServiceRepository.findOne.mockResolvedValue(null);

      const result = await service.getServiceHealth('nonexistent-service');
      expect(result).toBeNull();
    });
  });

  describe('getActiveServices', () => {
    it('should return active services', async () => {
      const activeServices = [
        { id: '1', name: 'api-gateway', status: 'healthy' },
        { id: '2', name: 'api-auth', status: 'healthy' },
      ];
      mockServiceRepository.find.mockResolvedValue(activeServices);

      const result = await service.getActiveServices();
      expect(result).toEqual(activeServices);
      expect(mockServiceRepository.find).toHaveBeenCalledWith({ where: { status: 'healthy' } });
    });
  });

  describe('getServiceStatistics', () => {
    it('should return service statistics', async () => {
      const stats = {
        total: 10,
        healthy: 8,
        unhealthy: 2,
        byPort: { 3000: 1, 3001: 1, 3002: 1 },
      };

      mockServiceRepository.count.mockResolvedValueOnce(10); // total
      mockServiceRepository.count.mockResolvedValueOnce(8); // healthy
      mockServiceRepository.count.mockResolvedValueOnce(2); // unhealthy

      const result = await service.getServiceStatistics();
      expect(result).toEqual(stats);
      expect(mockServiceRepository.count).toHaveBeenCalledTimes(3);
    });
  });

  describe('findServiceByPort', () => {
    it('should return service by port', async () => {
      const port = 3001;
      const serviceEntity = {
        id: '1',
        name: 'api-auth',
        url: 'http://localhost:3001',
        port,
        status: 'healthy',
      };
      mockServiceRepository.findOne.mockResolvedValue(serviceEntity);

      const result = await service.findServiceByPort(port);
      expect(result).toEqual(serviceEntity);
      expect(mockServiceRepository.findOne).toHaveBeenCalledWith({ where: { port } });
    });

    it('should return null if no service found on port', async () => {
      mockServiceRepository.findOne.mockResolvedValue(null);

      const result = await service.findServiceByPort(9999);
      expect(result).toBeNull();
    });
  });

  describe('findServiceByUrl', () => {
    it('should return service by URL', async () => {
      const url = 'http://localhost:3001';
      const serviceEntity = {
        id: '1',
        name: 'api-auth',
        url,
        port: 3001,
        status: 'healthy',
      };
      mockServiceRepository.findOne.mockResolvedValue(serviceEntity);

      const result = await service.findServiceByUrl(url);
      expect(result).toEqual(serviceEntity);
      expect(mockServiceRepository.findOne).toHaveBeenCalledWith({ where: { url } });
    });

    it('should return null if no service found with URL', async () => {
      mockServiceRepository.findOne.mockResolvedValue(null);

      const result = await service.findServiceByUrl('http://nonexistent:9999');
      expect(result).toBeNull();
    });
  });

  describe('updateServiceInfo', () => {
    it('should update service information', async () => {
      const serviceName = 'api-auth';
      const updateData = {
        url: 'http://localhost:3001',
        port: 3001,
        description: 'Updated authentication service',
      };
      const existingService = {
        id: '1',
        name: serviceName,
        url: 'http://localhost:3000',
        port: 3000,
        description: 'Old description',
        save: jest.fn().mockResolvedValue(true),
      };
      const updatedService = { ...existingService, ...updateData };

      mockServiceRepository.findOne.mockResolvedValue(existingService);
      mockServiceRepository.save.mockResolvedValue(updatedService);

      const result = await service.updateServiceInfo(serviceName, updateData);
      expect(result).toEqual(updatedService);
      expect(mockServiceRepository.findOne).toHaveBeenCalledWith({ where: { name: serviceName } });
      expect(mockServiceRepository.save).toHaveBeenCalledWith({ ...existingService, ...updateData });
    });

    it('should return null if service not found for info update', async () => {
      mockServiceRepository.findOne.mockResolvedValue(null);

      const result = await service.updateServiceInfo('nonexistent-service', { url: 'http://localhost:3001' });
      expect(result).toBeNull();
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockServiceRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getService('test-service')).rejects.toThrow('Database error');
    });

    it('should handle service registration errors gracefully', async () => {
      mockServiceRepository.create.mockRejectedValue(new Error('Service registration failed'));

      await expect(service.registerService({ name: 'test', url: 'http://localhost:3000', port: 3000, status: 'healthy' })).rejects.toThrow('Service registration failed');
    });

    it('should handle service update errors gracefully', async () => {
      mockServiceRepository.findOne.mockRejectedValue(new Error('Service update failed'));

      await expect(service.updateServiceStatus('test-service', 'healthy')).rejects.toThrow('Service update failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent service operations', async () => {
      const serviceEntity = { id: '1', name: 'api-auth', url: 'http://localhost:3001', port: 3001, status: 'healthy' };
      mockServiceRepository.findOne.mockResolvedValue(serviceEntity);

      const operations = [
        service.getService('api-auth'),
        service.getService('api-auth'),
        service.getService('api-auth'),
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(serviceEntity);
      });
    });

    it('should handle large service lists efficiently', async () => {
      const largeServiceList = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        name: `service-${i}`,
        url: `http://localhost:${3000 + i}`,
        port: 3000 + i,
        status: 'healthy',
      }));
      mockServiceRepository.find.mockResolvedValue(largeServiceList);

      const start = Date.now();
      const result = await service.getAllServices();
      const duration = Date.now() - start;

      expect(result).toHaveLength(1000);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});