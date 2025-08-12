// apps/api-queue-service/webpack.config.js
import { NxAppWebpackPlugin } from '@nx/webpack/app-plugin';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import nodeExternals from 'webpack-node-externals';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default {
  mode: 'development',               // 필요시 'production'
  target: 'node',
  entry: './src/main.ts',
  output: {
    path: join(__dirname, '../../dist/apps/api-queue-service'),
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
      assets: ['./src/assets'],
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: true,    // dist에 package.json 생성
    }),
  ],
};
