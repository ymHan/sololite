import tseslint from 'typescript-eslint';
import prettier from 'eslint-plugin-prettier';
import js from '@eslint/js';

export default [
  // 기본 JS 추천 규칙
  js.configs.recommended,

  // Typescript ESLint 추천 규칙
  ...tseslint.configs.recommended,

  // 프로젝트 공통 규칙
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        parser: './tsconfig.json',
        sourceType: 'module',
      },
    },
    plugins: {
      prettier,
    },
    rules: {
      // prettier 연동
      'prettier/prettier': 'error',

      //NestJS/TypeScript 친화적 커스텀 규칙
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
];
