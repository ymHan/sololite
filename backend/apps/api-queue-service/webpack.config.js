// apps/api-queue-service/webpack.config.js
const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin.js');
const { join, resolve } = require('path');
const nodeExternals = require('webpack-node-externals');

// Nx 호환성을 위해 CommonJS 사용, __dirname 대신 process.cwd() 사용
const projectRoot = process.cwd();

module.exports = {
  mode: 'development',               // 필요시 'production'
  target: 'node',
  entry: './src/main.ts',
  output: {
    path: join(projectRoot, 'dist/apps/api-queue-service'),
    filename: 'main.js',
    clean: true,                    // 빌드 시 dist 정리
  },
  devtool: 'source-map',            // 디버깅 편의
  externalsPresets: { node: true }, // Node 내장 모듈은 번들 제외
  externals: [
    nodeExternals({
      allowlist: [/@nx\/webpack/],  // Nx 플러그인은 번들 허용
    }),
  ],
  resolve: {
    extensions: ['.ts', '.js'],
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',              // Nx가 tsconfig 기반 컴파일
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: true,    // dist에 package.json 생성
    }),
  ],
};
