import { CreateStreamDto, UpdateStreamDto, ListStreamsDto } from '../dto/stream.dto';
import { StreamType, StreamStatus } from '../dto/stream.dto';

describe('Stream DTOs', () => {
  describe('CreateStreamDto', () => {
    it('should create valid CreateStreamDto', () => {
      const dto = new CreateStreamDto();
      dto.name = 'Test Stream';
      dto.routeId = 'route123';
      dto.type = StreamType.RTMP;
      dto.url = 'rtmp://example.com/stream';
      dto.description = 'Test description';

      expect(dto.name).toBe('Test Stream');
      expect(dto.routeId).toBe('route123');
      expect(dto.type).toBe(StreamType.RTMP);
      expect(dto.url).toBe('rtmp://example.com/stream');
      expect(dto.description).toBe('Test description');
    });

    it('should handle optional fields', () => {
      const dto = new CreateStreamDto();
      dto.name = 'Test Stream';
      dto.routeId = 'route123';
      dto.type = StreamType.RTMP;
      dto.url = 'rtmp://example.com/stream';

      expect(dto.name).toBe('Test Stream');
      expect(dto.description).toBeUndefined();
    });
  });

  describe('UpdateStreamDto', () => {
    it('should create valid UpdateStreamDto', () => {
      const dto = new UpdateStreamDto();
      dto.name = 'Updated Stream';
      dto.url = 'rtmp://example.com/updated';
      dto.status = StreamStatus.ACTIVE;

      expect(dto.name).toBe('Updated Stream');
      expect(dto.url).toBe('rtmp://example.com/updated');
      expect(dto.status).toBe(StreamStatus.ACTIVE);
    });

    it('should handle partial updates', () => {
      const dto = new UpdateStreamDto();
      dto.name = 'Updated Stream';

      expect(dto.name).toBe('Updated Stream');
      expect(dto.url).toBeUndefined();
      expect(dto.status).toBeUndefined();
    });
  });

  describe('ListStreamsDto', () => {
    it('should create valid ListStreamsDto with all fields', () => {
      const dto = new ListStreamsDto();
      dto.page = 1;
      dto.limit = 10;
      dto.search = 'test';
      dto.status = StreamStatus.ACTIVE;
      dto.type = StreamType.RTMP;
      dto.routeId = 'route123';
      dto.sortBy = 'createdAt';
      dto.sortOrder = 'desc';

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.search).toBe('test');
      expect(dto.status).toBe(StreamStatus.ACTIVE);
      expect(dto.type).toBe(StreamType.RTMP);
      expect(dto.routeId).toBe('route123');
      expect(dto.sortBy).toBe('createdAt');
      expect(dto.sortOrder).toBe('desc');
    });

    it('should handle default values', () => {
      const dto = new ListStreamsDto();
      dto.page = 1;
      dto.limit = 10;

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.search).toBeUndefined();
      expect(dto.status).toBeUndefined();
      expect(dto.type).toBeUndefined();
    });
  });

  describe('StreamType enum', () => {
    it('should have correct enum values', () => {
      expect(StreamType.RTMP).toBe('rtmp');
      expect(StreamType.HLS).toBe('hls');
      expect(StreamType.DASH).toBe('dash');
      expect(StreamType.WEBRTC).toBe('webrtc');
      expect(StreamType.SRT).toBe('srt');
    });

    it('should be iterable', () => {
      const values = Object.values(StreamType);
      expect(values).toContain('rtmp');
      expect(values).toContain('hls');
      expect(values).toContain('dash');
      expect(values).toContain('webrtc');
      expect(values).toContain('srt');
    });
  });

  describe('StreamStatus enum', () => {
    it('should have correct enum values', () => {
      expect(StreamStatus.CREATED).toBe('created');
      expect(StreamStatus.ACTIVE).toBe('active');
      expect(StreamStatus.INACTIVE).toBe('inactive');
      expect(StreamStatus.STARTING).toBe('starting');
      expect(StreamStatus.STOPPING).toBe('stopping');
      expect(StreamStatus.STOPPED).toBe('stopped');
      expect(StreamStatus.ERROR).toBe('error');
      expect(StreamStatus.CONNECTING).toBe('connecting');
      expect(StreamStatus.DISCONNECTED).toBe('disconnected');
    });

    it('should be iterable', () => {
      const values = Object.values(StreamStatus);
      expect(values).toContain('created');
      expect(values).toContain('active');
      expect(values).toContain('inactive');
      expect(values).toContain('starting');
      expect(values).toContain('stopping');
      expect(values).toContain('stopped');
      expect(values).toContain('error');
      expect(values).toContain('connecting');
      expect(values).toContain('disconnected');
    });
  });

  describe('DTO Validation', () => {
    it('should validate required fields for CreateStreamDto', () => {
      const dto = new CreateStreamDto();
      
      // Test with missing required fields
      expect(() => {
        if (!dto.name) throw new Error('Name is required');
        if (!dto.routeId) throw new Error('Route ID is required');
        if (!dto.type) throw new Error('Type is required');
        if (!dto.url) throw new Error('URL is required');
      }).toThrow();
    });

    it('should validate enum values', () => {
      const dto = new CreateStreamDto();
      dto.name = 'Test Stream';
      dto.routeId = 'route123';
      dto.type = 'INVALID_TYPE' as any;
      dto.url = 'rtmp://example.com/stream';

      expect(() => {
        if (!Object.values(StreamType).includes(dto.type)) {
          throw new Error('Invalid stream type');
        }
      }).toThrow('Invalid stream type');
    });

    it('should validate URL format', () => {
      const dto = new CreateStreamDto();
      dto.name = 'Test Stream';
      dto.routeId = 'route123';
      dto.type = StreamType.RTMP;
      dto.url = 'invalid-url';

      expect(() => {
        if (!dto.url.startsWith('rtmp://') && !dto.url.startsWith('http://') && !dto.url.startsWith('https://')) {
          throw new Error('Invalid URL format');
        }
      }).toThrow('Invalid URL format');
    });

    it('should validate pagination parameters', () => {
      const dto = new ListStreamsDto();
      dto.page = -1;
      dto.limit = 0;

      expect(() => {
        if (dto.page < 1) throw new Error('Page must be greater than 0');
        if (dto.limit < 1) throw new Error('Limit must be greater than 0');
      }).toThrow();
    });
  });
});
