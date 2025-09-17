const { composePlugins, withNx } = require('@nx/webpack');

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

  // gRPC 관련 설정
  config.externals = {
    'grpc': 'commonjs grpc',
    '@grpc/grpc-js': 'commonjs @grpc/grpc-js',
    '@grpc/proto-loader': 'commonjs @grpc/proto-loader',
  };

  return config;
});