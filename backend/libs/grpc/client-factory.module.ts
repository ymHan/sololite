// apps/api-gateway/src/grpc/grpc-client-factory.module.ts (예시 파일명)
import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { makeGrpcOptions } from './util/grpc.util';
import { GRPC_ADMIN, GRPC_AUTH, GRPC_CAMERA, GRPC_MEDIA, GRPC_PARTNER, GRPC_QUEUE } from './tokens';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: GRPC_ADMIN,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) => {
          const url = cs.get('ADMIN_SERVICE_URL') || process.env.ADMIN_SERVICE_URL || 'localhost:50051';
          if (!url) throw new Error('ADMIN_SERVICE_URL configuration is required');
          // ⬇️ 디렉터리명만 넘김
          return makeGrpcOptions('admin-service', 'admin', url);
        },
      },
      {
        name: GRPC_AUTH,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) => {
          const url = cs.get('AUTH_SERVICE_URL') || process.env.AUTH_SERVICE_URL || 'localhost:50052';
          if (!url) throw new Error('AUTH_SERVICE_URL configuration is required');
          return makeGrpcOptions('auth-service', 'auth', url);
        },
      },
      {
        name: GRPC_CAMERA,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) => {
          const url = cs.get('CAMERA_SERVICE_URL') || process.env.CAMERA_SERVICE_URL || 'localhost:50054';
          if (!url) throw new Error('CAMERA_SERVICE_URL configuration is required');
          return makeGrpcOptions('camera-service', 'camera', url);
        },
      },
      {
        name: GRPC_PARTNER,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) => {
          const url = cs.get('PARTNER_SERVICE_URL') || process.env.PARTNER_SERVICE_URL || 'localhost:50053';
          if (!url) throw new Error('PARTNER_SERVICE_URL configuration is required');
          return makeGrpcOptions('partner-service', 'partner', url);
        },
      },
      {
        name: GRPC_QUEUE,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) => {
          const url = cs.get('QUEUE_SERVICE_URL') || process.env.QUEUE_SERVICE_URL || 'localhost:50056';
          if (!url) throw new Error('QUEUE_SERVICE_URL configuration is required');
          return makeGrpcOptions('queue-service', 'queue', url);
        },
      },
      {
        name: GRPC_MEDIA,
        inject: [ConfigService],
        useFactory: (cs: ConfigService) => {
          const url = cs.get('MEDIA_SERVICE_URL') || process.env.MEDIA_SERVICE_URL || 'localhost:50055';
          if (!url) throw new Error('MEDIA_SERVICE_URL configuration is required');
          return makeGrpcOptions('media-service', 'media', url);
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class GrpcClientFactoryModule {}
