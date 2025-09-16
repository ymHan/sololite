import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, QueryRunner } from 'typeorm';
import { RouterScoreService } from './services/router-score.service';

describe('RouterScoreService', () => {
  let service: RouterScoreService;
  let mockDataSource: jest.Mocked<DataSource>;
  let mockQueryRunner: jest.Mocked<QueryRunner>;

  beforeEach(async () => {
    const mockCreateQueryRunner = jest.fn();
    mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      query: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
    } as any;

    mockDataSource = {
      createQueryRunner: mockCreateQueryRunner.mockReturnValue(mockQueryRunner),
      query: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RouterScoreService,
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<RouterScoreService>(RouterScoreService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('recalculateRouterScores', () => {
    it('should recalculate router scores successfully', async () => {
      mockQueryRunner.query.mockResolvedValue({ affected: 5 });
      mockDataSource.query.mockResolvedValue([{ count: 5 }]);

      await service.recalculateRouterScores();

      expect(mockDataSource.createQueryRunner).toHaveBeenCalled();
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE wowza_metric_latest ml'),
      );
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockDataSource.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT COUNT(*) as count'),
      );
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should handle database errors gracefully', async () => {
      const error = new Error('Database error');
      mockQueryRunner.query.mockRejectedValue(error);

      await expect(service.recalculateRouterScores()).rejects.toThrow('Database error');

      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });
});
