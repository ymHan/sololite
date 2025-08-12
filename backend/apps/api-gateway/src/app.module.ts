import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { getProtoPath, GRPC_PACKAGES } from '@libs/common/config/grpc';
import { PartnerController } from './partner/partner.controller';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: GRPC_PACKAGES.PARTNER,
        transport: Transport.GRPC,
        options: {
          package: GRPC_PACKAGES.PARTNER,
          protoPath: getProtoPath('partner.proto'),
          url: process.env.GRPC_URL || `0.0.0.0:50053`,
        },
      },
    ]),
  ],
  controllers: [PartnerController],
})
export class AppModule {}
