const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');

module.exports = {
  output: {
    path: join(__dirname, '../../dist/apps/api-gateway'),
  },
  module: {
    rules: [
      {
        test: /\.proto$/,
        use: 'ignore-loader',
      },
    ],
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
      include: ['libs/**/*'],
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
