import { Test, TestingModule } from '@nestjs/testing';
import { GrpcClientService } from '../client/grpc-client.service';

describe('GrpcClientService', () => {
  let service: GrpcClientService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GrpcClientService],
    }).compile();

    service = module.get<GrpcClientService>(GrpcClientService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createClient', () => {
    it('should create gRPC client', async () => {
      const clientConfig = {
        serviceName: 'auth-service',
        host: 'localhost',
        port: 50051,
        protoPath: './proto/auth.proto',
        packageName: 'auth',
        serviceName: 'AuthService',
      };

      jest.spyOn(service as any, 'createGrpcClient').mockResolvedValue({});

      const result = await service.createClient(clientConfig);

      expect(result).toHaveProperty('serviceName');
      expect(result).toHaveProperty('host');
      expect(result).toHaveProperty('port');
      expect(result).toHaveProperty('status');
      expect(result.status).toBe('connected');
    });

    it('should handle client creation failure', async () => {
      const clientConfig = {
        serviceName: 'auth-service',
        host: 'localhost',
        port: 50051,
        protoPath: './proto/auth.proto',
        packageName: 'auth',
        serviceName: 'AuthService',
      };

      jest.spyOn(service as any, 'createGrpcClient').mockRejectedValue(new Error('Invalid proto file'));

      await expect(service.createClient(clientConfig)).rejects.toThrow('Invalid proto file');
    });
  });

  describe('call', () => {
    it('should make gRPC call', async () => {
      const serviceName = 'auth-service';
      const method = 'login';
      const request = {
        email: 'test@example.com',
        password: 'password123',
      };

      const mockResponse = {
        success: true,
        token: 'jwt-token',
        user: { id: 'user123', email: 'test@example.com' },
      };

      jest.spyOn(service as any, 'makeGrpcCall').mockResolvedValue(mockResponse);

      const result = await service.call(serviceName, method, request);

      expect(result).toEqual(mockResponse);
    });

    it('should handle gRPC call failure', async () => {
      const serviceName = 'auth-service';
      const method = 'login';
      const request = {
        email: 'test@example.com',
        password: 'password123',
      };

      jest.spyOn(service as any, 'makeGrpcCall').mockRejectedValue(new Error('Authentication failed'));

      await expect(service.call(serviceName, method, request)).rejects.toThrow('Authentication failed');
    });

    it('should handle non-existent service', async () => {
      const serviceName = 'non-existent-service';
      const method = 'login';
      const request = { email: 'test@example.com', password: 'password123' };

      jest.spyOn(service as any, 'makeGrpcCall').mockRejectedValue(new Error('Service not found'));

      await expect(service.call(serviceName, method, request)).rejects.toThrow('Service not found');
    });
  });

  describe('callStream', () => {
    it('should make streaming gRPC call', async () => {
      const serviceName = 'camera-service';
      const method = 'streamVideo';
      const request = {
        cameraId: 'camera123',
        quality: 'high',
      };

      const mockStream = {
        on: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
      };

      jest.spyOn(service as any, 'makeStreamingCall').mockResolvedValue(mockStream);

      const result = await service.callStream(serviceName, method, request);

      expect(result).toEqual(mockStream);
    });

    it('should handle streaming call failure', async () => {
      const serviceName = 'camera-service';
      const method = 'streamVideo';
      const request = {
        cameraId: 'camera123',
        quality: 'high',
      };

      jest.spyOn(service as any, 'makeStreamingCall').mockRejectedValue(new Error('Camera not found'));

      await expect(service.callStream(serviceName, method, request)).rejects.toThrow('Camera not found');
    });
  });

  describe('getClient', () => {
    it('should return existing client', async () => {
      const serviceName = 'auth-service';
      const mockClient = {
        serviceName,
        host: 'localhost',
        port: 50051,
        status: 'connected',
      };

      jest.spyOn(service as any, 'getClientByServiceName').mockResolvedValue(mockClient);

      const result = await service.getClient(serviceName);

      expect(result).toEqual(mockClient);
    });

    it('should return null for non-existent client', async () => {
      const serviceName = 'non-existent-service';

      jest.spyOn(service as any, 'getClientByServiceName').mockResolvedValue(null);

      const result = await service.getClient(serviceName);

      expect(result).toBeNull();
    });
  });

  describe('getClients', () => {
    it('should return all clients', async () => {
      const mockClients = [
        { serviceName: 'auth-service', status: 'connected' },
        { serviceName: 'camera-service', status: 'connected' },
        { serviceName: 'partner-service', status: 'disconnected' },
      ];

      jest.spyOn(service as any, 'getAllClients').mockResolvedValue(mockClients);

      const result = await service.getClients();

      expect(result).toEqual(mockClients);
      expect(result.length).toBe(3);
    });
  });

  describe('disconnect', () => {
    it('should disconnect client', async () => {
      const serviceName = 'auth-service';

      jest.spyOn(service as any, 'disconnectClient').mockResolvedValue({});

      const result = await service.disconnect(serviceName);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Client disconnected successfully');
    });

    it('should handle non-existent client', async () => {
      const serviceName = 'non-existent-service';

      jest.spyOn(service as any, 'disconnectClient').mockRejectedValue(new Error('Client not found'));

      await expect(service.disconnect(serviceName)).rejects.toThrow('Client not found');
    });
  });

  describe('disconnectAll', () => {
    it('should disconnect all clients', async () => {
      jest.spyOn(service as any, 'disconnectAllClients').mockResolvedValue({});

      const result = await service.disconnectAll();

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('All clients disconnected successfully');
    });
  });

  describe('getClientStatus', () => {
    it('should return client status', async () => {
      const serviceName = 'auth-service';
      const mockStatus = {
        serviceName,
        status: 'connected',
        host: 'localhost',
        port: 50051,
        uptime: 3600,
        totalCalls: 1000,
        successfulCalls: 950,
        failedCalls: 50,
        averageResponseTime: 150,
      };

      jest.spyOn(service as any, 'getClientStatusData').mockResolvedValue(mockStatus);

      const result = await service.getClientStatus(serviceName);

      expect(result).toEqual(mockStatus);
    });

    it('should return null for non-existent client', async () => {
      const serviceName = 'non-existent-service';

      jest.spyOn(service as any, 'getClientStatusData').mockResolvedValue(null);

      const result = await service.getClientStatus(serviceName);

      expect(result).toBeNull();
    });
  });

  describe('updateClientConfig', () => {
    it('should update client configuration', async () => {
      const serviceName = 'auth-service';
      const config = {
        timeout: 30000,
        retryAttempts: 3,
        retryDelay: 1000,
        maxRetries: 5,
      };

      jest.spyOn(service as any, 'updateClientConfigData').mockResolvedValue({
        serviceName,
        ...config,
        updatedAt: new Date(),
      });

      const result = await service.updateClientConfig(serviceName, config);

      expect(result).toHaveProperty('serviceName');
      expect(result).toHaveProperty('timeout');
      expect(result).toHaveProperty('retryAttempts');
      expect(result).toHaveProperty('retryDelay');
      expect(result).toHaveProperty('maxRetries');
    });

    it('should throw error for non-existent client', async () => {
      const serviceName = 'non-existent-service';
      const config = { timeout: 30000 };

      jest.spyOn(service as any, 'updateClientConfigData').mockRejectedValue(new Error('Client not found'));

      await expect(service.updateClientConfig(serviceName, config)).rejects.toThrow('Client not found');
    });
  });

  describe('Error Handling', () => {
    it('should handle connection errors gracefully', async () => {
      const serviceName = 'auth-service';
      const method = 'login';
      const request = { email: 'test@example.com', password: 'password123' };

      jest.spyOn(service as any, 'makeGrpcCall').mockRejectedValue(new Error('Connection failed'));

      await expect(service.call(serviceName, method, request)).rejects.toThrow('Connection failed');
    });

    it('should handle timeout errors gracefully', async () => {
      const serviceName = 'auth-service';
      const method = 'login';
      const request = { email: 'test@example.com', password: 'password123' };

      jest.spyOn(service as any, 'makeGrpcCall').mockRejectedValue(new Error('Request timeout'));

      await expect(service.call(serviceName, method, request)).rejects.toThrow('Request timeout');
    });

    it('should handle service unavailable errors gracefully', async () => {
      const serviceName = 'auth-service';
      const method = 'login';
      const request = { email: 'test@example.com', password: 'password123' };

      jest.spyOn(service as any, 'makeGrpcCall').mockRejectedValue(new Error('Service unavailable'));

      await expect(service.call(serviceName, method, request)).rejects.toThrow('Service unavailable');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent calls', async () => {
      const serviceName = 'auth-service';
      const method = 'login';
      const request = { email: 'test@example.com', password: 'password123' };

      const mockResponse = { success: true, token: 'jwt-token' };
      jest.spyOn(service as any, 'makeGrpcCall').mockResolvedValue(mockResponse);

      const operations = Array.from({ length: 100 }, () => service.call(serviceName, method, request));

      const results = await Promise.all(operations);

      expect(results).toHaveLength(100);
      results.forEach(result => {
        expect(result).toEqual(mockResponse);
      });
    });

    it('should handle high request volume', async () => {
      const serviceName = 'auth-service';
      const method = 'login';
      const request = { email: 'test@example.com', password: 'password123' };

      const mockResponse = { success: true, token: 'jwt-token' };
      jest.spyOn(service as any, 'makeGrpcCall').mockResolvedValue(mockResponse);

      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        await service.call(serviceName, method, request);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
