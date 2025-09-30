import { Config } from 'jest';

export default {
  displayName: 'api-camera-control',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/api-camera-control',
  moduleNameMapper: {
    '^@libs/(.*)$': '<rootDir>/../../../libs/$1',
  },
} as Config;
