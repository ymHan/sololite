import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GrpcServerService } from './grpc-server.service';

@Module({
  imports: [ConfigModule],
  providers: [GrpcServerService],
  exports: [GrpcServerService],
})
export class GrpcServerModule {}
