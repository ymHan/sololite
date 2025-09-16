import baseConfig from '../../eslint.config.mjs';

export default [
  ...baseConfig,
  {
    ignores: [
      'dist/**/*', 
      'src/**/*.spec.ts', 
      'src/**/*.test.ts', 
      'src/**/*.e2e-spec.ts', 
      'src/test-setup.ts', 
      'jest.config.ts', 
      'temp_test_files/**/*', 
      '*.spec.ts', 
      '*.test.ts', 
      '*.e2e-spec.ts', 
      'test-setup.ts',
      '**/*.spec.ts',
      '**/*.test.ts', 
      '**/*.e2e-spec.ts',
      '**/test-setup.ts',
      '**/jest.config.ts'
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        global: 'readonly',
        module: 'readonly',
        require: 'readonly',
        exports: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': 'off',
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      'no-unused-vars': 'off',
    },
  },
  {
    files: ['**/*.js', '**/*.jsx'],
    rules: {},
  },
];
