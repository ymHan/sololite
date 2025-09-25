import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StreamService } from '../services/stream.service';
import { Stream } from '@libs/entities/media-router-service/stream.entity';
import { CreateStreamDto, UpdateStreamDto } from '../dto/stream.dto';

describe('StreamService - Database Tests', () => {
  let service: StreamService;
  let streamRepository: Repository<Stream>;

  const mockStreamRepository = {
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
        StreamService,
        {
          provide: getRepositoryToken(Stream),
          useValue: mockStreamRepository,
        },
      ],
    }).compile();

    service = module.get<StreamService>(StreamService);
    streamRepository = module.get<Repository<Stream>>(getRepositoryToken(Stream));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createStream', () => {
    it('should create and save a stream', async () => {
      const createStreamDto: CreateStreamDto = {
        name: 'Test Stream',
        routeId: 'route1',
        type: 'RTMP',
        status: 'CREATED',
      };
      const newStream = {
        id: '1',
        ...createStreamDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStreamRepository.create.mockReturnValue(newStream);
      mockStreamRepository.save.mockResolvedValue(newStream);

      const result = await service.createStream(createStreamDto);
      expect(result).toEqual(newStream);
      expect(mockStreamRepository.create).toHaveBeenCalledWith(createStreamDto);
      expect(mockStreamRepository.save).toHaveBeenCalledWith(newStream);
    });
  });

  describe('getStream', () => {
    it('should return a stream if found', async () => {
      const stream = { id: '1', name: 'Test Stream' };
      mockStreamRepository.findOne.mockResolvedValue(stream);

      const result = await service.getStream('1');
      expect(result).toEqual(stream);
      expect(mockStreamRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
    });

    it('should return null if stream not found', async () => {
      mockStreamRepository.findOne.mockResolvedValue(null);

      const result = await service.getStream('2');
      expect(result).toBeNull();
    });
  });

  describe('listStreams', () => {
    it('should return a list of streams and total count', async () => {
      const streams = [{ id: '1', name: 'Test Stream' }];
      mockStreamRepository.find.mockResolvedValue(streams);
      mockStreamRepository.count.mockResolvedValue(1);

      const result = await service.listStreams({});
      expect(result.streams).toEqual(streams);
      expect(result.total).toBe(1);
      expect(mockStreamRepository.find).toHaveBeenCalled();
      expect(mockStreamRepository.count).toHaveBeenCalled();
    });
  });

  describe('updateStream', () => {
    it('should update a stream', async () => {
      const updateStreamDto: UpdateStreamDto = { name: 'Updated Stream' };
      const existingStream = {
        id: '1',
        name: 'Test Stream',
        save: jest.fn().mockResolvedValue(true),
      };
      const updatedStream = { ...existingStream, name: 'Updated Stream' };

      mockStreamRepository.findOne.mockResolvedValue(existingStream);
      mockStreamRepository.save.mockResolvedValue(updatedStream);

      const result = await service.updateStream('1', updateStreamDto);
      expect(result).toEqual(updatedStream);
      expect(mockStreamRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
      expect(mockStreamRepository.save).toHaveBeenCalledWith({ ...existingStream, ...updateStreamDto });
    });

    it('should return null if stream not found for update', async () => {
      mockStreamRepository.findOne.mockResolvedValue(null);

      const result = await service.updateStream('2', { name: 'Updated Stream' });
      expect(result).toBeNull();
    });
  });

  describe('deleteStream', () => {
    it('should soft delete a stream', async () => {
      mockStreamRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.deleteStream('1');
      expect(mockStreamRepository.softDelete).toHaveBeenCalledWith('1');
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockStreamRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getStream('test-stream')).rejects.toThrow('Database error');
    });

    it('should handle stream creation errors gracefully', async () => {
      mockStreamRepository.create.mockRejectedValue(new Error('Stream creation failed'));

      await expect(service.createStream({ name: 'test', routeId: 'route1', type: 'RTMP', status: 'CREATED' })).rejects.toThrow('Stream creation failed');
    });

    it('should handle stream update errors gracefully', async () => {
      mockStreamRepository.findOne.mockRejectedValue(new Error('Stream update failed'));

      await expect(service.updateStream('test-stream', { name: 'Updated' })).rejects.toThrow('Stream update failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent stream operations', async () => {
      const stream = { id: '1', name: 'Test Stream' };
      mockStreamRepository.findOne.mockResolvedValue(stream);

      const operations = [
        service.getStream('1'),
        service.getStream('1'),
        service.getStream('1'),
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(stream);
      });
    });

    it('should handle large stream lists efficiently', async () => {
      const largeStreamList = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        name: `stream-${i}`,
        routeId: `route${i}`,
      }));
      mockStreamRepository.find.mockResolvedValue(largeStreamList);
      mockStreamRepository.count.mockResolvedValue(1000);

      const start = Date.now();
      const result = await service.listStreams({});
      const duration = Date.now() - start;

      expect(result.streams).toHaveLength(1000);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});