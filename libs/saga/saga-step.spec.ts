import { SagaStep, SagaStepExecutor, SagaStepResult } from './saga-step';

describe('SagaStepExecutor', () => {
  let executor: SagaStepExecutor;

  beforeEach(() => {
    executor = new SagaStepExecutor();
  });

  it('should be defined', () => {
    expect(executor).toBeDefined();
  });

  describe('executeStep', () => {
    it('should execute a step successfully', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockResolvedValue({ success: true }),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      const result = await executor.executeStep(step, data);

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ success: true });
      expect(result.stepName).toBe('test-step');
      expect(result.executionTime).toBeGreaterThan(0);
      expect(result.error).toBeUndefined();
      expect(step.execute).toHaveBeenCalledWith(data);
    });

    it('should handle step execution failure', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockRejectedValue(new Error('Step execution failed')),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      const result = await executor.executeStep(step, data);

      expect(result.success).toBe(false);
      expect(result.data).toBeUndefined();
      expect(result.stepName).toBe('test-step');
      expect(result.executionTime).toBeGreaterThan(0);
      expect(result.error).toBeDefined();
      expect(result.error.message).toBe('Step execution failed');
    });

    it('should handle timeout', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockImplementation(() => 
          new Promise(resolve => setTimeout(resolve, 10000))
        ),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 3,
        timeout: 100,
      };

      const data = { test: 'data' };

      const result = await executor.executeStep(step, data);

      expect(result.success).toBe(false);
      expect(result.data).toBeUndefined();
      expect(result.stepName).toBe('test-step');
      expect(result.executionTime).toBeGreaterThan(0);
      expect(result.error).toBeDefined();
      expect(result.error.message).toContain('timeout');
    });

    it('should retry failed steps when retryable is true', async () => {
      let attemptCount = 0;
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockImplementation(() => {
          attemptCount++;
          if (attemptCount < 3) {
            throw new Error('Temporary failure');
          }
          return { success: true };
        }),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      const result = await executor.executeStep(step, data, 0);

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ success: true });
      expect(attemptCount).toBe(3);
    });

    it('should not retry when retryable is false', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockRejectedValue(new Error('Step execution failed')),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: false,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      const result = await executor.executeStep(step, data, 0);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(step.execute).toHaveBeenCalledTimes(1);
    });

    it('should respect max retries limit', async () => {
      let attemptCount = 0;
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockImplementation(() => {
          attemptCount++;
          throw new Error('Always fails');
        }),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 2,
        timeout: 5000,
      };

      const data = { test: 'data' };

      const result = await executor.executeStep(step, data, 0);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(attemptCount).toBe(2);
    });
  });

  describe('compensateStep', () => {
    it('should compensate a step successfully', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockResolvedValue({ success: true }),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      await executor.compensateStep(step, data);

      expect(step.compensate).toHaveBeenCalledWith(data);
    });

    it('should handle compensation failure', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockResolvedValue({ success: true }),
        compensate: jest.fn().mockRejectedValue(new Error('Compensation failed')),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      await expect(executor.compensateStep(step, data)).rejects.toThrow('Compensation failed');
    });

    it('should handle compensation timeout', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockResolvedValue({ success: true }),
        compensate: jest.fn().mockImplementation(() => 
          new Promise(resolve => setTimeout(resolve, 10000))
        ),
        retryable: true,
        maxRetries: 3,
        timeout: 100,
      };

      const data = { test: 'data' };

      await expect(executor.compensateStep(step, data)).rejects.toThrow('timeout');
    });
  });

  describe('executeWithTimeout', () => {
    it('should execute promise within timeout', async () => {
      const promise = Promise.resolve('success');
      const timeout = 5000;

      const result = await executor.executeWithTimeout(promise, timeout);

      expect(result).toBe('success');
    });

    it('should reject promise if timeout exceeded', async () => {
      const promise = new Promise(resolve => setTimeout(() => resolve('success'), 10000));
      const timeout = 100;

      await expect(executor.executeWithTimeout(promise, timeout)).rejects.toThrow('timeout');
    });

    it('should handle promise rejection', async () => {
      const promise = Promise.reject(new Error('Promise rejected'));
      const timeout = 5000;

      await expect(executor.executeWithTimeout(promise, timeout)).rejects.toThrow('Promise rejected');
    });
  });

  describe('Error Handling', () => {
    it('should handle step execution errors gracefully', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockRejectedValue(new Error('Step execution failed')),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      const result = await executor.executeStep(step, data);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error.message).toBe('Step execution failed');
    });

    it('should handle compensation errors gracefully', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockResolvedValue({ success: true }),
        compensate: jest.fn().mockRejectedValue(new Error('Compensation failed')),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      await expect(executor.compensateStep(step, data)).rejects.toThrow('Compensation failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent step executions', async () => {
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockResolvedValue({ success: true }),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const data = { test: 'data' };

      const operations = [
        executor.executeStep(step, data),
        executor.executeStep(step, data),
        executor.executeStep(step, data),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result.success).toBe(true);
        expect(result.data).toEqual({ success: true });
      });
    });

    it('should handle large step data efficiently', async () => {
      const largeData = { data: 'x'.repeat(10000) };
      const step: SagaStep = {
        name: 'test-step',
        execute: jest.fn().mockResolvedValue({ success: true }),
        compensate: jest.fn().mockResolvedValue(undefined),
        retryable: true,
        maxRetries: 3,
        timeout: 5000,
      };

      const start = Date.now();
      const result = await executor.executeStep(step, largeData);
      const duration = Date.now() - start;

      expect(result.success).toBe(true);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
