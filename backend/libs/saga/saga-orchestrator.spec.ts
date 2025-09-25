import { Test, TestingModule } from '@nestjs/testing';
import { SagaOrchestrator } from './saga-orchestrator';
import { SagaStateService } from './saga-state';
import { SagaStep, SagaStepExecutor, SagaStepResult } from './saga-step';
import { SagaTransaction } from './saga-transaction';

describe('SagaOrchestrator', () => {
  let orchestrator: SagaOrchestrator;
  let sagaStateService: SagaStateService;

  const mockSagaStateService = {
    saveSagaState: jest.fn(),
    getSagaState: jest.fn(),
    updateSagaState: jest.fn(),
    deleteSagaState: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SagaOrchestrator,
        {
          provide: SagaStateService,
          useValue: mockSagaStateService,
        },
      ],
    }).compile();

    orchestrator = module.get<SagaOrchestrator>(SagaOrchestrator);
    sagaStateService = module.get<SagaStateService>(SagaStateService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(orchestrator).toBeDefined();
  });

  describe('executeSaga', () => {
    it('should execute a saga successfully', async () => {
      const sagaDefinition = {
        sagaId: 'test-saga',
        steps: [
          {
            stepId: 'step1',
            action: jest.fn().mockResolvedValue({ success: true }),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
          {
            stepId: 'step2',
            action: jest.fn().mockResolvedValue({ success: true }),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
        ],
        timeout: 5000,
        retryable: true,
        maxRetries: 3,
      };

      mockSagaStateService.saveSagaState.mockResolvedValue(undefined);
      mockSagaStateService.updateSagaState.mockResolvedValue(undefined);

      const result = await orchestrator.executeSaga(sagaDefinition);
      
      expect(result.success).toBe(true);
      expect(result.sagaId).toBe('test-saga');
      expect(result.executedSteps).toHaveLength(2);
      expect(result.compensatedSteps).toHaveLength(0);
      expect(mockSagaStateService.saveSagaState).toHaveBeenCalled();
      expect(mockSagaStateService.updateSagaState).toHaveBeenCalled();
    });

    it('should handle saga execution failure and compensate', async () => {
      const sagaDefinition = {
        sagaId: 'test-saga',
        steps: [
          {
            stepId: 'step1',
            action: jest.fn().mockResolvedValue({ success: true }),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
          {
            stepId: 'step2',
            action: jest.fn().mockRejectedValue(new Error('Step 2 failed')),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
        ],
        timeout: 5000,
        retryable: true,
        maxRetries: 3,
      };

      mockSagaStateService.saveSagaState.mockResolvedValue(undefined);
      mockSagaStateService.updateSagaState.mockResolvedValue(undefined);

      const result = await orchestrator.executeSaga(sagaDefinition);
      
      expect(result.success).toBe(false);
      expect(result.sagaId).toBe('test-saga');
      expect(result.executedSteps).toHaveLength(1);
      expect(result.compensatedSteps).toHaveLength(1);
      expect(result.error).toBeDefined();
    });

    it('should handle timeout', async () => {
      const sagaDefinition = {
        sagaId: 'test-saga',
        steps: [
          {
            stepId: 'step1',
            action: jest.fn().mockImplementation(() => 
              new Promise(resolve => setTimeout(resolve, 10000))
            ),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
        ],
        timeout: 100,
        retryable: true,
        maxRetries: 3,
      };

      mockSagaStateService.saveSagaState.mockResolvedValue(undefined);
      mockSagaStateService.updateSagaState.mockResolvedValue(undefined);

      const result = await orchestrator.executeSaga(sagaDefinition);
      
      expect(result.success).toBe(false);
      expect(result.sagaId).toBe('test-saga');
      expect(result.error).toBeDefined();
      expect(result.error.message).toContain('timeout');
    });

    it('should retry failed steps when retryable is true', async () => {
      let attemptCount = 0;
      const sagaDefinition = {
        sagaId: 'test-saga',
        steps: [
          {
            stepId: 'step1',
            action: jest.fn().mockImplementation(() => {
              attemptCount++;
              if (attemptCount < 3) {
                throw new Error('Temporary failure');
              }
              return { success: true };
            }),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
        ],
        timeout: 5000,
        retryable: true,
        maxRetries: 3,
      };

      mockSagaStateService.saveSagaState.mockResolvedValue(undefined);
      mockSagaStateService.updateSagaState.mockResolvedValue(undefined);

      const result = await orchestrator.executeSaga(sagaDefinition);
      
      expect(result.success).toBe(true);
      expect(result.sagaId).toBe('test-saga');
      expect(attemptCount).toBe(3);
    });
  });

  describe('getSagaStatus', () => {
    it('should return saga status', async () => {
      const sagaId = 'test-saga';
      const sagaState = {
        sagaId,
        status: 'running',
        currentStep: 'step1',
        executedSteps: ['step1'],
        compensatedSteps: [],
        data: { test: 'data' },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockSagaStateService.getSagaState.mockResolvedValue(sagaState);

      const result = await orchestrator.getSagaStatus(sagaId);
      
      expect(result).toEqual(sagaState);
      expect(mockSagaStateService.getSagaState).toHaveBeenCalledWith(sagaId);
    });

    it('should return null if saga not found', async () => {
      mockSagaStateService.getSagaState.mockResolvedValue(null);

      const result = await orchestrator.getSagaStatus('nonexistent-saga');
      
      expect(result).toBeNull();
    });
  });

  describe('retryFailedSaga', () => {
    it('should retry a failed saga', async () => {
      const sagaId = 'test-saga';
      const sagaState = {
        sagaId,
        status: 'failed',
        currentStep: 'step2',
        executedSteps: ['step1'],
        compensatedSteps: ['step1'],
        data: { test: 'data' },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const sagaDefinition = {
        sagaId,
        steps: [
          {
            stepId: 'step1',
            action: jest.fn().mockResolvedValue({ success: true }),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
          {
            stepId: 'step2',
            action: jest.fn().mockResolvedValue({ success: true }),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
        ],
        timeout: 5000,
        retryable: true,
        maxRetries: 3,
      };

      mockSagaStateService.getSagaState.mockResolvedValue(sagaState);
      mockSagaStateService.updateSagaState.mockResolvedValue(undefined);

      const result = await orchestrator.retryFailedSaga(sagaId, sagaDefinition);
      
      expect(result.success).toBe(true);
      expect(result.sagaId).toBe(sagaId);
      expect(mockSagaStateService.getSagaState).toHaveBeenCalledWith(sagaId);
      expect(mockSagaStateService.updateSagaState).toHaveBeenCalled();
    });

    it('should throw error if saga not found for retry', async () => {
      mockSagaStateService.getSagaState.mockResolvedValue(null);

      await expect(orchestrator.retryFailedSaga('nonexistent-saga', {} as any)).rejects.toThrow('Saga not found');
    });

    it('should throw error if saga is not in failed status', async () => {
      const sagaState = {
        sagaId: 'test-saga',
        status: 'completed',
        currentStep: 'step2',
        executedSteps: ['step1', 'step2'],
        compensatedSteps: [],
        data: { test: 'data' },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockSagaStateService.getSagaState.mockResolvedValue(sagaState);

      await expect(orchestrator.retryFailedSaga('test-saga', {} as any)).rejects.toThrow('Saga is not in failed status');
    });
  });

  describe('Error Handling', () => {
    it('should handle saga state service errors gracefully', async () => {
      mockSagaStateService.saveSagaState.mockRejectedValue(new Error('Database error'));

      const sagaDefinition = {
        sagaId: 'test-saga',
        steps: [
          {
            stepId: 'step1',
            action: jest.fn().mockResolvedValue({ success: true }),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
        ],
        timeout: 5000,
        retryable: true,
        maxRetries: 3,
      };

      await expect(orchestrator.executeSaga(sagaDefinition)).rejects.toThrow('Database error');
    });

    it('should handle step execution errors gracefully', async () => {
      const sagaDefinition = {
        sagaId: 'test-saga',
        steps: [
          {
            stepId: 'step1',
            action: jest.fn().mockRejectedValue(new Error('Step execution failed')),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
        ],
        timeout: 5000,
        retryable: true,
        maxRetries: 3,
      };

      mockSagaStateService.saveSagaState.mockResolvedValue(undefined);
      mockSagaStateService.updateSagaState.mockResolvedValue(undefined);

      const result = await orchestrator.executeSaga(sagaDefinition);
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error.message).toBe('Step execution failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent saga executions', async () => {
      const sagaDefinition = {
        sagaId: 'test-saga',
        steps: [
          {
            stepId: 'step1',
            action: jest.fn().mockResolvedValue({ success: true }),
            compensation: jest.fn().mockResolvedValue({ success: true }),
          },
        ],
        timeout: 5000,
        retryable: true,
        maxRetries: 3,
      };

      mockSagaStateService.saveSagaState.mockResolvedValue(undefined);
      mockSagaStateService.updateSagaState.mockResolvedValue(undefined);

      const operations = [
        orchestrator.executeSaga({ ...sagaDefinition, sagaId: 'saga1' }),
        orchestrator.executeSaga({ ...sagaDefinition, sagaId: 'saga2' }),
        orchestrator.executeSaga({ ...sagaDefinition, sagaId: 'saga3' }),
      ];

      const results = await Promise.all(operations);
      
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result.success).toBe(true);
      });
    });

    it('should handle large saga definitions efficiently', async () => {
      const steps = Array.from({ length: 100 }, (_, i) => ({
        stepId: `step${i}`,
        action: jest.fn().mockResolvedValue({ success: true }),
        compensation: jest.fn().mockResolvedValue({ success: true }),
      }));

      const sagaDefinition = {
        sagaId: 'large-saga',
        steps,
        timeout: 5000,
        retryable: true,
        maxRetries: 3,
      };

      mockSagaStateService.saveSagaState.mockResolvedValue(undefined);
      mockSagaStateService.updateSagaState.mockResolvedValue(undefined);

      const start = Date.now();
      const result = await orchestrator.executeSaga(sagaDefinition);
      const duration = Date.now() - start;

      expect(result.success).toBe(true);
      expect(result.executedSteps).toHaveLength(100);
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
