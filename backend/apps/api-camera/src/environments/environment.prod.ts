export const environment = {
  production: true,
  apiUrl: process.env['CAMERA_SERVICE_URL'] || 'http://localhost:3006',
  grpcUrl: process.env['CAMERA_SERVICE_GRPC_URL'] || 'localhost:50056',
};
