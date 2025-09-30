import { Test, TestingModule } from '@nestjs/testing';
import { StreamService } from '../services/stream.service';
import { CreateStreamDto, UpdateStreamDto } from '../dto/stream.dto';

describe('StreamService', () => {
  let service: StreamService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [StreamService],
    }).compile();

    service = module.get<StreamService>(StreamService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createStream', () => {
    it('should create a new stream', async () => {
      const createStreamDto: CreateStreamDto = {
        name: 'Test Stream',
        description: 'Test Description',
        cameraId: 'camera-1',
        type: 'live',
        streamUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        autoStart: false,
        recording: false,
        settings: {},
        tags: ['test'],
      };

      const result = await service.createStream(createStreamDto);

      expect(result).toBeDefined();
      expect(result.name).toBe(createStreamDto.name);
      expect(result.cameraId).toBe(createStreamDto.cameraId);
      expect(result.type).toBe(createStreamDto.type);
    });
  });

  describe('getStream', () => {
    it('should return a stream by id', async () => {
      // First create a stream
      const createStreamDto: CreateStreamDto = {
        name: 'Test Stream',
        cameraId: 'camera-1',
        type: 'live',
        streamUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        autoStart: false,
        recording: false,
      };

      const createdStream = await service.createStream(createStreamDto);
      const result = await service.getStream(createdStream.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(createdStream.id);
      expect(result.name).toBe(createStreamDto.name);
    });

    it('should throw NotFoundException when stream not found', async () => {
      await expect(service.getStream('non-existent-id')).rejects.toThrow();
    });
  });

  describe('listStreams', () => {
    it('should return paginated streams', async () => {
      // Create some test streams
      const createStreamDto: CreateStreamDto = {
        name: 'Test Stream',
        cameraId: 'camera-1',
        type: 'live',
        streamUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        autoStart: false,
        recording: false,
      };

      await service.createStream(createStreamDto);

      const result = await service.listStreams({ page: 1, limit: 10 });

      expect(result).toBeDefined();
      expect(result.streams).toBeDefined();
      expect(Array.isArray(result.streams)).toBe(true);
      expect(result.pagination).toBeDefined();
      expect(result.pagination.total).toBeGreaterThanOrEqual(1);
    });
  });

  describe('updateStream', () => {
    it('should update an existing stream', async () => {
      const createStreamDto: CreateStreamDto = {
        name: 'Original Stream',
        cameraId: 'camera-1',
        type: 'live',
        streamUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        autoStart: false,
        recording: false,
      };

      const createdStream = await service.createStream(createStreamDto);
      const updateStreamDto: UpdateStreamDto = {
        name: 'Updated Stream',
        bitrate: 3000,
      };

      const result = await service.updateStream(createdStream.id, updateStreamDto);

      expect(result).toBeDefined();
      expect(result.name).toBe(updateStreamDto.name);
      expect(result.bitrate).toBe(updateStreamDto.bitrate);
    });

    it('should throw NotFoundException when stream not found', async () => {
      const updateStreamDto: UpdateStreamDto = {
        name: 'Updated Stream',
      };

      await expect(service.updateStream('non-existent-id', updateStreamDto)).rejects.toThrow();
    });
  });

  describe('deleteStream', () => {
    it('should delete a stream', async () => {
      const createStreamDto: CreateStreamDto = {
        name: 'Test Stream',
        cameraId: 'camera-1',
        type: 'live',
        streamUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        autoStart: false,
        recording: false,
      };

      const createdStream = await service.createStream(createStreamDto);
      await service.deleteStream(createdStream.id);

      await expect(service.getStream(createdStream.id)).rejects.toThrow();
    });
  });

  describe('stream metrics', () => {
    it('should get stream metrics', async () => {
      const createStreamDto: CreateStreamDto = {
        name: 'Test Stream',
        cameraId: 'camera-1',
        type: 'live',
        streamUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        autoStart: false,
        recording: false,
      };

      const createdStream = await service.createStream(createStreamDto);
      const result = await service.getStreamMetrics(createdStream.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(createdStream.id);
    });
  });
});