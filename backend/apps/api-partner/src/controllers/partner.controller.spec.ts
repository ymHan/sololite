import { Test, TestingModule } from '@nestjs/testing';
import { PartnerController } from './partner.controller';
import { PartnerService } from '../services/partner.service';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('PartnerController', () => {
  let controller: PartnerController;
  let partnerService: PartnerService;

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

  const mockPartnerService = {
    create: jest.fn(),
    findById: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    validateApiKey: jest.fn(),
    regenerateApiKey: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PartnerController],
      providers: [
        {
          provide: PartnerService,
          useValue: mockPartnerService,
        },
      ],
    }).compile();

    controller = module.get<PartnerController>(PartnerController);
    partnerService = module.get<PartnerService>(PartnerService);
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

      mockPartnerService.create.mockResolvedValue(mockPartner);

      const result = await controller.create(createPartnerDto);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockPartner);
      expect(result.message).toBe('파트너가 성공적으로 생성되었습니다.');
      expect(mockPartnerService.create).toHaveBeenCalledWith(createPartnerDto);
    });

    it('should handle conflict error', async () => {
      const createPartnerDto = {
        name: 'Existing Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'user-1',
      };

      mockPartnerService.create.mockRejectedValue(
        new ConflictException('파트너명이 이미 존재합니다.'),
      );

      await expect(controller.create(createPartnerDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findOne', () => {
    it('should return partner by id', async () => {
      mockPartnerService.findById.mockResolvedValue(mockPartner);

      const result = await controller.findOne('partner-1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockPartner);
      expect(result.message).toBe('파트너 정보를 성공적으로 조회했습니다.');
      expect(mockPartnerService.findById).toHaveBeenCalledWith('partner-1');
    });

    it('should handle not found error', async () => {
      mockPartnerService.findById.mockRejectedValue(
        new NotFoundException('파트너를 찾을 수 없습니다.'),
      );

      await expect(controller.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return paginated partners', async () => {
      const mockPartners = [mockPartner];
      const mockResult = {
        data: mockPartners,
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      };

      mockPartnerService.findAll.mockResolvedValue(mockResult);

      const listPartnersDto = {
        page: 1,
        pageSize: 10,
        search: '',
        is_active: undefined,
      };

      const result = await controller.findAll(listPartnersDto);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockResult.data);
      expect(result.message).toBe('파트너 목록을 성공적으로 조회했습니다.');
      expect(mockPartnerService.findAll).toHaveBeenCalledWith(listPartnersDto);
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
      mockPartnerService.update.mockResolvedValue(updatedPartner);

      const result = await controller.update('partner-1', updatePartnerDto);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(updatedPartner);
      expect(result.message).toBe('파트너 정보를 성공적으로 수정했습니다.');
      expect(mockPartnerService.update).toHaveBeenCalledWith('partner-1', updatePartnerDto);
    });

    it('should handle not found error', async () => {
      const updatePartnerDto = {
        name: 'Updated Partner',
        updated_by: 'user-1',
      };

      mockPartnerService.update.mockRejectedValue(
        new NotFoundException('파트너를 찾을 수 없습니다.'),
      );

      await expect(controller.update('non-existent', updatePartnerDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete partner successfully', async () => {
      mockPartnerService.remove.mockResolvedValue(undefined);

      const result = await controller.remove('partner-1', { deleted_by: 'user-1' });

      expect(result.success).toBe(true);
      expect(result.message).toBe('파트너를 성공적으로 삭제했습니다.');
      expect(mockPartnerService.remove).toHaveBeenCalledWith('partner-1', { deleted_by: 'user-1' });
    });

    it('should handle not found error', async () => {
      mockPartnerService.remove.mockRejectedValue(
        new NotFoundException('파트너를 찾을 수 없습니다.'),
      );

      await expect(controller.remove('non-existent', { deleted_by: 'user-1' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('validateApiKey', () => {
    it('should validate API key successfully', async () => {
      mockPartnerService.validateApiKey.mockResolvedValue(mockPartner);

      const result = await controller.validateApiKey({ api_key: 'test-api-key' });

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockPartner);
      expect(result.message).toBe('API Key가 유효합니다.');
      expect(mockPartnerService.validateApiKey).toHaveBeenCalledWith('test-api-key');
    });

    it('should handle not found error', async () => {
      mockPartnerService.validateApiKey.mockRejectedValue(
        new NotFoundException('API Key를 찾을 수 없습니다.'),
      );

      await expect(controller.validateApiKey({ api_key: 'invalid-key' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('regenerateApiKey', () => {
    it('should regenerate API key successfully', async () => {
      const regeneratedPartner = {
        ...mockPartner,
        api_key: 'regenerated-api-key-64-chars-long-for-testing-purposes-only',
      };

      mockPartnerService.regenerateApiKey.mockResolvedValue(regeneratedPartner);

      const result = await controller.regenerateApiKey('partner-1', {
        expires_at: '2025-12-31T23:59:59Z',
        updated_by: 'user-1',
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ new_api_key: regeneratedPartner });
      expect(result.message).toBe('API Key가 성공적으로 재생성되었습니다.');
      expect(mockPartnerService.regenerateApiKey).toHaveBeenCalledWith(
        'partner-1',
        new Date('2025-12-31T23:59:59Z'),
        'user-1',
      );
    });

    it('should handle not found error', async () => {
      mockPartnerService.regenerateApiKey.mockRejectedValue(
        new NotFoundException('파트너를 찾을 수 없습니다.'),
      );

      await expect(
        controller.regenerateApiKey('non-existent', { updated_by: 'user-1' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
