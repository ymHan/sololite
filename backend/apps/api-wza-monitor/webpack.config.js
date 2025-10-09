const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = {
  output: {
    path: join(__dirname, '../../dist/apps/api-wza-monitor'),
    clean: true,
  },
  cache: {
    type: 'filesystem',
    buildDependencies: {
      config: [__filename],
    },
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
    new CopyPlugin({
      patterns: [
        {
          from: '../../libs/proto/wza-monitor-service/*.proto',
          to: '../../dist/libs/proto/wza-monitor-service/[name][ext]',
          context: __dirname,
          noErrorOnMissing: false,
          force: true,
        },
      ],
      options: {
        concurrency: 1,
      },
    }),
  ],
  ignoreWarnings: [/.*/, /Module not found/],
};
