// Test setup file for api-media-router
import 'reflect-metadata';

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test_db';
process.env.REDIS_HOST = 'localhost';
process.env.REDIS_PORT = '6379';
process.env.REDIS_PASSWORD = '';
process.env.WZA_MONITOR_GRPC_URL = 'localhost:50058';
process.env.SIGNATURE_SECRET_KEY = 'test-secret-key';

// Mock console methods to avoid noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Mock setTimeout and setInterval for tests
global.setTimeout = jest.fn((callback: () => void, delay: number) => {
  return setTimeout(callback, delay);
}) as any;

global.setInterval = jest.fn((callback: () => void, interval: number) => {
  return setInterval(callback, interval);
}) as any;

global.clearTimeout = jest.fn((id: any) => {
  return clearTimeout(id);
}) as any;

global.clearInterval = jest.fn((id: any) => {
  return clearInterval(id);
}) as any;
