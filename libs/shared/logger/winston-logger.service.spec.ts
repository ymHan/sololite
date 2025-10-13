import { Test, TestingModule } from '@nestjs/testing';
import { WinstonLoggerService } from '../logger/winston-logger.service';

describe('WinstonLoggerService', () => {
  let service: WinstonLoggerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WinstonLoggerService],
    }).compile();

    service = module.get<WinstonLoggerService>(WinstonLoggerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('log', () => {
    it('should log message with default level', async () => {
      const message = 'Test log message';
      const context = 'TestContext';

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.log(message, context);

      expect(service['writeLog']).toHaveBeenCalledWith('info', message, context, undefined);
    });

    it('should log message with custom level', async () => {
      const message = 'Test log message';
      const context = 'TestContext';
      const level = 'debug';

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.log(message, context, level);

      expect(service['writeLog']).toHaveBeenCalledWith(level, message, context, undefined);
    });

    it('should log message with metadata', async () => {
      const message = 'Test log message';
      const context = 'TestContext';
      const metadata = { userId: 'user123', action: 'login' };

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.log(message, context, 'info', metadata);

      expect(service['writeLog']).toHaveBeenCalledWith('info', message, context, metadata);
    });
  });

  describe('error', () => {
    it('should log error message', async () => {
      const message = 'Test error message';
      const context = 'TestContext';
      const error = new Error('Test error');

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.error(message, context, error);

      expect(service['writeLog']).toHaveBeenCalledWith('error', message, context, { error: error.message, stack: error.stack });
    });

    it('should log error message without error object', async () => {
      const message = 'Test error message';
      const context = 'TestContext';

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.error(message, context);

      expect(service['writeLog']).toHaveBeenCalledWith('error', message, context, undefined);
    });
  });

  describe('warn', () => {
    it('should log warning message', async () => {
      const message = 'Test warning message';
      const context = 'TestContext';

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.warn(message, context);

      expect(service['writeLog']).toHaveBeenCalledWith('warn', message, context, undefined);
    });

    it('should log warning message with metadata', async () => {
      const message = 'Test warning message';
      const context = 'TestContext';
      const metadata = { threshold: 100, current: 120 };

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.warn(message, context, metadata);

      expect(service['writeLog']).toHaveBeenCalledWith('warn', message, context, metadata);
    });
  });

  describe('debug', () => {
    it('should log debug message', async () => {
      const message = 'Test debug message';
      const context = 'TestContext';

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.debug(message, context);

      expect(service['writeLog']).toHaveBeenCalledWith('debug', message, context, undefined);
    });

    it('should log debug message with metadata', async () => {
      const message = 'Test debug message';
      const context = 'TestContext';
      const metadata = { requestId: 'req123', duration: 150 };

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.debug(message, context, metadata);

      expect(service['writeLog']).toHaveBeenCalledWith('debug', message, context, metadata);
    });
  });

  describe('verbose', () => {
    it('should log verbose message', async () => {
      const message = 'Test verbose message';
      const context = 'TestContext';

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      await service.verbose(message, context);

      expect(service['writeLog']).toHaveBeenCalledWith('verbose', message, context, undefined);
    });
  });

  describe('setLogLevel', () => {
    it('should set log level', async () => {
      const level = 'debug';

      jest.spyOn(service as any, 'updateLogLevel').mockResolvedValue({});

      const result = await service.setLogLevel(level);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Log level updated successfully');
    });

    it('should handle invalid log level', async () => {
      const level = 'invalid-level';

      await expect(service.setLogLevel(level)).rejects.toThrow('Invalid log level');
    });
  });

  describe('getLogLevel', () => {
    it('should return current log level', async () => {
      const mockLevel = 'info';

      jest.spyOn(service as any, 'getCurrentLogLevel').mockResolvedValue(mockLevel);

      const result = await service.getLogLevel();

      expect(result).toBe(mockLevel);
    });
  });

  describe('createChildLogger', () => {
    it('should create child logger', async () => {
      const context = 'ChildContext';
      const defaultMeta = { service: 'test-service' };

      jest.spyOn(service as any, 'createChildLoggerInstance').mockResolvedValue({});

      const result = await service.createChildLogger(context, defaultMeta);

      expect(result).toHaveProperty('context');
      expect(result).toHaveProperty('defaultMeta');
      expect(result.context).toBe(context);
      expect(result.defaultMeta).toEqual(defaultMeta);
    });

    it('should create child logger without default metadata', async () => {
      const context = 'ChildContext';

      jest.spyOn(service as any, 'createChildLoggerInstance').mockResolvedValue({});

      const result = await service.createChildLogger(context);

      expect(result).toHaveProperty('context');
      expect(result).toHaveProperty('defaultMeta');
      expect(result.context).toBe(context);
      expect(result.defaultMeta).toBeUndefined();
    });
  });

  describe('getLogs', () => {
    it('should get logs with filters', async () => {
      const filters = {
        level: 'error',
        context: 'TestContext',
        startTime: new Date(Date.now() - 3600000),
        endTime: new Date(),
        limit: 100,
      };

      const mockLogs = [
        { level: 'error', message: 'Test error', context: 'TestContext', timestamp: new Date() },
        { level: 'error', message: 'Another error', context: 'TestContext', timestamp: new Date() },
      ];

      jest.spyOn(service as any, 'queryLogs').mockResolvedValue(mockLogs);

      const result = await service.getLogs(filters);

      expect(result).toEqual(mockLogs);
      expect(result.length).toBe(2);
    });

    it('should handle empty filters', async () => {
      const filters = {};

      const mockLogs = [
        { level: 'info', message: 'Test message', context: 'TestContext', timestamp: new Date() },
      ];

      jest.spyOn(service as any, 'queryLogs').mockResolvedValue(mockLogs);

      const result = await service.getLogs(filters);

      expect(result).toEqual(mockLogs);
    });
  });

  describe('clearLogs', () => {
    it('should clear logs older than specified days', async () => {
      const days = 30;

      jest.spyOn(service as any, 'deleteOldLogs').mockResolvedValue({ deletedCount: 1000 });

      const result = await service.clearLogs(days);

      expect(result).toHaveProperty('deletedCount');
      expect(result).toHaveProperty('message');
      expect(result.deletedCount).toBe(1000);
      expect(result.message).toBe('Logs cleared successfully');
    });

    it('should handle clear logs failure', async () => {
      const days = 30;

      jest.spyOn(service as any, 'deleteOldLogs').mockRejectedValue(new Error('Clear failed'));

      await expect(service.clearLogs(days)).rejects.toThrow('Clear failed');
    });
  });

  describe('getLogStatistics', () => {
    it('should return log statistics', async () => {
      const mockStats = {
        totalLogs: 10000,
        errorLogs: 100,
        warningLogs: 500,
        infoLogs: 8000,
        debugLogs: 1400,
        averageLogsPerHour: 100,
        peakLogsPerHour: 500,
        topContexts: [
          { context: 'AuthService', count: 2000 },
          { context: 'CameraService', count: 1500 },
        ],
      };

      jest.spyOn(service as any, 'calculateLogStats').mockResolvedValue(mockStats);

      const result = await service.getLogStatistics();

      expect(result).toEqual(mockStats);
    });
  });

  describe('Error Handling', () => {
    it('should handle logging errors gracefully', async () => {
      const message = 'Test message';
      const context = 'TestContext';

      jest.spyOn(service as any, 'writeLog').mockRejectedValue(new Error('Logging failed'));

      await expect(service.log(message, context)).rejects.toThrow('Logging failed');
    });

    it('should handle log query errors gracefully', async () => {
      const filters = { level: 'error' };

      jest.spyOn(service as any, 'queryLogs').mockRejectedValue(new Error('Query failed'));

      await expect(service.getLogs(filters)).rejects.toThrow('Query failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent logging', async () => {
      const message = 'Test message';
      const context = 'TestContext';

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      const operations = Array.from({ length: 100 }, () => service.log(message, context));

      const results = await Promise.all(operations);

      expect(results).toHaveLength(100);
    });

    it('should handle high volume logging', async () => {
      const message = 'Test message';
      const context = 'TestContext';

      jest.spyOn(service as any, 'writeLog').mockResolvedValue({});

      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        await service.log(message, context);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
