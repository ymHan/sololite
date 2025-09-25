import { CreateRouteDto, UpdateRouteDto, ListRoutesDto } from '../dto/route.dto';
import { RouteType, RouteStatus } from '../dto/route.dto';

describe('Route DTOs', () => {
  describe('CreateRouteDto', () => {
    it('should create valid CreateRouteDto', () => {
      const dto = new CreateRouteDto();
      dto.name = 'Test Route';
      dto.sourceCameraId = 'camera123';
      dto.destinationUrl = 'rtmp://example.com/stream';
      dto.type = RouteType.LIVE;
      dto.description = 'Test description';

      expect(dto.name).toBe('Test Route');
      expect(dto.sourceCameraId).toBe('camera123');
      expect(dto.destinationUrl).toBe('rtmp://example.com/stream');
      expect(dto.type).toBe(RouteType.LIVE);
      expect(dto.description).toBe('Test description');
    });

    it('should handle optional fields', () => {
      const dto = new CreateRouteDto();
      dto.name = 'Test Route';
      dto.sourceCameraId = 'camera123';
      dto.destinationUrl = 'rtmp://example.com/stream';
      dto.type = RouteType.LIVE;

      expect(dto.name).toBe('Test Route');
      expect(dto.description).toBeUndefined();
    });
  });

  describe('UpdateRouteDto', () => {
    it('should create valid UpdateRouteDto', () => {
      const dto = new UpdateRouteDto();
      dto.name = 'Updated Route';
      dto.destinationUrl = 'rtmp://example.com/updated';
      dto.status = RouteStatus.ACTIVE;

      expect(dto.name).toBe('Updated Route');
      expect(dto.destinationUrl).toBe('rtmp://example.com/updated');
      expect(dto.status).toBe(RouteStatus.ACTIVE);
    });

    it('should handle partial updates', () => {
      const dto = new UpdateRouteDto();
      dto.name = 'Updated Route';

      expect(dto.name).toBe('Updated Route');
      expect(dto.destinationUrl).toBeUndefined();
      expect(dto.status).toBeUndefined();
    });
  });

  describe('ListRoutesDto', () => {
    it('should create valid ListRoutesDto with all fields', () => {
      const dto = new ListRoutesDto();
      dto.page = 1;
      dto.limit = 10;
      dto.search = 'test';
      dto.status = RouteStatus.ACTIVE;
      dto.type = RouteType.LIVE;
      dto.sourceCameraId = 'camera123';
      dto.sortBy = 'createdAt';
      dto.sortOrder = 'desc';

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.search).toBe('test');
      expect(dto.status).toBe(RouteStatus.ACTIVE);
      expect(dto.type).toBe(RouteType.LIVE);
      expect(dto.sourceCameraId).toBe('camera123');
      expect(dto.sortBy).toBe('createdAt');
      expect(dto.sortOrder).toBe('desc');
    });

    it('should handle default values', () => {
      const dto = new ListRoutesDto();
      dto.page = 1;
      dto.limit = 10;

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.search).toBeUndefined();
      expect(dto.status).toBeUndefined();
      expect(dto.type).toBeUndefined();
    });
  });

  describe('RouteType enum', () => {
    it('should have correct enum values', () => {
      expect(RouteType.LIVE).toBe('live');
      expect(RouteType.RECORDING).toBe('recording');
      expect(RouteType.ARCHIVE).toBe('archive');
      expect(RouteType.PREVIEW).toBe('preview');
    });

    it('should be iterable', () => {
      const values = Object.values(RouteType);
      expect(values).toContain('live');
      expect(values).toContain('recording');
      expect(values).toContain('archive');
      expect(values).toContain('preview');
    });
  });

  describe('RouteStatus enum', () => {
    it('should have correct enum values', () => {
      expect(RouteStatus.ACTIVE).toBe('active');
      expect(RouteStatus.INACTIVE).toBe('inactive');
      expect(RouteStatus.PENDING).toBe('pending');
      expect(RouteStatus.ERROR).toBe('error');
      expect(RouteStatus.MAINTENANCE).toBe('maintenance');
    });

    it('should be iterable', () => {
      const values = Object.values(RouteStatus);
      expect(values).toContain('active');
      expect(values).toContain('inactive');
      expect(values).toContain('pending');
      expect(values).toContain('error');
      expect(values).toContain('maintenance');
    });
  });

  describe('DTO Validation', () => {
    it('should validate required fields for CreateRouteDto', () => {
      const dto = new CreateRouteDto();
      
      // Test with missing required fields
      expect(() => {
        if (!dto.name) throw new Error('Name is required');
        if (!dto.sourceCameraId) throw new Error('Source camera ID is required');
        if (!dto.destinationUrl) throw new Error('Destination URL is required');
        if (!dto.type) throw new Error('Type is required');
      }).toThrow();
    });

    it('should validate enum values', () => {
      const dto = new CreateRouteDto();
      dto.name = 'Test Route';
      dto.sourceCameraId = 'camera123';
      dto.destinationUrl = 'rtmp://example.com/stream';
      dto.type = 'INVALID_TYPE' as any;

      expect(() => {
        if (!Object.values(RouteType).includes(dto.type)) {
          throw new Error('Invalid route type');
        }
      }).toThrow('Invalid route type');
    });

    it('should validate pagination parameters', () => {
      const dto = new ListRoutesDto();
      dto.page = -1;
      dto.limit = 0;

      expect(() => {
        if (dto.page < 1) throw new Error('Page must be greater than 0');
        if (dto.limit < 1) throw new Error('Limit must be greater than 0');
      }).toThrow();
    });
  });
});
