import { SagaTransaction, TransactionContext } from './saga-transaction';

describe('SagaTransaction', () => {
  let transaction: SagaTransaction;
  const sagaId = 'test-saga';
  const steps = [
    { name: 'step1', execute: jest.fn(), compensate: jest.fn() },
    { name: 'step2', execute: jest.fn(), compensate: jest.fn() },
    { name: 'step3', execute: jest.fn(), compensate: jest.fn() },
  ];

  beforeEach(() => {
    transaction = new SagaTransaction(sagaId, steps);
  });

  it('should be defined', () => {
    expect(transaction).toBeDefined();
  });

  describe('constructor', () => {
    it('should initialize transaction with correct properties', () => {
      expect(transaction.getSagaId()).toBe(sagaId);
      expect(transaction.getSteps()).toEqual(['step1', 'step2', 'step3']);
      expect(transaction.getStartTime()).toBeInstanceOf(Date);
      expect(transaction.getContext()).toEqual({
        sagaId,
        stepIndex: 0,
        data: {},
        metadata: {},
      });
    });
  });

  describe('getSagaId', () => {
    it('should return the saga ID', () => {
      expect(transaction.getSagaId()).toBe(sagaId);
    });
  });

  describe('getSteps', () => {
    it('should return the list of step names', () => {
      expect(transaction.getSteps()).toEqual(['step1', 'step2', 'step3']);
    });
  });

  describe('getStartTime', () => {
    it('should return the start time', () => {
      const startTime = transaction.getStartTime();
      expect(startTime).toBeInstanceOf(Date);
      expect(startTime.getTime()).toBeLessThanOrEqual(Date.now());
    });
  });

  describe('getContext', () => {
    it('should return the transaction context', () => {
      const context = transaction.getContext();
      expect(context).toEqual({
        sagaId,
        stepIndex: 0,
        data: {},
        metadata: {},
      });
    });
  });

  describe('updateContext', () => {
    it('should update the transaction context', () => {
      const newData = { test: 'data' };
      const newMetadata = { version: '1.0' };

      transaction.updateContext(newData, newMetadata);

      const context = transaction.getContext();
      expect(context.data).toEqual(newData);
      expect(context.metadata).toEqual(newMetadata);
    });

    it('should update only data when metadata is not provided', () => {
      const newData = { test: 'data' };

      transaction.updateContext(newData);

      const context = transaction.getContext();
      expect(context.data).toEqual(newData);
      expect(context.metadata).toEqual({});
    });
  });

  describe('setCurrentStep', () => {
    it('should set the current step index', () => {
      transaction.setCurrentStep(1);

      const context = transaction.getContext();
      expect(context.stepIndex).toBe(1);
    });

    it('should throw error for invalid step index', () => {
      expect(() => transaction.setCurrentStep(-1)).toThrow('Invalid step index');
      expect(() => transaction.setCurrentStep(10)).toThrow('Invalid step index');
    });
  });

  describe('getCurrentStep', () => {
    it('should return the current step name', () => {
      transaction.setCurrentStep(1);
      expect(transaction.getCurrentStep()).toBe('step2');
    });

    it('should return null for invalid step index', () => {
      transaction.setCurrentStep(10);
      expect(transaction.getCurrentStep()).toBeNull();
    });
  });

  describe('getNextStep', () => {
    it('should return the next step name', () => {
      transaction.setCurrentStep(0);
      expect(transaction.getNextStep()).toBe('step2');
    });

    it('should return null if no next step', () => {
      transaction.setCurrentStep(2);
      expect(transaction.getNextStep()).toBeNull();
    });
  });

  describe('getPreviousStep', () => {
    it('should return the previous step name', () => {
      transaction.setCurrentStep(1);
      expect(transaction.getPreviousStep()).toBe('step1');
    });

    it('should return null if no previous step', () => {
      transaction.setCurrentStep(0);
      expect(transaction.getPreviousStep()).toBeNull();
    });
  });

  describe('isFirstStep', () => {
    it('should return true for first step', () => {
      transaction.setCurrentStep(0);
      expect(transaction.isFirstStep()).toBe(true);
    });

    it('should return false for other steps', () => {
      transaction.setCurrentStep(1);
      expect(transaction.isFirstStep()).toBe(false);
    });
  });

  describe('isLastStep', () => {
    it('should return true for last step', () => {
      transaction.setCurrentStep(2);
      expect(transaction.isLastStep()).toBe(true);
    });

    it('should return false for other steps', () => {
      transaction.setCurrentStep(1);
      expect(transaction.isLastStep()).toBe(false);
    });
  });

  describe('getProgress', () => {
    it('should return progress percentage', () => {
      transaction.setCurrentStep(1);
      expect(transaction.getProgress()).toBe(50); // 1/2 * 100 = 50%
    });

    it('should return 0 for first step', () => {
      transaction.setCurrentStep(0);
      expect(transaction.getProgress()).toBe(0);
    });

    it('should return 100 for last step', () => {
      transaction.setCurrentStep(2);
      expect(transaction.getProgress()).toBe(100);
    });
  });

  describe('getElapsedTime', () => {
    it('should return elapsed time in milliseconds', () => {
      const elapsedTime = transaction.getElapsedTime();
      expect(elapsedTime).toBeGreaterThan(0);
      expect(elapsedTime).toBeLessThan(1000); // Should be less than 1 second
    });
  });

  describe('getRemainingSteps', () => {
    it('should return remaining steps', () => {
      transaction.setCurrentStep(1);
      expect(transaction.getRemainingSteps()).toEqual(['step3']);
    });

    it('should return empty array for last step', () => {
      transaction.setCurrentStep(2);
      expect(transaction.getRemainingSteps()).toEqual([]);
    });
  });

  describe('getCompletedSteps', () => {
    it('should return completed steps', () => {
      transaction.setCurrentStep(1);
      expect(transaction.getCompletedSteps()).toEqual(['step1']);
    });

    it('should return empty array for first step', () => {
      transaction.setCurrentStep(0);
      expect(transaction.getCompletedSteps()).toEqual([]);
    });
  });

  describe('addMetadata', () => {
    it('should add metadata to context', () => {
      transaction.addMetadata('version', '1.0');
      transaction.addMetadata('environment', 'test');

      const context = transaction.getContext();
      expect(context.metadata).toEqual({
        version: '1.0',
        environment: 'test',
      });
    });

    it('should update existing metadata', () => {
      transaction.addMetadata('version', '1.0');
      transaction.addMetadata('version', '2.0');

      const context = transaction.getContext();
      expect(context.metadata.version).toBe('2.0');
    });
  });

  describe('getMetadata', () => {
    it('should return metadata value', () => {
      transaction.addMetadata('version', '1.0');

      expect(transaction.getMetadata('version')).toBe('1.0');
    });

    it('should return undefined for non-existent metadata', () => {
      expect(transaction.getMetadata('nonexistent')).toBeUndefined();
    });
  });

  describe('hasMetadata', () => {
    it('should return true for existing metadata', () => {
      transaction.addMetadata('version', '1.0');

      expect(transaction.hasMetadata('version')).toBe(true);
    });

    it('should return false for non-existent metadata', () => {
      expect(transaction.hasMetadata('nonexistent')).toBe(false);
    });
  });

  describe('removeMetadata', () => {
    it('should remove metadata', () => {
      transaction.addMetadata('version', '1.0');
      transaction.removeMetadata('version');

      expect(transaction.hasMetadata('version')).toBe(false);
    });

    it('should not throw error for non-existent metadata', () => {
      expect(() => transaction.removeMetadata('nonexistent')).not.toThrow();
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid step index gracefully', () => {
      expect(() => transaction.setCurrentStep(-1)).toThrow('Invalid step index');
      expect(() => transaction.setCurrentStep(10)).toThrow('Invalid step index');
    });

    it('should handle empty steps array', () => {
      const emptyTransaction = new SagaTransaction('empty-saga', []);
      
      expect(emptyTransaction.getSteps()).toEqual([]);
      expect(emptyTransaction.getCurrentStep()).toBeNull();
      expect(emptyTransaction.getNextStep()).toBeNull();
      expect(emptyTransaction.getPreviousStep()).toBeNull();
    });
  });

  describe('Performance', () => {
    it('should handle large number of steps efficiently', () => {
      const largeSteps = Array.from({ length: 1000 }, (_, i) => ({
        name: `step${i}`,
        execute: jest.fn(),
        compensate: jest.fn(),
      }));

      const largeTransaction = new SagaTransaction('large-saga', largeSteps);

      expect(largeTransaction.getSteps()).toHaveLength(1000);
      expect(largeTransaction.getCurrentStep()).toBe('step0');
      expect(largeTransaction.getNextStep()).toBe('step1');
    });

    it('should handle frequent context updates efficiently', () => {
      const start = Date.now();

      for (let i = 0; i < 1000; i++) {
        transaction.updateContext({ iteration: i });
        transaction.setCurrentStep(i % 3);
      }

      const duration = Date.now() - start;

      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
