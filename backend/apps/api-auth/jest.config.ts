/* eslint-disable */
export default {
  displayName: 'api-auth',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/api-auth',
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  moduleNameMapping: {
    '^@libs/common$': '<rootDir>/../../libs/common/src/index.ts',
    '^@libs/entities$': '<rootDir>/../../libs/entities/src/index.ts',
    '^@libs/proto$': '<rootDir>/../../libs/proto/src/index.ts',
    '^@libs/grpc$': '<rootDir>/../../libs/grpc/src/index.ts',
  },
};
