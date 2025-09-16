// eslint-disable-next-line @typescript-eslint/no-var-requires
const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { join } = require('path');

// eslint-disable-next-line no-undef
module.exports = {
  output: {
    // eslint-disable-next-line no-undef
    path: join(__dirname, '../../dist/apps/api-partner'),
    // eslint-disable-next-line no-undef
    ...(process.env.NODE_ENV !== 'production' && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: ['./src/assets'],
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: true,
      sourceMaps: true,
    }),
  ],
};
