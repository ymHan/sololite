// Mock process.env for Jest environment
global.process = {
  ...global.process,
  env: {
    ...global.process.env,
    PORT: '3005',
    NODE_ENV: 'test',
    REDIS_HOST: 'localhost',
    REDIS_PORT: '6379',
    REDIS_PASSWORD: '',
    DATABASE_URL: 'postgresql://user:password@localhost:5432/test_wza_monitor',
    GRPC_BIND: '0.0.0.0:50058',
    WOWZA_HOST: 'localhost',
    WOWZA_API_PORT: '8088',
    WOWZA_API_USER: 'test',
    WOWZA_API_PASS: 'test',
  },
};

// Mock console.error to prevent it from polluting test output

console.error = jest.fn();

// Mock global functions
global.setInterval = jest.fn() as any;
global.clearInterval = jest.fn() as any;
global.setTimeout = jest.fn() as any;
global.clearTimeout = jest.fn() as any;
