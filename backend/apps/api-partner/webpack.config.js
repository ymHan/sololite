const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');

module.exports = {
  output: {
    path: join(__dirname, '../../dist/apps/api-partner'),
  },
  module: {
    rules: [],
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: [],
      optimization: false,
      outputHashing: 'none',
    }),
    new CopyWebpackPlugin({
      patterns: [
        {
          from: join(__dirname, '../../libs/proto'),
          to: join(__dirname, '../../dist/libs/proto'),
        },
      ],
    }),
  ],
};
