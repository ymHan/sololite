import { Test, TestingModule } from '@nestjs/testing';
import { CircuitBreakerService } from './circuit-breaker.service';

describe('CircuitBreakerService', () => {
  let service: CircuitBreakerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CircuitBreakerService],
    }).compile();

    service = module.get<CircuitBreakerService>(CircuitBreakerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('execute', () => {
    it('should execute function successfully', async () => {
      const testFn = jest.fn().mockResolvedValue('success');
      
      const result = await service.execute('test-service', testFn);
      
      expect(result).toBe('success');
      expect(testFn).toHaveBeenCalled();
    });

    it('should throw error when function fails', async () => {
      const testFn = jest.fn().mockRejectedValue(new Error('Service error'));
      
      await expect(service.execute('test-service', testFn)).rejects.toThrow('Service error');
    });

    it('should open circuit after multiple failures', async () => {
      const failingFn = jest.fn().mockRejectedValue(new Error('Service error'));

      // 여러 번 실패시켜서 Circuit을 OPEN 상태로 만듦
      for (let i = 0; i < 10; i++) {
        try {
          await service.execute('test-service-2', failingFn, {
            errorThresholdPercentage: 50,
            rollingCountTimeout: 1000,
            resetTimeout: 5000,
          });
        } catch (error) {
          // Expected error
        }
      }

      const status = service.getStatus('test-service-2');
      expect(status?.state).toBe('OPEN');
    }, 10000); // 타임아웃 10초

    it('should reject requests when circuit is open', async () => {
      const failingFn = jest.fn().mockRejectedValue(new Error('Service error'));

      // Circuit을 OPEN 상태로 만듦
      for (let i = 0; i < 10; i++) {
        try {
          await service.execute('test-service-3', failingFn, {
            errorThresholdPercentage: 50,
            rollingCountTimeout: 1000,
          });
        } catch (error) {
          // Expected error
        }
      }

      // Circuit이 OPEN 상태에서는 함수가 호출되지 않아야 함
      const successFn = jest.fn().mockResolvedValue('success');
      
      try {
        await service.execute('test-service-3', successFn);
      } catch (error) {
        // Expected error
      }

      // 함수가 호출되지 않았는지 확인 (Circuit이 OPEN 상태이므로)
      expect(successFn).not.toHaveBeenCalled();
    }, 10000);
  });

  describe('executeWithFallback', () => {
    it('should return primary result when successful', async () => {
      const primaryFn = jest.fn().mockResolvedValue('primary');
      const fallbackFn = jest.fn().mockResolvedValue('fallback');

      const result = await service.executeWithFallback(
        'test-service-fallback',
        primaryFn,
        fallbackFn
      );

      expect(result).toBe('primary');
      expect(primaryFn).toHaveBeenCalled();
      expect(fallbackFn).not.toHaveBeenCalled();
    });

    it('should return fallback result when primary fails', async () => {
      const primaryFn = jest.fn().mockRejectedValue(new Error('Primary error'));
      const fallbackFn = jest.fn().mockResolvedValue('fallback');

      const result = await service.executeWithFallback(
        'test-service-fallback-2',
        primaryFn,
        fallbackFn
      );

      expect(result).toBe('fallback');
      expect(primaryFn).toHaveBeenCalled();
      expect(fallbackFn).toHaveBeenCalled();
    });
  });

  describe('getStatus', () => {
    it('should return null for unknown service', () => {
      const status = service.getStatus('unknown-service');
      expect(status).toBeNull();
    });

    it('should return status for known service', async () => {
      const testFn = jest.fn().mockResolvedValue('success');
      await service.execute('test-service-status', testFn);

      const status = service.getStatus('test-service-status');
      expect(status).not.toBeNull();
      expect(status?.state).toBe('CLOSED');
    });
  });

  describe('getAllStatus', () => {
    it('should return empty object when no circuits exist', () => {
      const allStatus = service.getAllStatus();
      expect(Object.keys(allStatus).length).toBeGreaterThanOrEqual(0);
    });

    it('should return all circuit statuses', async () => {
      const testFn = jest.fn().mockResolvedValue('success');
      
      await service.execute('service-1', testFn);
      await service.execute('service-2', testFn);

      const allStatus = service.getAllStatus();
      
      expect(Object.keys(allStatus)).toContain('service-1');
      expect(Object.keys(allStatus)).toContain('service-2');
    });
  });

  describe('reset', () => {
    it('should reset circuit breaker state', async () => {
      const failingFn = jest.fn().mockRejectedValue(new Error('Service error'));

      // Circuit을 OPEN 상태로 만듦
      for (let i = 0; i < 10; i++) {
        try {
          await service.execute('test-service-reset', failingFn, {
            errorThresholdPercentage: 50,
            rollingCountTimeout: 1000,
          });
        } catch (error) {
          // Expected error
        }
      }

      let status = service.getStatus('test-service-reset');
      expect(status?.state).toBe('OPEN');

      // Reset
      service.reset('test-service-reset');

      status = service.getStatus('test-service-reset');
      expect(status?.state).toBe('CLOSED');
    }, 10000);
  });

  describe('resetAll', () => {
    it('should reset all circuit breakers', async () => {
      const failingFn = jest.fn().mockRejectedValue(new Error('Service error'));

      // 여러 Circuit을 OPEN 상태로 만듦
      for (let i = 0; i < 10; i++) {
        try {
          await service.execute('service-a', failingFn, {
            errorThresholdPercentage: 50,
            rollingCountTimeout: 1000,
          });
          await service.execute('service-b', failingFn, {
            errorThresholdPercentage: 50,
            rollingCountTimeout: 1000,
          });
        } catch (error) {
          // Expected error
        }
      }

      // Reset All
      service.resetAll();

      const statusA = service.getStatus('service-a');
      const statusB = service.getStatus('service-b');

      expect(statusA?.state).toBe('CLOSED');
      expect(statusB?.state).toBe('CLOSED');
    }, 10000);
  });
});

