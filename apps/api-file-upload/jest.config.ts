export default {
  displayName: 'api-file-upload',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/api-file-upload',
  moduleNameMapper: {
    '^@libs/(.*)$': '<rootDir>/../../libs/$1',
  },
  globals: {
    'ts-jest': {
      tsconfig: {
        types: ['jest', 'node'],
      },
    },
  },
  transformIgnorePatterns: [
    'node_modules/(?!(.*.mjs$|uuid))'
  ],
  extensionsToTreatAsEsm: ['.ts'],
};
