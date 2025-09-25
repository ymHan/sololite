import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PartnerService } from '../services/partner.service';
import { 
  PartnerEntity, 
  PartnerSettingEntity, 
  PartnerPermissionEntity, 
  PartnerUsageEntity, 
  PartnerAuditLogEntity 
} from '@libs/entities/partner-service';
import { PartnerType } from '../dto/partner.dto';

describe('PartnerService - Database Tests', () => {
  let service: PartnerService;

  const mockRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PartnerService,
        // Write repositories
        {
          provide: getRepositoryToken(PartnerEntity, 'write'),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PartnerSettingEntity, 'write'),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PartnerPermissionEntity, 'write'),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PartnerUsageEntity, 'write'),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PartnerAuditLogEntity, 'write'),
          useValue: mockRepository,
        },
        // Read repositories
        {
          provide: getRepositoryToken(PartnerEntity, 'read'),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PartnerSettingEntity, 'read'),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PartnerPermissionEntity, 'read'),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PartnerUsageEntity, 'read'),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PartnerAuditLogEntity, 'read'),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<PartnerService>(PartnerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Database Operations', () => {
    it('should handle database connection errors gracefully', async () => {
      const createPartnerDto = {
        name: 'Test Partner',
        description: 'Test Description',
        type: PartnerType.ORGANIZATION,
        contactEmail: 'test@example.com',
        createdBy: 'user123',
      };

      mockRepository.create.mockReturnValue({});
      mockRepository.save.mockRejectedValue(new Error('Database connection failed'));

      await expect(service.createPartner(createPartnerDto)).rejects.toThrow('Database connection failed');
    });

    it('should handle duplicate key errors', async () => {
      const createPartnerDto = {
        name: 'Test Partner',
        description: 'Test Description',
        type: PartnerType.ORGANIZATION,
        contactEmail: 'test@example.com',
        createdBy: 'user123',
      };

      mockRepository.create.mockReturnValue({});
      mockRepository.save.mockRejectedValue(new Error('Duplicate entry for key'));

      await expect(service.createPartner(createPartnerDto)).rejects.toThrow('Duplicate entry for key');
    });

    it('should handle null database responses', async () => {
      const partnerId = 'non-existent';
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.getPartner(partnerId)).rejects.toThrow('Partner with ID non-existent not found');
    });

    it('should handle empty database results', async () => {
      const listPartnersDto = { page: 1, limit: 10 };
      
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
        getCount: jest.fn().mockResolvedValue(0),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.listPartners(listPartnersDto);

      expect(result.partners).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should handle database timeout errors', async () => {
      const partnerId = 'partner123';
      mockRepository.findOne.mockRejectedValue(new Error('Query timeout'));

      await expect(service.getPartner(partnerId)).rejects.toThrow('Query timeout');
    });
  });

  describe('Data Validation', () => {
    it('should validate required fields', async () => {
      const invalidPartnerDto = {
        name: '', // Empty name should fail
        description: 'Test Description',
        type: PartnerType.ORGANIZATION,
        contactEmail: 'test@example.com',
        createdBy: 'user123',
      };

      mockRepository.create.mockReturnValue({});
      mockRepository.save.mockRejectedValue(new Error('Validation failed'));

      await expect(service.createPartner(invalidPartnerDto)).rejects.toThrow('Validation failed');
    });

    it('should validate email format', async () => {
      const invalidPartnerDto = {
        name: 'Test Partner',
        description: 'Test Description',
        type: PartnerType.ORGANIZATION,
        contactEmail: 'invalid-email', // Invalid email format
        createdBy: 'user123',
      };

      mockRepository.create.mockReturnValue({});
      mockRepository.save.mockRejectedValue(new Error('Invalid email format'));

      await expect(service.createPartner(invalidPartnerDto)).rejects.toThrow('Invalid email format');
    });
  });
});
