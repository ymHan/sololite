import { Test, TestingModule } from '@nestjs/testing';
import { StreamController } from '../controllers/stream.controller';
import { StreamService } from '../services/stream.service';

describe('StreamController', () => {
  let controller: StreamController;
  let service: StreamService;

  const mockStreamService = {
    createStream: jest.fn(),
    getStream: jest.fn(),
    listStreams: jest.fn(),
    updateStream: jest.fn(),
    deleteStream: jest.fn(),
    startStream: jest.fn(),
    stopStream: jest.fn(),
    getStreamStatus: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StreamController],
      providers: [
        {
          provide: StreamService,
          useValue: mockStreamService,
        },
      ],
    }).compile();

    controller = module.get<StreamController>(StreamController);
    service = module.get<StreamService>(StreamService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createStream', () => {
    it('should create a new stream', async () => {
      const createStreamDto = {
        name: 'Test Stream',
        routeId: 'route123',
        type: 'RTMP',
        url: 'rtmp://example.com/stream',
      };

      const expectedResponse = {
        id: 'stream123',
        ...createStreamDto,
        status: 'CREATED',
        createdAt: new Date(),
      };

      mockStreamService.createStream.mockResolvedValue(expectedResponse);

      const result = await controller.createStream(createStreamDto);

      expect(result).toEqual(expectedResponse);
      expect(mockStreamService.createStream).toHaveBeenCalledWith(createStreamDto);
    });
  });

  describe('getStream', () => {
    it('should return stream by id', async () => {
      const streamId = 'stream123';
      const expectedResponse = {
        id: streamId,
        name: 'Test Stream',
        status: 'ACTIVE',
        type: 'RTMP',
      };

      mockStreamService.getStream.mockResolvedValue(expectedResponse);

      const result = await controller.getStream(streamId);

      expect(result).toEqual(expectedResponse);
      expect(mockStreamService.getStream).toHaveBeenCalledWith(streamId);
    });
  });

  describe('listStreams', () => {
    it('should return paginated list of streams', async () => {
      const listStreamsDto = { routeId: 'route123', page: 1, limit: 10 };
      const expectedResponse = {
        streams: [
          { id: 'stream1', name: 'Stream 1', status: 'ACTIVE' },
          { id: 'stream2', name: 'Stream 2', status: 'ACTIVE' },
        ],
        total: 2,
      };

      mockStreamService.listStreams.mockResolvedValue(expectedResponse);

      const result = await controller.listStreams(listStreamsDto);

      expect(result).toEqual(expectedResponse);
      expect(mockStreamService.listStreams).toHaveBeenCalledWith(listStreamsDto);
    });
  });

  describe('updateStream', () => {
    it('should update stream', async () => {
      const streamId = 'stream123';
      const updateStreamDto = {
        name: 'Updated Stream',
        url: 'rtmp://example.com/updated',
      };

      const expectedResponse = {
        id: streamId,
        ...updateStreamDto,
        status: 'ACTIVE',
        updatedAt: new Date(),
      };

      mockStreamService.updateStream.mockResolvedValue(expectedResponse);

      const result = await controller.updateStream(streamId, updateStreamDto);

      expect(result).toEqual(expectedResponse);
      expect(mockStreamService.updateStream).toHaveBeenCalledWith(streamId, updateStreamDto);
    });
  });

  describe('deleteStream', () => {
    it('should delete stream', async () => {
      const streamId = 'stream123';
      const expectedResponse = { message: 'Stream deleted successfully' };

      mockStreamService.deleteStream.mockResolvedValue(expectedResponse);

      const result = await controller.deleteStream(streamId);

      expect(result).toEqual(expectedResponse);
      expect(mockStreamService.deleteStream).toHaveBeenCalledWith(streamId);
    });
  });

  describe('startStream', () => {
    it('should start stream', async () => {
      const streamId = 'stream123';
      const expectedResponse = { message: 'Stream started successfully' };

      mockStreamService.startStream.mockResolvedValue(expectedResponse);

      const result = await controller.startStream(streamId);

      expect(result).toEqual(expectedResponse);
      expect(mockStreamService.startStream).toHaveBeenCalledWith(streamId);
    });
  });

  describe('stopStream', () => {
    it('should stop stream', async () => {
      const streamId = 'stream123';
      const expectedResponse = { message: 'Stream stopped successfully' };

      mockStreamService.stopStream.mockResolvedValue(expectedResponse);

      const result = await controller.stopStream(streamId);

      expect(result).toEqual(expectedResponse);
      expect(mockStreamService.stopStream).toHaveBeenCalledWith(streamId);
    });
  });

  describe('getStreamStatus', () => {
    it('should return stream status', async () => {
      const streamId = 'stream123';
      const expectedResponse = {
        id: streamId,
        status: 'ACTIVE',
        health: 'healthy',
        lastChecked: new Date(),
      };

      mockStreamService.getStreamStatus.mockResolvedValue(expectedResponse);

      const result = await controller.getStreamStatus(streamId);

      expect(result).toEqual(expectedResponse);
      expect(mockStreamService.getStreamStatus).toHaveBeenCalledWith(streamId);
    });
  });
});
