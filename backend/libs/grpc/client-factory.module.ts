import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { makeGrpcOptions } from './util/grpc.util';
import { GRPC_ADMIN, GRPC_AUTH, GRPC_CAMERA, GRPC_PARTNER, GRPC_QUEUE } from 'libs/grpc/tokens';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: GRPC_ADMIN,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) =>
          makeGrpcOptions('admin.proto', 'admin', cs.get('grpc.admin.url')),
      },
      {
        name: GRPC_AUTH,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) =>
          makeGrpcOptions('auth.proto', 'auth', cs.get('grpc.auth.url')),
      },
      {
        name: GRPC_CAMERA,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) =>
          makeGrpcOptions('camera.proto', 'camera', cs.get('grpc.camera.url')),
      },
      {
        name: GRPC_PARTNER,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) =>
          makeGrpcOptions('partner.proto', 'partner', cs.get('grpc.partner.url')),
      },
      {
        name: GRPC_QUEUE,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) =>
          makeGrpcOptions('queue.proto', 'queue', cs.get('grpc.queue.url')),
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class GrpcClientFactoryModule {}
