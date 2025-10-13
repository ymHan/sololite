import { Test, TestingModule } from '@nestjs/testing';
import { AdminProxyController } from '../controllers/admin-proxy.controller';
import { GatewayService } from '../services/gateway.service';

describe('AdminProxyController', () => {
  let controller: AdminProxyController;
  let gatewayService: GatewayService;

  const mockGatewayService = {
    proxyRequest: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminProxyController],
      providers: [
        {
          provide: GatewayService,
          useValue: mockGatewayService,
        },
      ],
    }).compile();

    controller = module.get<AdminProxyController>(AdminProxyController);
    gatewayService = module.get<GatewayService>(GatewayService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getHealth', () => {
    it('should return health status', async () => {
      const expectedResult = { status: 'ok', service: 'admin-proxy' };
      const result = await controller.getHealth();
      expect(result).toEqual(expectedResult);
    });
  });

  describe('createAdminUser', () => {
    it('should create an admin user', async () => {
      const createAdminUserDto = { 
        first_name: 'Admin', 
        last_name: 'User', 
        email: 'admin@example.com', 
        password: 'password',
        role: 'ADMIN',
        created_by: 'system'
      };
      const expectedResult = { id: '1', ...createAdminUserDto };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.createAdminUser(createAdminUserDto);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('admin', '/admin/users', 'POST', createAdminUserDto);
    });
  });

  describe('getAdminUser', () => {
    it('should return an admin user', async () => {
      const userId = '123';
      const expectedResult = { id: userId, username: 'admin' };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.getAdminUser(userId);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('admin', `/admin/users/${userId}`, 'GET');
    });
  });

  describe('listAdminUsers', () => {
    it('should return a list of admin users', async () => {
      const expectedResult = [{ id: '1', first_name: 'Admin' }];
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.listAdminUsers(1, 10);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('admin', '/admin/users', 'GET', undefined, expect.any(Object));
    });
  });

  describe('updateAdminUser', () => {
    it('should update an admin user', async () => {
      const userId = '123';
      const updateAdminUserDto = { email: 'updated@example.com' };
      const expectedResult = { id: userId, ...updateAdminUserDto };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.updateAdminUser(userId, updateAdminUserDto);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('admin', `/admin/users/${userId}`, 'PUT', updateAdminUserDto);
    });
  });

  describe('deleteAdminUser', () => {
    it('should delete an admin user', async () => {
      const userId = '123';
      const expectedResult = { message: 'User deleted successfully' };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.deleteAdminUser(userId);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('admin', `/admin/users/${userId}`, 'DELETE');
    });
  });

  describe('createSystemConfig', () => {
    it('should create a system config', async () => {
      const createSystemConfigDto = { 
        config_key: 'test-key', 
        category: 'general',
        config_value: 'test-value' 
      };
      const expectedResult = { id: '1', ...createSystemConfigDto };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.createSystemConfig(createSystemConfigDto);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('admin', '/admin/configs', 'POST', createSystemConfigDto);
    });
  });

  describe('getSystemConfig', () => {
    it('should return a system config', async () => {
      const configKey = 'test-key';
      const expectedResult = { key: configKey, value: 'test-value' };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.getSystemConfig(configKey);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('admin', `/admin/configs/${configKey}`, 'GET');
    });
  });
});
