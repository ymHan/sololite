import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SagaOrchestrator } from '../services/saga-orchestrator.service';
import { Saga } from '@libs/entities/media-router-service/saga.entity';

describe('SagaOrchestrator - Database Tests', () => {
  let service: SagaOrchestrator;
  let sagaRepository: Repository<Saga>;

  const mockSagaRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SagaOrchestrator,
        {
          provide: getRepositoryToken(Saga),
          useValue: mockSagaRepository,
        },
      ],
    }).compile();

    service = module.get<SagaOrchestrator>(SagaOrchestrator);
    sagaRepository = module.get<Repository<Saga>>(getRepositoryToken(Saga));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('executeSaga', () => {
    it('should execute a saga successfully', async () => {
      const sagaName = 'createRouteWithStream';
      const sagaData = {
        routeData: { name: 'Test Route', sourceCameraId: 'cam1', type: 'LIVE', status: 'ACTIVE' },
        streamData: { name: 'Test Stream', type: 'RTMP', status: 'CREATED' },
      };
      const sagaResult = {
        route: { id: '1', ...sagaData.routeData },
        stream: { id: '1', ...sagaData.streamData, routeId: '1' },
      };

      const newSaga = {
        id: '1',
        name: sagaName,
        data: sagaData,
        status: 'completed',
        result: sagaResult,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockSagaRepository.create.mockReturnValue(newSaga);
      mockSagaRepository.save.mockResolvedValue(newSaga);

      const result = await service.executeSaga(sagaName, sagaData);
      expect(result).toEqual(sagaResult);
      expect(mockSagaRepository.create).toHaveBeenCalledWith({
        name: sagaName,
        data: sagaData,
        status: 'running',
      });
      expect(mockSagaRepository.save).toHaveBeenCalledWith(newSaga);
    });

    it('should handle saga execution failure', async () => {
      const sagaName = 'createRouteWithStream';
      const sagaData = { routeData: {}, streamData: {} };
      const error = new Error('Saga execution failed');

      const newSaga = {
        id: '1',
        name: sagaName,
        data: sagaData,
        status: 'failed',
        error: error.message,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockSagaRepository.create.mockReturnValue(newSaga);
      mockSagaRepository.save.mockResolvedValue(newSaga);

      await expect(service.executeSaga(sagaName, sagaData)).rejects.toThrow('Saga execution failed');
      expect(mockSagaRepository.create).toHaveBeenCalledWith({
        name: sagaName,
        data: sagaData,
        status: 'running',
      });
      expect(mockSagaRepository.save).toHaveBeenCalledWith(newSaga);
    });
  });

  describe('getSagaStatus', () => {
    it('should return saga status if found', async () => {
      const sagaId = '1';
      const saga = {
        id: sagaId,
        name: 'createRouteWithStream',
        status: 'completed',
        result: { route: { id: '1' }, stream: { id: '1' } },
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockSagaRepository.findOne.mockResolvedValue(saga);

      const result = await service.getSagaStatus(sagaId);
      expect(result).toEqual(saga);
      expect(mockSagaRepository.findOne).toHaveBeenCalledWith({ where: { id: sagaId } });
    });

    it('should return null if saga not found', async () => {
      mockSagaRepository.findOne.mockResolvedValue(null);

      const result = await service.getSagaStatus('2');
      expect(result).toBeNull();
    });
  });

  describe('retryFailedSaga', () => {
    it('should retry a failed saga', async () => {
      const sagaId = '1';
      const existingSaga = {
        id: sagaId,
        name: 'createRouteWithStream',
        data: { routeData: {}, streamData: {} },
        status: 'failed',
        error: 'Previous error',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const retriedSaga = {
        ...existingSaga,
        status: 'completed',
        result: { route: { id: '1' }, stream: { id: '1' } },
        error: null,
      };

      mockSagaRepository.findOne.mockResolvedValue(existingSaga);
      mockSagaRepository.save.mockResolvedValue(retriedSaga);

      const result = await service.retryFailedSaga(sagaId);
      expect(result).toEqual(retriedSaga);
      expect(mockSagaRepository.findOne).toHaveBeenCalledWith({ where: { id: sagaId } });
      expect(mockSagaRepository.save).toHaveBeenCalledWith({
        ...existingSaga,
        status: 'running',
        error: null,
      });
    });

    it('should throw error if saga not found for retry', async () => {
      mockSagaRepository.findOne.mockResolvedValue(null);

      await expect(service.retryFailedSaga('2')).rejects.toThrow('Saga not found');
    });

    it('should throw error if saga is not in failed status', async () => {
      const existingSaga = {
        id: '1',
        name: 'createRouteWithStream',
        status: 'completed',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockSagaRepository.findOne.mockResolvedValue(existingSaga);

      await expect(service.retryFailedSaga('1')).rejects.toThrow('Saga is not in failed status');
    });
  });

  describe('listSagas', () => {
    it('should return a list of sagas', async () => {
      const sagas = [
        { id: '1', name: 'createRouteWithStream', status: 'completed' },
        { id: '2', name: 'updateRouteWithStream', status: 'running' },
      ];
      mockSagaRepository.find.mockResolvedValue(sagas);

      const result = await service.listSagas();
      expect(result).toEqual(sagas);
      expect(mockSagaRepository.find).toHaveBeenCalled();
    });
  });

  describe('getSagaHistory', () => {
    it('should return saga history for a specific saga name', async () => {
      const sagaName = 'createRouteWithStream';
      const history = [
        { id: '1', name: sagaName, status: 'completed', createdAt: new Date() },
        { id: '2', name: sagaName, status: 'failed', createdAt: new Date() },
      ];
      mockSagaRepository.find.mockResolvedValue(history);

      const result = await service.getSagaHistory(sagaName);
      expect(result).toEqual(history);
      expect(mockSagaRepository.find).toHaveBeenCalledWith({
        where: { name: sagaName },
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockSagaRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getSagaStatus('test-saga')).rejects.toThrow('Database error');
    });

    it('should handle saga creation errors gracefully', async () => {
      mockSagaRepository.create.mockRejectedValue(new Error('Saga creation failed'));

      await expect(service.executeSaga('test-saga', {})).rejects.toThrow('Saga creation failed');
    });

    it('should handle saga update errors gracefully', async () => {
      mockSagaRepository.findOne.mockRejectedValue(new Error('Saga update failed'));

      await expect(service.retryFailedSaga('test-saga')).rejects.toThrow('Saga update failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent saga operations', async () => {
      const sagaResult = { route: { id: '1' }, stream: { id: '1' } };
      const newSaga = {
        id: '1',
        name: 'createRouteWithStream',
        data: {},
        status: 'completed',
        result: sagaResult,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockSagaRepository.create.mockReturnValue(newSaga);
      mockSagaRepository.save.mockResolvedValue(newSaga);

      const operations = [
        service.executeSaga('createRouteWithStream', {}),
        service.executeSaga('createRouteWithStream', {}),
        service.executeSaga('createRouteWithStream', {}),
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(sagaResult);
      });
    });

    it('should handle large saga lists efficiently', async () => {
      const largeSagaList = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        name: `saga-${i}`,
        status: 'completed',
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      mockSagaRepository.find.mockResolvedValue(largeSagaList);

      const start = Date.now();
      const result = await service.listSagas();
      const duration = Date.now() - start;

      expect(result).toHaveLength(1000);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});