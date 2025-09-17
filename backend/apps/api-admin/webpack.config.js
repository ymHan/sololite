const { composePlugins, withNx } = require('@nx/webpack');

// Nx plugins for webpack.
module.exports = composePlugins(withNx(), (config, { options, context }) => {
  // Update the webpack config as needed here.
  // e.g. `config.plugins.push(new MyPlugin())`
  
  // Node.js 서비스로 설정
  config.target = 'node';
  config.node = {
    __dirname: false,
    __filename: false,
  };
  
  return config;
});
