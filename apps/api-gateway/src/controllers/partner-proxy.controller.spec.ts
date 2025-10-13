import { Test, TestingModule } from '@nestjs/testing';
import { PartnerProxyController } from '../controllers/partner-proxy.controller';
import { GatewayService } from '../services/gateway.service';

describe('PartnerProxyController', () => {
  let controller: PartnerProxyController;
  let gatewayService: GatewayService;

  const mockGatewayService = {
    proxyRequest: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PartnerProxyController],
      providers: [
        {
          provide: GatewayService,
          useValue: mockGatewayService,
        },
      ],
    }).compile();

    controller = module.get<PartnerProxyController>(PartnerProxyController);
    gatewayService = module.get<GatewayService>(GatewayService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createPartner', () => {
    it('should proxy partner creation request', async () => {
      const createPartnerDto = {
        name: 'Test Partner',
        description: 'Test Description',
        type: 'ORGANIZATION',
        contactEmail: 'test@example.com',
      };

      const expectedResponse = { id: 'partner123', ...createPartnerDto };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.createPartner(createPartnerDto, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('partner', '/partner', 'POST', createPartnerDto);
    });
  });

  describe('getPartner', () => {
    it('should proxy partner retrieval request', async () => {
      const partnerId = 'partner123';
      const expectedResponse = { id: partnerId, name: 'Test Partner' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getPartner(partnerId, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('partner', `/partner/${partnerId}`, 'GET');
    });
  });

  describe('listPartners', () => {
    it('should proxy partner list request', async () => {
      const expectedResponse = { partners: [], total: 0 };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.listPartners(1, 10);

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('partner', '/partner', 'GET', undefined, expect.any(Object));
    });
  });

  describe('updatePartner', () => {
    it('should proxy partner update request', async () => {
      const partnerId = 'partner123';
      const updatePartnerDto = { name: 'Updated Partner' };
      const expectedResponse = { id: partnerId, ...updatePartnerDto };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.updatePartner(partnerId, updatePartnerDto, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('partner', `/partner/${partnerId}`, 'PUT', updatePartnerDto);
    });
  });

  describe('deletePartner', () => {
    it('should proxy partner deletion request', async () => {
      const partnerId = 'partner123';
      const expectedResponse = { message: 'Partner deleted successfully' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.deletePartner(partnerId, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('partner', `/partner/${partnerId}`, 'DELETE');
    });
  });

  describe('validateApiKey', () => {
    it('should proxy API key validation request', async () => {
      const validateApiKeyDto = { apiKey: 'test-api-key' };
      const expectedResponse = { isValid: true, partner: { id: 'partner123' } };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.validateApiKey(validateApiKeyDto, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('partner', '/partner/validate-api-key', 'POST', validateApiKeyDto);
    });
  });
});
