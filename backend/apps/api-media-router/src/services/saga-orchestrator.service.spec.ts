import { Test, TestingModule } from '@nestjs/testing';
import { SagaOrchestratorService } from '../services/saga-orchestrator.service';

describe('SagaOrchestratorService', () => {
  let service: SagaOrchestratorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SagaOrchestratorService],
    }).compile();

    service = module.get<SagaOrchestratorService>(SagaOrchestratorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('executeSaga', () => {
    it('should execute saga steps successfully', async () => {
      const steps = [
        {
          name: 'Step 1',
          execute: jest.fn().mockResolvedValue({ success: true }),
          compensate: jest.fn(),
        },
        {
          name: 'Step 2',
          execute: jest.fn().mockResolvedValue({ success: true }),
          compensate: jest.fn(),
        },
      ];

      const result = await service.executeSaga('test-saga', steps, {});

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(steps[0].execute).toHaveBeenCalled();
      expect(steps[1].execute).toHaveBeenCalled();
    });

    it('should compensate on failure', async () => {
      const steps = [
        {
          name: 'Step 1',
          execute: jest.fn().mockResolvedValue({ success: true }),
          compensate: jest.fn(),
        },
        {
          name: 'Step 2',
          execute: jest.fn().mockRejectedValue(new Error('Step 2 failed')),
          compensate: jest.fn(),
        },
      ];

      await expect(service.executeSaga('test-saga', steps, {})).rejects.toThrow('Step 2 failed');
      expect(steps[0].compensate).toHaveBeenCalled();
    });
  });
});