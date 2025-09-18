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
    path: path.resolve(__dirname, '../../dist/apps/api-admin'),
    filename: 'main.js',
    clean: true,
  };

  // gRPC 관련 설정
  config.externals = {
    'grpc': 'commonjs grpc',
    '@grpc/grpc-js': 'commonjs @grpc/grpc-js',
    '@grpc/proto-loader': 'commonjs @grpc/proto-loader',
    // Optional microservice transport dependencies
    'kafkajs': 'commonjs kafkajs',
    'mqtt': 'commonjs mqtt',
    'nats': 'commonjs nats',
    'amqplib': 'commonjs amqplib',
    'amqp-connection-manager': 'commonjs amqp-connection-manager',
    '@nestjs/websockets/socket-module': 'commonjs @nestjs/websockets/socket-module',
    'class-transformer/storage': 'commonjs class-transformer/storage',
    // Node.js native modules
    '@mapbox/node-pre-gyp': 'commonjs @mapbox/node-pre-gyp',
    'bcrypt': 'commonjs bcrypt',
    'pg-native': 'commonjs pg-native',
    'sqlite3': 'commonjs sqlite3',
    'better-sqlite3': 'commonjs better-sqlite3',
    'mysql': 'commonjs mysql',
    'mysql2': 'commonjs mysql2',
    'oracledb': 'commonjs oracledb',
    'mssql': 'commonjs mssql',
    'mongodb': 'commonjs mongodb',
    '@google-cloud/spanner': 'commonjs @google-cloud/spanner',
    '@sap/hana-client': 'commonjs @sap/hana-client',
    'react-native-sqlite-storage': 'commonjs react-native-sqlite-storage',
    'typeorm-aurora-data-api-driver': 'commonjs typeorm-aurora-data-api-driver',
    'pg-query-stream': 'commonjs pg-query-stream',
    'sql.js': 'commonjs sql.js',
    'mock-aws-s3': 'commonjs mock-aws-s3',
    'aws-sdk': 'commonjs aws-sdk',
    'nock': 'commonjs nock',
  };

  return config;
});
