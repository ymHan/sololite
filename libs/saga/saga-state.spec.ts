import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SagaStateService } from './saga-state';
import { SagaStateEntity } from '@libs/entities/saga-service';

describe('SagaStateService', () => {
  let service: SagaStateService;
  let writeRepository: Repository<SagaStateEntity>;
  let readRepository: Repository<SagaStateEntity>;

  const mockWriteRepository = {
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SagaStateService,
        {
          provide: getRepositoryToken(SagaStateEntity, 'write'),
          useValue: mockWriteRepository,
        },
        {
          provide: getRepositoryToken(SagaStateEntity, 'read'),
          useValue: mockReadRepository,
        },
      ],
    }).compile();

    service = module.get<SagaStateService>(SagaStateService);
    writeRepository = module.get<Repository<SagaStateEntity>>(getRepositoryToken(SagaStateEntity, 'write'));
    readRepository = module.get<Repository<SagaStateEntity>>(getRepositoryToken(SagaStateEntity, 'read'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('saveSagaState', () => {
    it('should save saga state successfully', async () => {
      const sagaId = 'test-saga';
      const state = {
        status: 'running' as const,
        currentStep: 0,
        data: { test: 'data' },
        executedSteps: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const entity = {
        id: '1',
        sagaId,
        ...state,
      };

      mockWriteRepository.create.mockReturnValue(entity);
      mockWriteRepository.save.mockResolvedValue(entity);

      await service.saveSagaState(sagaId, state);

      expect(mockWriteRepository.create).toHaveBeenCalledWith({
        sagaId,
        ...state,
      });
      expect(mockWriteRepository.save).toHaveBeenCalledWith(entity);
    });

    it('should handle save errors gracefully', async () => {
      const sagaId = 'test-saga';
      const state = {
        status: 'running' as const,
        currentStep: 0,
        data: { test: 'data' },
        executedSteps: [],
      };

      mockWriteRepository.create.mockReturnValue({});
      mockWriteRepository.save.mockRejectedValue(new Error('Database error'));

      await expect(service.saveSagaState(sagaId, state)).rejects.toThrow('Database error');
    });
  });

  describe('getSagaState', () => {
    it('should return saga state if found', async () => {
      const sagaId = 'test-saga';
      const entity = {
        id: '1',
        sagaId,
        status: 'running',
        currentStep: 0,
        data: { test: 'data' },
        executedSteps: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockReadRepository.findOne.mockResolvedValue(entity);

      const result = await service.getSagaState(sagaId);

      expect(result).toEqual(entity);
      expect(mockReadRepository.findOne).toHaveBeenCalledWith({
        where: { sagaId },
      });
    });

    it('should return null if saga state not found', async () => {
      mockReadRepository.findOne.mockResolvedValue(null);

      const result = await service.getSagaState('nonexistent-saga');

      expect(result).toBeNull();
    });

    it('should handle get errors gracefully', async () => {
      mockReadRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getSagaState('test-saga')).rejects.toThrow('Database error');
    });
  });

  describe('updateSagaState', () => {
    it('should update saga state successfully', async () => {
      const sagaId = 'test-saga';
      const updateData = {
        status: 'completed' as const,
        currentStep: 2,
        data: { test: 'updated data' },
        executedSteps: ['step1', 'step2'],
      };

      mockWriteRepository.update.mockResolvedValue({ affected: 1 });

      await service.updateSagaState(sagaId, updateData);

      expect(mockWriteRepository.update).toHaveBeenCalledWith(
        { sagaId },
        updateData
      );
    });

    it('should handle update errors gracefully', async () => {
      const sagaId = 'test-saga';
      const updateData = {
        status: 'completed' as const,
        currentStep: 2,
        data: { test: 'updated data' },
        executedSteps: ['step1', 'step2'],
      };

      mockWriteRepository.update.mockRejectedValue(new Error('Database error'));

      await expect(service.updateSagaState(sagaId, updateData)).rejects.toThrow('Database error');
    });
  });

  describe('deleteSagaState', () => {
    it('should delete saga state successfully', async () => {
      const sagaId = 'test-saga';

      mockWriteRepository.delete.mockResolvedValue({ affected: 1 });

      await service.deleteSagaState(sagaId);

      expect(mockWriteRepository.delete).toHaveBeenCalledWith({ sagaId });
    });

    it('should handle delete errors gracefully', async () => {
      const sagaId = 'test-saga';

      mockWriteRepository.delete.mockRejectedValue(new Error('Database error'));

      await expect(service.deleteSagaState(sagaId)).rejects.toThrow('Database error');
    });
  });

  describe('listSagaStates', () => {
    it('should return list of saga states', async () => {
      const entities = [
        {
          id: '1',
          sagaId: 'saga1',
          status: 'completed',
          currentStep: 2,
          data: { test: 'data1' },
          executedSteps: ['step1', 'step2'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '2',
          sagaId: 'saga2',
          status: 'running',
          currentStep: 1,
          data: { test: 'data2' },
          executedSteps: ['step1'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockReadRepository.find.mockResolvedValue(entities);

      const result = await service.listSagaStates();

      expect(result).toEqual(entities);
      expect(mockReadRepository.find).toHaveBeenCalled();
    });

    it('should handle list errors gracefully', async () => {
      mockReadRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.listSagaStates()).rejects.toThrow('Database error');
    });
  });

  describe('getSagaStatesByStatus', () => {
    it('should return saga states by status', async () => {
      const status = 'running';
      const entities = [
        {
          id: '1',
          sagaId: 'saga1',
          status: 'running',
          currentStep: 1,
          data: { test: 'data1' },
          executedSteps: ['step1'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockReadRepository.find.mockResolvedValue(entities);

      const result = await service.getSagaStatesByStatus(status);

      expect(result).toEqual(entities);
      expect(mockReadRepository.find).toHaveBeenCalledWith({
        where: { status },
      });
    });

    it('should handle get by status errors gracefully', async () => {
      mockReadRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.getSagaStatesByStatus('running')).rejects.toThrow('Database error');
    });
  });

  describe('Error Handling', () => {
    it('should handle repository connection errors gracefully', async () => {
      mockWriteRepository.create.mockRejectedValue(new Error('Connection error'));

      await expect(service.saveSagaState('test-saga', {
        status: 'running',
        currentStep: 0,
        data: {},
        executedSteps: [],
      })).rejects.toThrow('Connection error');
    });

    it('should handle transaction errors gracefully', async () => {
      mockWriteRepository.update.mockRejectedValue(new Error('Transaction error'));

      await expect(service.updateSagaState('test-saga', {
        status: 'completed',
        currentStep: 2,
        data: {},
        executedSteps: ['step1', 'step2'],
      })).rejects.toThrow('Transaction error');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent saga state operations', async () => {
      const sagaId = 'test-saga';
      const state = {
        status: 'running' as const,
        currentStep: 0,
        data: { test: 'data' },
        executedSteps: [],
      };

      mockWriteRepository.create.mockReturnValue({});
      mockWriteRepository.save.mockResolvedValue({});

      const operations = [
        service.saveSagaState('saga1', state),
        service.saveSagaState('saga2', state),
        service.saveSagaState('saga3', state),
      ];

      await Promise.all(operations);

      expect(mockWriteRepository.create).toHaveBeenCalledTimes(3);
      expect(mockWriteRepository.save).toHaveBeenCalledTimes(3);
    });

    it('should handle large saga state lists efficiently', async () => {
      const largeEntityList = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        sagaId: `saga${i}`,
        status: 'completed',
        currentStep: 2,
        data: { test: `data${i}` },
        executedSteps: ['step1', 'step2'],
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      mockReadRepository.find.mockResolvedValue(largeEntityList);

      const start = Date.now();
      const result = await service.listSagaStates();
      const duration = Date.now() - start;

      expect(result).toHaveLength(1000);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
