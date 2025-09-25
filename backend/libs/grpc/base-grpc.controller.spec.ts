import { Test, TestingModule } from '@nestjs/testing';
import { BaseGrpcController } from '../grpc/base-grpc.controller';

describe('BaseGrpcController', () => {
  let controller: BaseGrpcController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BaseGrpcController],
    }).compile();

    controller = module.get<BaseGrpcController>(BaseGrpcController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('health', () => {
    it('should return health status', async () => {
      const result = await controller.health();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('timestamp');
      expect(result.status).toBe('healthy');
    });

    it('should include service information', async () => {
      const result = await controller.health();

      expect(result).toHaveProperty('service');
      expect(result).toHaveProperty('version');
      expect(result).toHaveProperty('uptime');
    });
  });

  describe('getServiceInfo', () => {
    it('should return service information', async () => {
      const result = await controller.getServiceInfo();

      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('version');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('startTime');
    });

    it('should include service metadata', async () => {
      const result = await controller.getServiceInfo();

      expect(result).toHaveProperty('environment');
      expect(result).toHaveProperty('nodeVersion');
      expect(result).toHaveProperty('platform');
    });
  });

  describe('getMetrics', () => {
    it('should return service metrics', async () => {
      const result = await controller.getMetrics();

      expect(result).toHaveProperty('cpu');
      expect(result).toHaveProperty('memory');
      expect(result).toHaveProperty('uptime');
      expect(result).toHaveProperty('requests');
    });

    it('should include performance metrics', async () => {
      const result = await controller.getMetrics();

      expect(result).toHaveProperty('responseTime');
      expect(result).toHaveProperty('throughput');
      expect(result).toHaveProperty('errorRate');
    });
  });

  describe('getLogs', () => {
    it('should return service logs', async () => {
      const logRequest = {
        level: 'error',
        limit: 100,
        startTime: new Date(Date.now() - 3600000),
        endTime: new Date(),
      };

      const result = await controller.getLogs(logRequest);

      expect(result).toHaveProperty('logs');
      expect(result).toHaveProperty('total');
      expect(Array.isArray(result.logs)).toBe(true);
    });

    it('should handle different log levels', async () => {
      const levels = ['error', 'warning', 'info', 'debug'];

      for (const level of levels) {
        const logRequest = { level, limit: 10 };
        const result = await controller.getLogs(logRequest);

        expect(result).toHaveProperty('logs');
        expect(result).toHaveProperty('total');
      }
    });

    it('should respect limit parameter', async () => {
      const logRequest = { level: 'error', limit: 5 };
      const result = await controller.getLogs(logRequest);

      expect(result.logs.length).toBeLessThanOrEqual(5);
    });
  });

  describe('getConfiguration', () => {
    it('should return service configuration', async () => {
      const result = await controller.getConfiguration();

      expect(result).toHaveProperty('environment');
      expect(result).toHaveProperty('database');
      expect(result).toHaveProperty('redis');
      expect(result).toHaveProperty('grpc');
    });

    it('should include service-specific config', async () => {
      const result = await controller.getConfiguration();

      expect(result).toHaveProperty('features');
      expect(result).toHaveProperty('limits');
      expect(result).toHaveProperty('timeouts');
    });
  });

  describe('updateConfiguration', () => {
    it('should update service configuration', async () => {
      const configUpdate = {
        features: { newFeature: true },
        limits: { maxRequests: 1000 },
        timeouts: { requestTimeout: 30000 },
      };

      const result = await controller.updateConfiguration(configUpdate);

      expect(result).toHaveProperty('message');
      expect(result).toHaveProperty('updatedAt');
      expect(result.message).toBe('Configuration updated successfully');
    });

    it('should handle invalid configuration', async () => {
      const configUpdate = {
        features: { invalidFeature: 'invalid' },
        limits: { maxRequests: -1 },
      };

      await expect(controller.updateConfiguration(configUpdate)).rejects.toThrow();
    });

    it('should handle configuration update failure', async () => {
      const configUpdate = {
        features: { newFeature: true },
      };

      jest.spyOn(controller as any, 'updateConfigData').mockRejectedValue(new Error('Update failed'));

      await expect(controller.updateConfiguration(configUpdate)).rejects.toThrow('Update failed');
    });
  });

  describe('getAlerts', () => {
    it('should return service alerts', async () => {
      const result = await controller.getAlerts();

      expect(result).toHaveProperty('alerts');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('critical');
      expect(result).toHaveProperty('warning');
      expect(Array.isArray(result.alerts)).toBe(true);
    });

    it('should include alert details', async () => {
      const result = await controller.getAlerts();

      if (result.alerts.length > 0) {
        const alert = result.alerts[0];
        expect(alert).toHaveProperty('id');
        expect(alert).toHaveProperty('level');
        expect(alert).toHaveProperty('message');
        expect(alert).toHaveProperty('timestamp');
      }
    });
  });

  describe('acknowledgeAlert', () => {
    it('should acknowledge alert', async () => {
      const alertId = 'alert123';
      const acknowledgedBy = 'admin123';

      const result = await controller.acknowledgeAlert(alertId, acknowledgedBy);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Alert acknowledged successfully');
    });

    it('should handle non-existent alert', async () => {
      const alertId = 'non-existent';
      const acknowledgedBy = 'admin123';

      jest.spyOn(controller as any, 'findAlertById').mockResolvedValue(null);

      await expect(controller.acknowledgeAlert(alertId, acknowledgedBy)).rejects.toThrow('Alert not found');
    });

    it('should handle acknowledgment failure', async () => {
      const alertId = 'alert123';
      const acknowledgedBy = 'admin123';

      jest.spyOn(controller as any, 'findAlertById').mockResolvedValue({ id: alertId });
      jest.spyOn(controller as any, 'updateAlertStatus').mockRejectedValue(new Error('Acknowledgment failed'));

      await expect(controller.acknowledgeAlert(alertId, acknowledgedBy)).rejects.toThrow('Acknowledgment failed');
    });
  });

  describe('getServiceStatus', () => {
    it('should return service status', async () => {
      const result = await controller.getServiceStatus();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('uptime');
      expect(result).toHaveProperty('lastChecked');
      expect(['healthy', 'warning', 'critical']).toContain(result.status);
    });

    it('should include service health details', async () => {
      const result = await controller.getServiceStatus();

      expect(result).toHaveProperty('health');
      expect(result).toHaveProperty('dependencies');
      expect(result).toHaveProperty('performance');
    });
  });

  describe('restartService', () => {
    it('should restart service', async () => {
      const result = await controller.restartService();

      expect(result).toHaveProperty('message');
      expect(result).toHaveProperty('restartTime');
      expect(result.message).toBe('Service restart initiated');
    });

    it('should handle restart failure', async () => {
      jest.spyOn(controller as any, 'restartServiceData').mockRejectedValue(new Error('Restart failed'));

      await expect(controller.restartService()).rejects.toThrow('Restart failed');
    });
  });

  describe('getServiceVersion', () => {
    it('should return service version', async () => {
      const result = await controller.getServiceVersion();

      expect(result).toHaveProperty('version');
      expect(result).toHaveProperty('build');
      expect(result).toHaveProperty('commit');
      expect(result).toHaveProperty('buildTime');
    });

    it('should include version details', async () => {
      const result = await controller.getServiceVersion();

      expect(result).toHaveProperty('nodeVersion');
      expect(result).toHaveProperty('dependencies');
      expect(result).toHaveProperty('environment');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      jest.spyOn(controller as any, 'getHealthData').mockRejectedValue(new Error('Service error'));

      await expect(controller.health()).rejects.toThrow('Service error');
    });

    it('should handle configuration errors gracefully', async () => {
      jest.spyOn(controller as any, 'getConfigData').mockRejectedValue(new Error('Configuration error'));

      await expect(controller.getConfiguration()).rejects.toThrow('Configuration error');
    });

    it('should handle metrics errors gracefully', async () => {
      jest.spyOn(controller as any, 'getMetricsData').mockRejectedValue(new Error('Metrics error'));

      await expect(controller.getMetrics()).rejects.toThrow('Metrics error');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent requests', async () => {
      const operations = [
        controller.health(),
        controller.getServiceInfo(),
        controller.getMetrics(),
        controller.getServiceStatus(),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(4);
      results.forEach(result => {
        expect(result).toBeDefined();
      });
    });

    it('should handle high volume requests', async () => {
      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await controller.health();
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
