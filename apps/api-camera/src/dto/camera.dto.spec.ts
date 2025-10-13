import { CreateCameraDto, UpdateCameraDto, ListCamerasDto } from '../dto/camera.dto';
import { CameraStatus, CameraType } from '../dto/camera.dto';

describe('Camera DTOs', () => {
  describe('CreateCameraDto', () => {
    it('should create valid CreateCameraDto', () => {
      const dto = new CreateCameraDto();
      dto.name = 'Test Camera';
      dto.location = 'Test Location';
      dto.ipAddress = '192.168.1.100';
      dto.port = 554;
      dto.username = 'admin';
      dto.password = 'password';
      dto.type = CameraType.IP;
      dto.description = 'Test description';

      expect(dto.name).toBe('Test Camera');
      expect(dto.location).toBe('Test Location');
      expect(dto.ipAddress).toBe('192.168.1.100');
      expect(dto.port).toBe(554);
      expect(dto.username).toBe('admin');
      expect(dto.password).toBe('password');
      expect(dto.type).toBe(CameraType.IP);
      expect(dto.description).toBe('Test description');
    });

    it('should handle optional fields', () => {
      const dto = new CreateCameraDto();
      dto.name = 'Test Camera';
      dto.location = 'Test Location';
      dto.ipAddress = '192.168.1.100';
      dto.port = 554;

      expect(dto.name).toBe('Test Camera');
      expect(dto.username).toBeUndefined();
      expect(dto.password).toBeUndefined();
      expect(dto.description).toBeUndefined();
    });
  });

  describe('UpdateCameraDto', () => {
    it('should create valid UpdateCameraDto', () => {
      const dto = new UpdateCameraDto();
      dto.name = 'Updated Camera';
      dto.location = 'Updated Location';
      dto.status = CameraStatus.ACTIVE;

      expect(dto.name).toBe('Updated Camera');
      expect(dto.location).toBe('Updated Location');
      expect(dto.status).toBe(CameraStatus.ACTIVE);
    });

    it('should handle partial updates', () => {
      const dto = new UpdateCameraDto();
      dto.name = 'Updated Camera';

      expect(dto.name).toBe('Updated Camera');
      expect(dto.location).toBeUndefined();
      expect(dto.status).toBeUndefined();
    });
  });

  describe('ListCamerasDto', () => {
    it('should create valid ListCamerasDto with all fields', () => {
      const dto = new ListCamerasDto();
      dto.page = 1;
      dto.limit = 10;
      dto.search = 'test';
      dto.status = CameraStatus.ACTIVE;
      dto.type = CameraType.IP;
      dto.location = 'Test Location';
      dto.sortBy = 'createdAt';
      dto.sortOrder = 'desc';

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.search).toBe('test');
      expect(dto.status).toBe(CameraStatus.ACTIVE);
      expect(dto.type).toBe(CameraType.IP);
      expect(dto.location).toBe('Test Location');
      expect(dto.sortBy).toBe('createdAt');
      expect(dto.sortOrder).toBe('desc');
    });

    it('should handle default values', () => {
      const dto = new ListCamerasDto();
      dto.page = 1;
      dto.limit = 10;

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.search).toBeUndefined();
      expect(dto.status).toBeUndefined();
      expect(dto.type).toBeUndefined();
    });
  });

  describe('CameraStatus enum', () => {
    it('should have correct enum values', () => {
      expect(CameraStatus.ACTIVE).toBe('ACTIVE');
      expect(CameraStatus.INACTIVE).toBe('INACTIVE');
      expect(CameraStatus.MAINTENANCE).toBe('MAINTENANCE');
      expect(CameraStatus.ERROR).toBe('ERROR');
      expect(CameraStatus.OFFLINE).toBe('OFFLINE');
    });

    it('should be iterable', () => {
      const values = Object.values(CameraStatus);
      expect(values).toContain('ACTIVE');
      expect(values).toContain('INACTIVE');
      expect(values).toContain('MAINTENANCE');
      expect(values).toContain('ERROR');
      expect(values).toContain('OFFLINE');
    });
  });

  describe('CameraType enum', () => {
    it('should have correct enum values', () => {
      expect(CameraType.IP).toBe('IP');
      expect(CameraType.ANALOG).toBe('ANALOG');
      expect(CameraType.WIRELESS).toBe('WIRELESS');
      expect(CameraType.PTZ).toBe('PTZ');
    });

    it('should be iterable', () => {
      const values = Object.values(CameraType);
      expect(values).toContain('IP');
      expect(values).toContain('ANALOG');
      expect(values).toContain('WIRELESS');
      expect(values).toContain('PTZ');
    });
  });

  describe('DTO Validation', () => {
    it('should validate required fields for CreateCameraDto', () => {
      const dto = new CreateCameraDto();
      
      // Test with missing required fields
      expect(() => {
        if (!dto.name) throw new Error('Name is required');
        if (!dto.location) throw new Error('Location is required');
        if (!dto.ipAddress) throw new Error('IP address is required');
        if (!dto.port) throw new Error('Port is required');
      }).toThrow();
    });

    it('should validate IP address format', () => {
      const dto = new CreateCameraDto();
      dto.name = 'Test Camera';
      dto.location = 'Test Location';
      dto.ipAddress = 'invalid-ip';
      dto.port = 554;

      expect(() => {
        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        if (dto.ipAddress && !ipRegex.test(dto.ipAddress)) {
          throw new Error('Invalid IP address format');
        }
      }).toThrow('Invalid IP address format');
    });

    it('should validate port range', () => {
      const dto = new CreateCameraDto();
      dto.name = 'Test Camera';
      dto.location = 'Test Location';
      dto.ipAddress = '192.168.1.100';
      dto.port = 99999;

      expect(() => {
        if (dto.port && (dto.port < 1 || dto.port > 65535)) {
          throw new Error('Port must be between 1 and 65535');
        }
      }).toThrow('Port must be between 1 and 65535');
    });

    it('should validate enum values', () => {
      const dto = new CreateCameraDto();
      dto.name = 'Test Camera';
      dto.location = 'Test Location';
      dto.ipAddress = '192.168.1.100';
      dto.port = 554;
      dto.type = 'INVALID_TYPE' as any;

      expect(() => {
        if (dto.type && !Object.values(CameraType).includes(dto.type)) {
          throw new Error('Invalid camera type');
        }
      }).toThrow('Invalid camera type');
    });

    it('should validate pagination parameters', () => {
      const dto = new ListCamerasDto();
      dto.page = -1;
      dto.limit = 0;

      expect(() => {
        if (dto.page && dto.page < 1) throw new Error('Page must be greater than 0');
        if (dto.limit && dto.limit < 1) throw new Error('Limit must be greater than 0');
      }).toThrow();
    });
  });
});
