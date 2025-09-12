import js from '@eslint/js';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import prettier from 'eslint-plugin-prettier';
import prettierConfig from 'eslint-config-prettier';

export default [
  // 무시 경로
  { ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'] },

  // 기본 JS 추천 규칙
  js.configs.recommended,

  // prettier 충돌 끄기
  prettierConfig,

  //TS 규칙
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        // 타입체크 기반 규칙을 쓰려면 다음 두 줄을 활성황
        // project: ['./tsconfig.json'],
        // tsconfigRootDir: new URL('.', import.meta.url),
        sourceType: 'module',
        ecmaVersion: 'latest',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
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
