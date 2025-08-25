const path = require('path');

// Nx 호환성을 위해 CommonJS 사용, __dirname 대신 process.cwd() 사용
const projectRoot = process.cwd();

module.exports = {
  mode: process.env.NODE_ENV || 'development',
  entry: './src/main.ts',
  target: 'node',
  output: {
    path: path.resolve(projectRoot, 'dist/apps/api-fos-controller-service'),
    filename: 'main.js',
  },
  resolve: {
    extensions: ['.ts', '.js'],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
    ],
  },
};

