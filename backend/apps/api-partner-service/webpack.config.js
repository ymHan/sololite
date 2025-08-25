const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin.js');
const { join, resolve } = require('path');

// Nx 호환성을 위해 CommonJS 사용, __dirname 대신 process.cwd() 사용
const projectRoot = process.cwd();

module.exports = {
  output: {
    path: join(projectRoot, 'dist/apps/api-partner-service'),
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
  ],
};
