import { MicroserviceOptions, Transport } from '@nestjs/microservices';

export class ServerFactory {
  static createAuthServerOptions(): MicroserviceOptions {
    return {
      transport: Transport.GRPC,
      options: {
        package: 'auth',
        protoPath: 'libs/proto/auth-service/auth.proto',
        url: `0.0.0.0:${process.env['AUTH_SERVICE_PORT'] || 50051}`,
      },
    };
  }

  static createAdminServerOptions(): MicroserviceOptions {
    return {
      transport: Transport.GRPC,
      options: {
        package: 'admin',
        protoPath: 'libs/proto/admin-service/admin.proto',
        url: `0.0.0.0:${process.env['ADMIN_SERVICE_PORT'] || 50052}`,
      },
    };
  }
}
