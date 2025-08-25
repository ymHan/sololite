import { join, dirname, resolve } from 'path';
import { NxAppWebpackPlugin } from '@nx/webpack/app-plugin.js';
import CopyWebpackPlugin from 'copy-webpack-plugin';

export default {
  output: {
    path: join(__dirname, '../../dist/apps/api-gateway'),
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: true,
    }),
    new CopyWebpackPlugin({
      patterns: [
        {
          from: resolve(__dirname, '../../libs/proto'),
          to: resolve(__dirname, '../../dist/libs/proto'),
          globOptions: { ignore: ['**/*.ts', '**/*.js', '**/*.map'] },
        },
      ],
    }),
  ],
};
