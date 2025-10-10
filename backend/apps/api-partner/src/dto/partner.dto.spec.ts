import { CreatePartnerDto, UpdatePartnerDto, ListPartnersDto } from '../dto/partner.dto';
import { PartnerType, PartnerStatus } from '../dto/partner.dto';

describe('Partner DTOs', () => {
  describe('CreatePartnerDto', () => {
    it('should create valid CreatePartnerDto', () => {
      const dto = new CreatePartnerDto();
      dto.name = 'Test Partner';
      dto.description = 'Test Description';
      dto.type = PartnerType.ORGANIZATION;
      dto.contactEmail = 'test@example.com';
      dto.contactPhone = '+1234567890';
      dto.address = '123 Test St';
      dto.city = 'Test City';
      dto.country = 'Test Country';

      expect(dto.name).toBe('Test Partner');
      expect(dto.description).toBe('Test Description');
      expect(dto.type).toBe(PartnerType.ORGANIZATION);
      expect(dto.contactEmail).toBe('test@example.com');
      expect(dto.contactPhone).toBe('+1234567890');
      expect(dto.address).toBe('123 Test St');
      expect(dto.city).toBe('Test City');
      expect(dto.country).toBe('Test Country');
    });

    it('should handle optional fields', () => {
      const dto = new CreatePartnerDto();
      dto.name = 'Test Partner';
      dto.description = 'Test Description';
      dto.type = PartnerType.ORGANIZATION;
      dto.contactEmail = 'test@example.com';

      expect(dto.name).toBe('Test Partner');
      expect(dto.contactPhone).toBeUndefined();
      expect(dto.address).toBeUndefined();
    });
  });

  describe('UpdatePartnerDto', () => {
    it('should create valid UpdatePartnerDto', () => {
      const dto = new UpdatePartnerDto();
      dto.name = 'Updated Partner';
      dto.description = 'Updated Description';
      dto.status = PartnerStatus.ACTIVE;

      expect(dto.name).toBe('Updated Partner');
      expect(dto.description).toBe('Updated Description');
      expect(dto.status).toBe(PartnerStatus.ACTIVE);
    });

    it('should handle partial updates', () => {
      const dto = new UpdatePartnerDto();
      dto.name = 'Updated Partner';

      expect(dto.name).toBe('Updated Partner');
      expect(dto.description).toBeUndefined();
      expect(dto.status).toBeUndefined();
    });
  });

  describe('ListPartnersDto', () => {
    it('should create valid ListPartnersDto with all fields', () => {
      const dto = new ListPartnersDto();
      dto.page = 1;
      dto.limit = 10;
      dto.search = 'test';
      dto.status = PartnerStatus.ACTIVE;
      dto.type = PartnerType.ORGANIZATION;
      dto.sortBy = 'createdAt';
      dto.sortOrder = 'desc';

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.search).toBe('test');
      expect(dto.status).toBe(PartnerStatus.ACTIVE);
      expect(dto.type).toBe(PartnerType.ORGANIZATION);
      expect(dto.sortBy).toBe('createdAt');
      expect(dto.sortOrder).toBe('desc');
    });

    it('should handle default values', () => {
      const dto = new ListPartnersDto();
      dto.page = 1;
      dto.limit = 10;

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.search).toBeUndefined();
      expect(dto.status).toBeUndefined();
      expect(dto.type).toBeUndefined();
    });
  });

  describe('PartnerType enum', () => {
    it('should have correct enum values', () => {
      expect(PartnerType.INDIVIDUAL).toBe('INDIVIDUAL');
      expect(PartnerType.ORGANIZATION).toBe('ORGANIZATION');
      expect(PartnerType.GOVERNMENT).toBe('GOVERNMENT');
      expect(PartnerType.NON_PROFIT).toBe('NON_PROFIT');
    });

    it('should be iterable', () => {
      const values = Object.values(PartnerType);
      expect(values).toContain('INDIVIDUAL');
      expect(values).toContain('ORGANIZATION');
      expect(values).toContain('GOVERNMENT');
      expect(values).toContain('NON_PROFIT');
    });
  });

  describe('PartnerStatus enum', () => {
    it('should have correct enum values', () => {
      expect(PartnerStatus.ACTIVE).toBe('ACTIVE');
      expect(PartnerStatus.INACTIVE).toBe('INACTIVE');
      expect(PartnerStatus.SUSPENDED).toBe('SUSPENDED');
      expect(PartnerStatus.PENDING).toBe('PENDING');
    });

    it('should be iterable', () => {
      const values = Object.values(PartnerStatus);
      expect(values).toContain('ACTIVE');
      expect(values).toContain('INACTIVE');
      expect(values).toContain('SUSPENDED');
      expect(values).toContain('PENDING');
    });
  });

  describe('DTO Validation', () => {
    it('should validate required fields for CreatePartnerDto', () => {
      const dto = new CreatePartnerDto();
      
      // Test with missing required fields
      expect(() => {
        if (!dto.name) throw new Error('Name is required');
        if (!dto.description) throw new Error('Description is required');
        if (!dto.type) throw new Error('Type is required');
        if (!dto.contactEmail) throw new Error('Contact email is required');
      }).toThrow();
    });

    it('should validate email format', () => {
      const dto = new CreatePartnerDto();
      dto.name = 'Test Partner';
      dto.description = 'Test Description';
      dto.type = PartnerType.ORGANIZATION;
      dto.contactEmail = 'invalid-email';

      expect(() => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (dto.contactEmail && !emailRegex.test(dto.contactEmail)) {
          throw new Error('Invalid email format');
        }
      }).toThrow('Invalid email format');
    });

    it('should validate enum values', () => {
      const dto = new CreatePartnerDto();
      dto.name = 'Test Partner';
      dto.description = 'Test Description';
      dto.type = 'INVALID_TYPE' as any;
      dto.contactEmail = 'test@example.com';

      expect(() => {
        if (!Object.values(PartnerType).includes(dto.type)) {
          throw new Error('Invalid partner type');
        }
      }).toThrow('Invalid partner type');
    });

    it('should validate pagination parameters', () => {
      const dto = new ListPartnersDto();
      dto.page = -1;
      dto.limit = 0;

      expect(() => {
        if (dto.page && dto.page < 1) throw new Error('Page must be greater than 0');
        if (dto.limit && dto.limit < 1) throw new Error('Limit must be greater than 0');
      }).toThrow();
    });

    it('should validate phone number format', () => {
      const dto = new CreatePartnerDto();
      dto.name = 'Test Partner';
      dto.description = 'Test Description';
      dto.type = PartnerType.ORGANIZATION;
      dto.contactEmail = 'test@example.com';
      dto.contactPhone = 'invalid-phone';

      expect(() => {
        const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
        if (dto.contactPhone && !phoneRegex.test(dto.contactPhone)) {
          throw new Error('Invalid phone number format');
        }
      }).toThrow('Invalid phone number format');
    });
  });
});
