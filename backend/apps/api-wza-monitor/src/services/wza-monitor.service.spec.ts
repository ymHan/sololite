import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WzaMonitorService } from '../services/wza-monitor.service';
import { AuditLog } from '@libs/entities/wza-monitor-service/audit-log.entity';

describe('WzaMonitorService - Database Tests', () => {
  let service: WzaMonitorService;
  let auditLogRepository: Repository<AuditLog>;

  const mockAuditLogRepository = {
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
        WzaMonitorService,
        {
          provide: getRepositoryToken(AuditLog),
          useValue: mockAuditLogRepository,
        },
      ],
    }).compile();

    service = module.get<WzaMonitorService>(WzaMonitorService);
    auditLogRepository = module.get<Repository<AuditLog>>(getRepositoryToken(AuditLog));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSystemHealth', () => {
    it('should return system health', async () => {
      const expectedHealth = {
        status: 'healthy',
        cpuUsage: '10%',
        memoryUsage: '20%',
        diskUsage: '30%',
        networkStatus: 'connected',
        uptime: '7 days',
        lastChecked: expect.any(Date),
      };

      const result = await service.getSystemHealth();
      expect(result).toEqual(expectedHealth);
    });
  });

  describe('getServiceStatus', () => {
    it('should return service status', async () => {
      const serviceName = 'api-gateway';
      const expectedStatus = {
        serviceName,
        status: 'running',
        port: 3000,
        url: 'http://localhost:3000',
        lastChecked: expect.any(Date),
        responseTime: expect.any(Number),
      };

      const result = await service.getServiceStatus(serviceName);
      expect(result).toEqual(expectedStatus);
    });
  });

  describe('getAuditLogs', () => {
    it('should return audit logs', async () => {
      const logs = [
        { id: '1', message: 'User logged in', timestamp: new Date() },
        { id: '2', message: 'Camera created', timestamp: new Date() },
      ];
      mockAuditLogRepository.find.mockResolvedValue(logs);

      const result = await service.getAuditLogs({});
      expect(result).toEqual(logs);
      expect(mockAuditLogRepository.find).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockAuditLogRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.getAuditLogs({})).rejects.toThrow('Database error');
    });

    it('should handle service status check errors gracefully', async () => {
      // Mock a service that's down
      const result = await service.getServiceStatus('nonexistent-service');
      expect(result.status).toBe('down');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent monitoring operations', async () => {
      const operations = [
        service.getSystemHealth(),
        service.getServiceStatus('api-gateway'),
        service.getAuditLogs({}),
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(3);
      expect(results[0]).toHaveProperty('status');
      expect(results[1]).toHaveProperty('serviceName');
      expect(results[2]).toBeDefined();
    });

    it('should handle large audit log lists efficiently', async () => {
      const largeLogList = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        message: `Log entry ${i}`,
        timestamp: new Date(),
      }));
      mockAuditLogRepository.find.mockResolvedValue(largeLogList);

      const start = Date.now();
      const result = await service.getAuditLogs({});
      const duration = Date.now() - start;

      expect(result).toHaveLength(1000);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});