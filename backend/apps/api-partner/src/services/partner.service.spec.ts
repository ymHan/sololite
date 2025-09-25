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
import { CreatePartnerDto, UpdatePartnerDto, PartnerType } from '../dto/partner.dto';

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
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      getCount: jest.fn(),
    })),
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

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createPartner', () => {
    it('should create and save a partner', async () => {
      const createPartnerDto: CreatePartnerDto = {
        name: 'Test Partner',
        description: 'Test partner description',
        type: PartnerType.ORGANIZATION,
        createdBy: 'system',
      };
      const newPartner = {
        id: '1',
        name: createPartnerDto.name,
        apiKey: 'generated-api-key',
        isActive: false,
        createdBy: createPartnerDto.createdBy,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      // Mock partner creation
      mockRepository.create.mockReturnValue(newPartner);
      mockRepository.save.mockResolvedValue(newPartner);
      
      // Mock audit log creation
      const mockAuditLog = {
        id: 'audit1',
        partnerId: newPartner.id,
        action: 'CREATE',
        resourceType: 'PARTNER',
        resourceId: newPartner.id,
        details: JSON.stringify({ name: createPartnerDto.name, type: createPartnerDto.type }),
        ipAddress: 'system',
        userAgent: 'partner-service',
        createdAt: new Date(),
      };
      
      // Mock multiple calls to create and save
      mockRepository.create
        .mockReturnValueOnce(newPartner)
        .mockReturnValueOnce(mockAuditLog);
      mockRepository.save
        .mockResolvedValueOnce(newPartner)
        .mockResolvedValueOnce(mockAuditLog);

      const result = await service.createPartner(createPartnerDto);
      expect(result).toEqual(newPartner);
      expect(mockRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        name: createPartnerDto.name,
        apiKey: expect.any(String),
        isActive: false,
        createdBy: createPartnerDto.createdBy,
      }));
      expect(mockRepository.save).toHaveBeenCalledWith(newPartner);
    });
  });

  describe('getPartner', () => {
    it('should return a partner if found', async () => {
      const partner = { id: '1', name: 'Test Partner', apiKey: 'test-api-key' };
      mockRepository.findOne.mockResolvedValue(partner);

      const result = await service.getPartner('1');
      expect(result).toEqual(partner);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: '1', deletedAt: null } });
    });

    it('should throw NotFoundException if partner not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.getPartner('2')).rejects.toThrow('Partner with ID 2 not found');
    });
  });

  describe('listPartners', () => {
    it('should return a list of partners and total count', async () => {
      const partners = [{ id: '1', name: 'Partner 1' }];
      const queryBuilder = mockRepository.createQueryBuilder();
      queryBuilder.getMany.mockResolvedValue(partners);
      queryBuilder.getCount.mockResolvedValue(1);

      const result = await service.listPartners({});
      expect(result.partners).toEqual(partners);
      expect(result.total).toBe(1);
      expect(mockRepository.createQueryBuilder).toHaveBeenCalled();
    });
  });

  describe('updatePartner', () => {
    it('should update a partner', async () => {
      const updatePartnerDto: UpdatePartnerDto = { id: '1', name: 'Updated Partner' };
      const existingPartner = {
        id: '1',
        name: 'Test Partner',
        apiKey: 'test-api-key',
        description: 'Test partner description',
        type: PartnerType.ORGANIZATION,
        createdBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const updatedPartner = { ...existingPartner, name: 'Updated Partner' };

      // Mock audit log creation
      const mockAuditLog = {
        id: 'audit2',
        partnerId: existingPartner.id,
        action: 'UPDATE',
        resourceType: 'PARTNER',
        resourceId: existingPartner.id,
        details: JSON.stringify({ name: updatePartnerDto.name }),
        ipAddress: 'system',
        userAgent: 'partner-service',
        createdAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue(existingPartner);
      mockRepository.create.mockReturnValue(mockAuditLog);
      mockRepository.save
        .mockResolvedValueOnce(updatedPartner)
        .mockResolvedValueOnce(mockAuditLog);

      const result = await service.updatePartner('1', updatePartnerDto);
      expect(result).toEqual(updatedPartner);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: '1', deletedAt: null } });
      expect(mockRepository.save).toHaveBeenCalledWith(expect.objectContaining({ name: 'Updated Partner' }));
    });

    it('should return null if partner not found for update', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.updatePartner('2', { id: '2', name: 'Updated Partner' });
      expect(result).toBeNull();
    });
  });

  describe('deletePartner', () => {
    it('should soft delete a partner', async () => {
      const existingPartner = {
        id: '1',
        name: 'Test Partner',
        apiKey: 'test-api-key',
        description: 'Test partner description',
        type: PartnerType.ORGANIZATION,
        createdBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Mock audit log creation
      const mockAuditLog = {
        id: 'audit3',
        partnerId: existingPartner.id,
        action: 'DELETE',
        resourceType: 'PARTNER',
        resourceId: existingPartner.id,
        details: JSON.stringify({ name: existingPartner.name }),
        ipAddress: 'system',
        userAgent: 'partner-service',
        createdAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue(existingPartner);
      mockRepository.create.mockReturnValue(mockAuditLog);
      mockRepository.save.mockResolvedValue(mockAuditLog);
      mockRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.deletePartner('1');
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: '1', deletedAt: null } });
      expect(mockRepository.softDelete).toHaveBeenCalledWith('1');
    });
  });

  describe('createPartnerSetting', () => {
    it('should create a partner setting', async () => {
      const partnerId = '1';
      const key = 'setting-key';
      const value = 'setting-value';
      const description = 'Setting description';
      const setting = {
        id: '1',
        partnerId,
        key,
        value,
        description,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue({ id: partnerId });
      mockRepository.save.mockResolvedValue(setting);

      const result = await service.createPartnerSetting(partnerId, key, value, description);
      expect(result).toEqual(setting);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: partnerId, deletedAt: null } });
    });

    it('should throw error if partner not found for setting creation', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.createPartnerSetting('2', 'key', 'value', 'description')).rejects.toThrow('Partner with ID 2 not found');
    });
  });

  describe('createPartnerPermission', () => {
    it('should create a partner permission', async () => {
      const partnerId = '1';
      const permission = 'read';
      const resource = 'cameras';
      const permissionEntity = {
        id: '1',
        partnerId,
        permission,
        resource,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue({ id: partnerId });
      mockRepository.save.mockResolvedValue(permissionEntity);

      const result = await service.createPartnerPermission(partnerId, permission, resource);
      expect(result).toEqual(permissionEntity);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: partnerId, deletedAt: null } });
    });

    it('should throw error if partner not found for permission creation', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.createPartnerPermission('2', 'read', 'cameras')).rejects.toThrow('Partner with ID 2 not found');
    });
  });

  describe('validateApiKey', () => {
    it('should validate API key', async () => {
      const apiKey = 'valid-api-key';
      const partner = { id: '1', name: 'Test Partner', apiKey, isActive: true };
      mockRepository.findOne.mockResolvedValue(partner);

      const result = await service.validateApiKey(apiKey);
      expect(result).toEqual({ isValid: true, partnerId: partner.id });
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { apiKey } });
    });

    it('should return invalid for nonexistent API key', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.validateApiKey('invalid-api-key');
      expect(result).toEqual({ isValid: false, partnerId: null });
    });

    it('should return invalid for inactive partner', async () => {
      const partner = { id: '1', name: 'Test Partner', apiKey: 'valid-api-key', isActive: false };
      mockRepository.findOne.mockResolvedValue(partner);

      const result = await service.validateApiKey('valid-api-key');
      expect(result).toEqual({ isValid: false, partnerId: null });
    });
  });

  describe('getPartnerUsage', () => {
    it('should return partner usage statistics', async () => {
      const partnerId = '1';
      const usage = {
        partnerId,
        totalRequests: 1000,
        successfulRequests: 950,
        failedRequests: 50,
        lastRequestAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue({ id: partnerId });
      mockRepository.save.mockResolvedValue(usage);

      const result = await service.getPartnerUsage(partnerId);
      expect(result).toEqual(usage);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: partnerId, deletedAt: null } });
    });

    it('should throw error if partner not found for usage retrieval', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.getPartnerUsage('2')).rejects.toThrow('Partner not found');
    });
  });

  describe('listAuditLogs', () => {
    it('should return audit logs', async () => {
      const partnerId = '1';
      const logs = [
        { id: '1', partnerId, action: 'create', resource: 'camera', timestamp: new Date() },
        { id: '2', partnerId, action: 'update', resource: 'camera', timestamp: new Date() },
      ];

      mockRepository.findOne.mockResolvedValue({ id: partnerId });
      mockRepository.save.mockResolvedValue(logs);

      const result = await service.listAuditLogs(partnerId, 10);
      expect(result).toEqual(logs);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: partnerId, deletedAt: null } });
    });

    it('should throw error if partner not found for audit logs', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.listAuditLogs('2', 10)).rejects.toThrow('Partner not found');
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getPartner('test-partner')).rejects.toThrow('Database error');
    });

    it('should handle partner creation errors gracefully', async () => {
      mockRepository.create.mockRejectedValue(new Error('Partner creation failed'));

      await expect(service.createPartner({ name: 'test', apiKey: 'test-key', type: PartnerType.ORGANIZATION })).rejects.toThrow('Partner creation failed');
    });

    it('should handle partner update errors gracefully', async () => {
      mockRepository.findOne.mockRejectedValue(new Error('Partner update failed'));

      await expect(service.updatePartner('test-partner', { id: 'test-partner', name: 'Updated' })).rejects.toThrow('Partner update failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent partner operations', async () => {
      const partner = { id: '1', name: 'Test Partner', apiKey: 'test-api-key' };
      mockRepository.findOne.mockResolvedValue(partner);

      const operations = [
        service.getPartner('1'),
        service.getPartner('1'),
        service.getPartner('1'),
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(partner);
      });
    });

    it('should handle large partner lists efficiently', async () => {
      const largePartnerList = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        name: `partner-${i}`,
        apiKey: `api-key-${i}`,
      }));
      mockRepository.find.mockResolvedValue(largePartnerList);
      mockRepository.count.mockResolvedValue(1000);

      const start = Date.now();
      const result = await service.listPartners({});
      const duration = Date.now() - start;

      expect(result.partners).toHaveLength(1000);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
