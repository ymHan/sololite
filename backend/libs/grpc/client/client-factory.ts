import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { join } from 'path';

export interface GrpcClientConfig {
  package: string;
  protoPath: string;
  url: string;
  options?: protoLoader.Options;
}

@Injectable()
export class GrpcClientFactory {
  private readonly logger = new Logger(GrpcClientFactory.name);

  constructor(private configService: ConfigService) {}

  createClient(config: GrpcClientConfig): unknown {
    try {
      const packageDefinition = protoLoader.loadSync(config.protoPath, {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
        ...config.options,
      });

      const proto = grpc.loadPackageDefinition(packageDefinition);
      const Client = proto[config.package] as unknown as new (
        url: string,
        credentials: grpc.ChannelCredentials,
        options?: object,
      ) => unknown;

      const client = new Client(config.url, grpc.credentials.createInsecure(), {
        'grpc.keepalive_time_ms': 30000,
        'grpc.keepalive_timeout_ms': 5000,
        'grpc.keepalive_permit_without_calls': true,
        'grpc.http2.max_pings_without_data': 0,
        'grpc.http2.min_time_between_pings_ms': 10000,
        'grpc.http2.min_ping_interval_without_data_ms': 300000,
      });

      this.logger.log(`gRPC client created for ${config.package} at ${config.url}`);
      return client;
    } catch (error) {
      this.logger.error(`Failed to create gRPC client for ${config.package}:`, error);
      throw error;
    }
  }

  createAuthClient(): unknown {
    return this.createClient({
      package: 'auth',
      protoPath: join(__dirname, '../../proto/auth-service/auth.proto'),
      url: this.configService.get('AUTH_GRPC_URL', 'localhost:50052'),
    });
  }

  createAdminClient(): unknown {
    return this.createClient({
      package: 'admin',
      protoPath: join(__dirname, '../../proto/admin-service/admin.proto'),
      url: this.configService.get('ADMIN_GRPC_URL', 'localhost:50051'),
    });
  }

  createCameraClient(): unknown {
    return this.createClient({
      package: 'camera',
      protoPath: join(__dirname, '../../proto/camera-service/camera.proto'),
      url: this.configService.get('CAMERA_GRPC_URL', 'localhost:50054'),
    });
  }

  createPartnerClient(): unknown {
    return this.createClient({
      package: 'partner',
      protoPath: join(__dirname, '../../proto/partner-service/partner.proto'),
      url: this.configService.get('PARTNER_GRPC_URL', 'localhost:50056'),
    });
  }

  createBullmqClient(): unknown {
    return this.createClient({
      package: 'bullmq',
      protoPath: join(__dirname, '../../proto/bullmq-service/bullmq.proto'),
      url: this.configService.get('BULLMQ_GRPC_URL', 'localhost:50053'),
    });
  }
}
