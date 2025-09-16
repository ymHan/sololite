import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { PartnerService } from './partner.service';
import { PartnerAuditLogService } from './partner-audit-log.service';
import { Partner } from '@libs/entities/partner-service';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('PartnerService', () => {
  let service: PartnerService;
  let partnerRepository: Repository<Partner>;
  let configService: ConfigService;
  let auditLogService: PartnerAuditLogService;

  const mockPartner = {
    id: 'partner-1',
    name: 'Test Partner',
    api_key: 'test-api-key-64-chars-long-for-testing-purposes-only',
    api_key_expires_at: null,
    is_active: true,
    created_by: 'user-1',
    updated_by: null,
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
  };

  const mockPartnerRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    findAndCount: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn(),
    })),
  };

  const mockConfigService = {
    get: jest.fn().mockImplementation((key: string) => {
      if (key === 'partner.apiKey.length') return 64;
      if (key === 'partner.apiKey.algorithm') return 'sha256';
      return undefined;
    }),
  };

  const mockAuditLogService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PartnerService,
        {
          provide: getRepositoryToken(Partner),
          useValue: mockPartnerRepository,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: PartnerAuditLogService,
          useValue: mockAuditLogService,
        },
      ],
    }).compile();

    service = module.get<PartnerService>(PartnerService);
    partnerRepository = module.get<Repository<Partner>>(getRepositoryToken(Partner));
    configService = module.get<ConfigService>(ConfigService);
    auditLogService = module.get<PartnerAuditLogService>(PartnerAuditLogService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a partner successfully', async () => {
      const createPartnerDto = {
        name: 'Test Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'user-1',
      };

      mockPartnerRepository.findOne.mockResolvedValue(null);
      mockPartnerRepository.create.mockReturnValue(mockPartner);
      mockPartnerRepository.save.mockResolvedValue(mockPartner);

      const result = await service.create(createPartnerDto);

      expect(result).toEqual(mockPartner);
      expect(mockPartnerRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: createPartnerDto.name,
          api_key_expires_at: createPartnerDto.api_key_expires_at,
          is_active: createPartnerDto.is_active,
          created_by: createPartnerDto.created_by,
        }),
      );
      expect(mockPartnerRepository.save).toHaveBeenCalledWith(mockPartner);
    });

    it('should throw ConflictException when partner name already exists', async () => {
      const createPartnerDto = {
        name: 'Existing Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'user-1',
      };

      mockPartnerRepository.findOne.mockResolvedValue(mockPartner);

      await expect(service.create(createPartnerDto)).rejects.toThrow(ConflictException);
      expect(mockPartnerRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return partner when found', async () => {
      mockPartnerRepository.findOne.mockResolvedValue(mockPartner);

      const result = await service.findById('partner-1');

      expect(result).toEqual(mockPartner);
      expect(mockPartnerRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'partner-1', deleted_at: expect.any(Object) },
        relations: ['settings', 'permissions', 'usage'],
      });
    });

    it('should throw NotFoundException when partner not found', async () => {
      mockPartnerRepository.findOne.mockResolvedValue(null);

      await expect(service.findById('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return paginated partners', async () => {
      const mockPartners = [mockPartner];
      mockPartnerRepository.findAndCount.mockResolvedValue([mockPartners, 1]);

      const listPartnersDto = {
        page: 1,
        pageSize: 10,
        search: '',
        is_active: undefined,
      };

      const result = await service.findAll(listPartnersDto);

      expect(result.data).toEqual(mockPartners);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });
  });

  describe('update', () => {
    it('should update partner successfully', async () => {
      const updatePartnerDto = {
        name: 'Updated Partner',
        is_active: false,
        updated_by: 'user-1',
      };

      const updatedPartner = { ...mockPartner, ...updatePartnerDto };

      mockPartnerRepository.findOne
        .mockResolvedValueOnce(mockPartner) // First call for findById
        .mockResolvedValueOnce(null); // Second call for duplicate name check
      mockPartnerRepository.save.mockResolvedValue(updatedPartner);

      const result = await service.update('partner-1', updatePartnerDto);

      expect(result).toEqual(updatedPartner);
      expect(mockPartnerRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(updatePartnerDto),
      );
    });

    it('should throw NotFoundException when partner not found', async () => {
      mockPartnerRepository.findOne.mockResolvedValue(null);

      await expect(service.update('non-existent', { updated_by: 'user-1' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete partner successfully', async () => {
      mockPartnerRepository.findOne.mockResolvedValue(mockPartner);
      mockPartnerRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.remove('partner-1', { deleted_by: 'user-1' });

      expect(mockPartnerRepository.softDelete).toHaveBeenCalledWith('partner-1');
    });

    it('should throw NotFoundException when partner not found', async () => {
      mockPartnerRepository.findOne.mockResolvedValue(null);

      await expect(service.remove('non-existent', { deleted_by: 'user-1' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('validateApiKey', () => {
    it('should validate API key successfully', async () => {
      const partnerWithMethod = {
        ...mockPartner,
        isApiKeyValid: jest.fn().mockReturnValue(true),
      };
      mockPartnerRepository.findOne.mockResolvedValue(partnerWithMethod);

      const result = await service.validateApiKey('test-api-key');

      expect(result).toEqual(partnerWithMethod);
      expect(mockPartnerRepository.findOne).toHaveBeenCalledWith({
        where: { api_key: 'test-api-key', deleted_at: expect.any(Object) },
      });
    });

    it('should throw NotFoundException when API key is invalid', async () => {
      mockPartnerRepository.findOne.mockResolvedValue(null);

      await expect(service.validateApiKey('invalid-key')).rejects.toThrow(NotFoundException);
    });
  });
});
