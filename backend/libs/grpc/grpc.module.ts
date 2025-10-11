import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { join } from 'path';
import { GrpcClientService } from './client';

@Module({
  imports: [
    ConfigModule,
    // Auth Service Client
    ClientsModule.registerAsync([
      {
        name: 'AUTH_SERVICE',
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: 'auth',
            protoPath: join(process.cwd(), 'dist/libs/proto/auth-service/auth.proto'),
            url: configService.get('AUTH_GRPC_URL', 'localhost:50052'),
            loader: {
              keepCase: true,
              longs: String,
              enums: String,
              defaults: true,
              oneofs: true,
            },
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'ADMIN_SERVICE',
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: 'admin',
            protoPath: join(process.cwd(), 'dist/libs/proto/admin-service/admin.proto'),
            url: configService.get('ADMIN_GRPC_URL', 'localhost:50051'),
            loader: {
              keepCase: true,
              longs: String,
              enums: String,
              defaults: true,
              oneofs: true,
            },
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'CAMERA_SERVICE',
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: 'camera',
            protoPath: join(process.cwd(), 'dist/libs/proto/camera-service/camera.proto'),
            url: configService.get('CAMERA_GRPC_URL', 'localhost:50054'),
            loader: {
              keepCase: true,
              longs: String,
              enums: String,
              defaults: true,
              oneofs: true,
            },
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'PARTNER_SERVICE',
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: 'partner',
            protoPath: join(process.cwd(), 'dist/libs/proto/partner-service/partner.proto'),
            url: configService.get('PARTNER_GRPC_URL', 'localhost:50056'),
            loader: {
              keepCase: true,
              longs: String,
              enums: String,
              defaults: true,
              oneofs: true,
            },
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'BULLMQ_SERVICE',
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: 'bullmq',
            protoPath: join(process.cwd(), 'dist/libs/proto/bullmq-service/bullmq.proto'),
            url: configService.get('BULLMQ_GRPC_URL', 'localhost:50053'),
            loader: {
              keepCase: true,
              longs: String,
              enums: String,
              defaults: true,
              oneofs: true,
            },
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'MEDIA_ROUTER_SERVICE',
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: 'media_router',
            protoPath: join(
              process.cwd(),
              'dist/libs/proto/media-router-service/media-router.proto',
            ),
            url: configService.get('MEDIA_ROUTER_GRPC_URL', 'localhost:50055'),
            loader: {
              keepCase: true,
              longs: String,
              enums: String,
              defaults: true,
              oneofs: true,
            },
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  providers: [GrpcClientService],
  exports: [ClientsModule, GrpcClientService],
})
export class GrpcModule {}
