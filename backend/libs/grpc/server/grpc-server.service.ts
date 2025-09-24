import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';

/**
 * gRPC 서버 설정 인터페이스
 * 
 * @interface GrpcServerConfig
 */
export interface GrpcServerConfig {
  /** 프로토콜 버퍼 패키지명 */
  package: string;
  /** 프로토콜 버퍼 파일 경로 */
  protoPath: string;
  /** 서버 URL (선택사항) */
  url?: string;
  /** 서버 포트 (선택사항) */
  port?: number;
}

/**
 * gRPC 서버 서비스
 * 
 * 각 마이크로서비스의 gRPC 서버 설정을 생성하고 관리하는 서비스입니다.
 * 프로토콜 버퍼 파일을 기반으로 서버 옵션을 구성하며,
 * 각 서비스별로 적절한 설정을 제공합니다.
 * 
 * @Injectable
 * 
 * @example
 * ```typescript
 * // main.ts에서 사용
 * const app = await NestFactory.create(AppModule);
 * const grpcServer = app.get(GrpcServerService);
 * 
 * app.connectMicroservice(grpcServer.createAuthServerOptions());
 * await app.startAllMicroservices();
 * ```
 */
@Injectable()
export class GrpcServerService {
  /** 로거 인스턴스 */
  private readonly logger = new Logger(GrpcServerService.name);

  /**
   * 생성자
   * 
   * @param configService 설정 서비스 인스턴스
   */
  constructor(private configService: ConfigService) {}

  /**
   * 일반적인 gRPC 서버 옵션 생성
   * 
   * @param config 서버 설정 정보
   * @returns {MicroserviceOptions} NestJS 마이크로서비스 옵션
   * 
   * @example
   * ```typescript
   * const options = this.createServerOptions({
   *   package: 'auth',
   *   protoPath: 'auth-service/auth.proto',
   *   port: 50051
   * });
   * ```
   */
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

  /**
   * 인증 서비스용 gRPC 서버 옵션 생성
   * 
   * @returns {MicroserviceOptions} 인증 서비스 서버 옵션
   * @description 사용자 인증, 권한 관리 등의 기능을 제공하는 서비스
   */
  createAuthServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'auth',
      protoPath: 'auth-service/auth.proto',
      port: parseInt(this.configService.get('AUTH_SERVICE_PORT', '50051'), 10),
    });
  }

  /**
   * 관리자 서비스용 gRPC 서버 옵션 생성
   * 
   * @returns {MicroserviceOptions} 관리자 서비스 서버 옵션
   * @description 시스템 관리자 기능을 제공하는 서비스
   */
  createAdminServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'admin',
      protoPath: 'admin-service/admin.proto',
      port: parseInt(this.configService.get('ADMIN_SERVICE_PORT', '50052'), 10),
    });
  }

  /**
   * 카메라 서비스용 gRPC 서버 옵션 생성
   * 
   * @returns {MicroserviceOptions} 카메라 서비스 서버 옵션
   * @description 카메라 디바이스 관리 기능을 제공하는 서비스
   */
  createCameraServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'camera',
      protoPath: 'camera-service/camera.proto',
      port: parseInt(this.configService.get('CAMERA_SERVICE_PORT', '50056'), 10),
    });
  }

  /**
   * 파트너 서비스용 gRPC 서버 옵션 생성
   * 
   * @returns {MicroserviceOptions} 파트너 서비스 서버 옵션
   * @description 파트너 조직 관리 기능을 제공하는 서비스
   */
  createPartnerServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'partner',
      protoPath: 'partner-service/partner.proto',
      port: parseInt(this.configService.get('PARTNER_SERVICE_PORT', '50054'), 10),
    });
  }

  /**
   * BullMQ 서비스용 gRPC 서버 옵션 생성
   * 
   * @returns {MicroserviceOptions} BullMQ 서비스 서버 옵션
   * @description 작업 큐 관리 기능을 제공하는 서비스
   */
  createBullmqServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'bullmq',
      protoPath: 'bullmq-service/bullmq.proto',
      port: parseInt(this.configService.get('BULLMQ_SERVICE_PORT', '50055'), 10),
    });
  }

  /**
   * WZA 모니터 서비스용 gRPC 서버 옵션 생성
   * 
   * @returns {MicroserviceOptions} WZA 모니터 서비스 서버 옵션
   * @description Wowza 서버 모니터링 기능을 제공하는 서비스
   */
  createWzaMonitorServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'wza_monitor',
      protoPath: 'wza-monitor-service/wza-monitor.proto',
      port: parseInt(this.configService.get('WZA_MONITOR_SERVICE_PORT', '50057'), 10),
    });
  }

  /**
   * 미디어 라우터 서비스용 gRPC 서버 옵션 생성
   * 
   * @returns {MicroserviceOptions} 미디어 라우터 서비스 서버 옵션
   * @description 미디어 스트림 라우팅 기능을 제공하는 서비스
   */
  createMediaRouterServerOptions(): MicroserviceOptions {
    return this.createServerOptions({
      package: 'media_router',
      protoPath: 'media-router-service/media-router.proto',
      port: parseInt(this.configService.get('MEDIA_ROUTER_GRPC_PORT', '50058'), 10),
    });
  }

}
