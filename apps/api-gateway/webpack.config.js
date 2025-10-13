const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');

module.exports = {
  output: {
    path: join(__dirname, '../../dist/apps/api-gateway'),
  },
  resolve: {
    alias: {
      '@libs/shared': join(__dirname, '../../libs/shared'),
      '@libs/config': join(__dirname, '../../libs/config'),
      '@libs/database': join(__dirname, '../../libs/database'),
      '@libs/auth': join(__dirname, '../../libs/auth'),
      '@libs/grpc': join(__dirname, '../../libs/grpc'),
      '@libs/saga': join(__dirname, '../../libs/saga'),
      '@libs/entities': join(__dirname, '../../libs/entities'),
      '@libs/proto': join(__dirname, '../../libs/proto'),
      '@libs/generated': join(__dirname, '../../libs/generated'),
    },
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
