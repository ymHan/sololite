import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { Transport } from '@nestjs/microservices';
import { join } from 'path';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'GRPC_SERVER',
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: configService.get('GRPC_PACKAGE_NAME') || 'default',
            protoPath: join(__dirname, '../../../proto', configService.get('GRPC_PROTO_FILE') || 'default.proto'),
            loader: { 
              keepCase: true, 
              longs: String, 
              enums: String, 
              defaults: true, 
              oneofs: true 
            },
          },
        }),
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class GrpcServerModule {}
