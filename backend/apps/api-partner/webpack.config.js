const { composePlugins, withNx } = require('@nx/webpack');
const path = require('path');

// Nx plugins for webpack.
module.exports = composePlugins(withNx(), (config) => {
  // Update the webpack config as needed here.
  // e.g. `config.plugins.push(new MyPlugin())`

  // Node.js 서비스로 설정
  config.target = 'node';
  config.node = {
    __dirname: false,
    __filename: false,
  };

  // 출력 설정
  config.output = {
    path: path.resolve(__dirname, '../../dist/apps/api-partner'),
    filename: 'main.js',
    clean: true,
  };

  // gRPC 및 마이크로서비스 관련 설정
  config.externals = {
    'grpc': 'commonjs grpc',
    '@grpc/grpc-js': 'commonjs @grpc/grpc-js',
    '@grpc/proto-loader': 'commonjs @grpc/proto-loader',
    // NestJS 마이크로서비스 선택적 의존성들
    'nats': 'commonjs nats',
    'amqplib': 'commonjs amqplib',
    'amqp-connection-manager': 'commonjs amqp-connection-manager',
    'kafkajs': 'commonjs kafkajs',
    'mqtt': 'commonjs mqtt',
  };

  return config;
});
