import { Test, TestingModule } from '@nestjs/testing';
import { PartnerController } from '../controllers/partner.controller';
import { PartnerService } from '../services/partner.service';
import { PartnerType } from '../dto/partner.dto';

describe('PartnerController', () => {
  let controller: PartnerController;
  let service: PartnerService;

  const mockPartnerService = {
    createPartner: jest.fn(),
    getPartner: jest.fn(),
    listPartners: jest.fn(),
    updatePartner: jest.fn(),
    deletePartner: jest.fn(),
    validateApiKey: jest.fn(),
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
    service = module.get<PartnerService>(PartnerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createPartner', () => {
    it('should create a new partner', async () => {
      const createPartnerDto = {
        name: 'Test Partner',
        description: 'Test Description',
        type: PartnerType.ORGANIZATION,
        contact_email: 'test@example.com',
        created_by: 'user123',
      };

      const mockPartner = {
        id: 'partner123',
        name: 'Test Partner',
        description: 'Test Description',
        type: 'ORGANIZATION',
        contact_email: 'test@example.com',
        status: 'ACTIVE',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockPartnerService.createPartner.mockResolvedValue(mockPartner);

      const result = await controller.createPartner(createPartnerDto);

      expect(result).toEqual({
        success: true,
        message: 'Partner created successfully',
        partner: expect.objectContaining({
          id: 'partner123',
          name: 'Test Partner',
        }),
      });
      expect(mockPartnerService.createPartner).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Test Partner',
        description: 'Test Description',
      }));
    });
  });

  describe('getPartner', () => {
    it('should return partner by id', async () => {
      const partnerId = 'partner123';
      const mockPartner = {
        id: partnerId,
        name: 'Test Partner',
        status: 'ACTIVE',
      };

      mockPartnerService.getPartner.mockResolvedValue(mockPartner);

      const result = await controller.getPartner({ id: partnerId });

      expect(result).toEqual({
        success: true,
        message: 'Partner retrieved successfully',
        partner: expect.objectContaining({
          id: partnerId,
          name: 'Test Partner',
        }),
      });
      expect(mockPartnerService.getPartner).toHaveBeenCalledWith(partnerId);
    });
  });

  describe('listPartners', () => {
    it('should return paginated list of partners', async () => {
      const listPartnersDto = {
        page: 1,
        limit: 10,
        search: 'test',
        status: 1, // ACTIVE status as number
      };

      const mockResult = {
        partners: [
          { id: '1', name: 'Test Partner 1', status: 'ACTIVE' },
          { id: '2', name: 'Test Partner 2', status: 'ACTIVE' },
        ],
        total: 2,
      };

      mockPartnerService.listPartners.mockResolvedValue(mockResult);

      const result = await controller.listPartners(listPartnersDto);

      expect(result).toEqual({
        success: true,
        message: 'Partners retrieved successfully',
        partners: expect.arrayContaining([
          expect.objectContaining({ id: '1', name: 'Test Partner 1' }),
          expect.objectContaining({ id: '2', name: 'Test Partner 2' }),
        ]),
        total: 2,
      });
      expect(mockPartnerService.listPartners).toHaveBeenCalledWith(listPartnersDto);
    });
  });

  describe('updatePartner', () => {
    it('should update partner successfully', async () => {
      const partnerId = 'partner123';
      const updatePartnerDto = {
        id: 'partner123',
        name: 'Updated Partner',
        description: 'Updated Description',
      };

      const mockUpdatedPartner = {
        id: partnerId,
        ...updatePartnerDto,
        status: 'ACTIVE',
        updatedAt: new Date(),
      };

      mockPartnerService.updatePartner.mockResolvedValue(mockUpdatedPartner);

      const result = await controller.updatePartner(updatePartnerDto);

      expect(result).toEqual({
        success: true,
        message: 'Partner updated successfully',
        partner: expect.objectContaining({
          id: partnerId,
          name: 'Updated Partner',
        }),
      });
      expect(mockPartnerService.updatePartner).toHaveBeenCalledWith(partnerId, expect.objectContaining({
        id: partnerId,
        name: 'Updated Partner',
      }));
    });
  });

  describe('deletePartner', () => {
    it('should delete partner successfully', async () => {
      const partnerId = 'partner123';
      mockPartnerService.deletePartner.mockResolvedValue(undefined);

      await controller.deletePartner({ id: partnerId });

      expect(mockPartnerService.deletePartner).toHaveBeenCalledWith(partnerId);
    });
  });

  describe('validateApiKey', () => {
    it('should validate API key successfully', async () => {
      const apiKey = 'valid-api-key';
      const mockResult = {
        partner: {
          id: 'partner123',
          name: 'Test Partner',
          apiKey,
          isActive: true,
        },
        permissions: [
          { resource: 'camera', action: 'read' },
          { resource: 'camera', action: 'write' },
        ],
      };

      mockPartnerService.validateApiKey.mockResolvedValue(mockResult);

      const result = await controller.validateApiKey({ api_key: apiKey });

      expect(result).toEqual({
        success: true,
        message: 'API key validated successfully',
        partner: expect.objectContaining({
          id: 'partner123',
          name: 'Test Partner',
        }),
        permissions: expect.arrayContaining([
          expect.objectContaining({ resource: 'camera', action: 'read' }),
          expect.objectContaining({ resource: 'camera', action: 'write' }),
        ]),
      });
      expect(mockPartnerService.validateApiKey).toHaveBeenCalledWith(apiKey);
    });
  });
});
