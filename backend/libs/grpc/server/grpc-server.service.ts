import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';

export interface GrpcServerConfig {
  package: string;
  protoPath: string;
  url?: string;
  port?: number;
}

@Injectable()
export class GrpcServerService {
  private readonly logger = new Logger(GrpcServerService.name);

  constructor(private configService: ConfigService) {}

  createServerOptions(config: GrpcServerConfig): MicroserviceOptions {
    const url = config.url || `0.0.0.0:${config.port}`;
    
    return {
      transport: Transport.GRPC,
      options: {
        package: config.package,
        protoPath: join(process.cwd(), 'dist/libs/proto', config.protoPath),
        url,
        loader: {
          keepCase: true,
          longs: String,
          enums: String,
          defaults: true,
          oneofs: true,
        },
        maxReceiveMessageLength: 4 * 1024 * 1024, // 4MB
        maxSendMessageLength: 4 * 1024 * 1024, // 4MB
      },
    };
  }

  createAuthServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'auth',
      protoPath: 'auth-service/auth.proto',
      port: parseInt(this.configService.get('AUTH_SERVICE_PORT', '50051'), 10),
    });
  }

  createAdminServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'admin',
      protoPath: 'admin-service/admin.proto',
      port: parseInt(this.configService.get('ADMIN_SERVICE_PORT', '50052'), 10),
    });
  }

  createCameraServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'camera',
      protoPath: 'camera-service/camera.proto',
      port: parseInt(this.configService.get('CAMERA_SERVICE_PORT', '50056'), 10),
    });
  }

  createPartnerServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'partner',
      protoPath: 'partner-service/partner.proto',
      port: parseInt(this.configService.get('PARTNER_SERVICE_PORT', '50054'), 10),
    });
  }

  createBullmqServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'bullmq',
      protoPath: 'bullmq-service/bullmq.proto',
      port: parseInt(this.configService.get('BULLMQ_SERVICE_PORT', '50055'), 10),
    });
  }

  createWzaMonitorServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'wza_monitor',
      protoPath: 'wza-monitor-service/wza-monitor.proto',
      port: parseInt(this.configService.get('WZA_MONITOR_SERVICE_PORT', '50057'), 10),
    });
  }

  createMediaRouterServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'media_router',
      protoPath: 'media-router-service/media-router.proto',
      port: parseInt(this.configService.get('MEDIA_ROUTER_GRPC_PORT', '50058'), 10),
    });
  }

}
