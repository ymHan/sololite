import { Injectable, Inject, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { Observable } from 'rxjs';

/**
 * gRPC 클라이언트 서비스
 * 
 * 마이크로서비스 간 통신을 위한 gRPC 클라이언트를 관리하는 서비스입니다.
 * 각 서비스별로 클라이언트 인스턴스를 생성하고 관리하며,
 * 서비스 간의 통신을 위한 인터페이스를 제공합니다.
 * 
 * @Injectable
 * @implements OnModuleInit
 * @implements OnModuleDestroy
 * 
 * @example
 * ```typescript
 * // 서비스에서 사용
 * constructor(private grpcClient: GrpcClientService) {}
 * 
 * async getUser(id: string) {
 *   const authService = this.grpcClient.getAuthService();
 *   return authService.getUser({ id }).toPromise();
 * }
 * ```
 */
@Injectable()
export class GrpcClientService implements OnModuleInit, OnModuleDestroy {
  /** 인증 서비스 클라이언트 */
  private authService: any;
  /** 관리자 서비스 클라이언트 */
  private adminService: any;
  /** 카메라 서비스 클라이언트 */
  private cameraService: any;
  /** 파트너 서비스 클라이언트 */
  private partnerService: any;
  /** BullMQ 서비스 클라이언트 */
  private bullmqService: any;
  /** 미디어 라우터 서비스 클라이언트 */
  private mediaRouterService: any;

  /**
   * 생성자
   * 
   * 각 서비스별 gRPC 클라이언트를 주입받습니다.
   * 
   * @param authClient 인증 서비스 클라이언트
   * @param adminClient 관리자 서비스 클라이언트
   * @param cameraClient 카메라 서비스 클라이언트
   * @param partnerClient 파트너 서비스 클라이언트
   * @param bullmqClient BullMQ 서비스 클라이언트
   * @param mediaRouterClient 미디어 라우터 서비스 클라이언트
   */
  constructor(
    @Inject('AUTH_SERVICE') private authClient: ClientGrpc,
    @Inject('ADMIN_SERVICE') private adminClient: ClientGrpc,
    @Inject('CAMERA_SERVICE') private cameraClient: ClientGrpc,
    @Inject('PARTNER_SERVICE') private partnerClient: ClientGrpc,
    @Inject('BULLMQ_SERVICE') private bullmqClient: ClientGrpc,
    @Inject('MEDIA_ROUTER_SERVICE') private mediaRouterClient: ClientGrpc,
  ) {}

  /**
   * 모듈 초기화 시 호출
   * 
   * 각 클라이언트에서 실제 서비스 인스턴스를 가져와 저장합니다.
   * 이 메서드는 NestJS의 OnModuleInit 인터페이스를 구현합니다.
   */
  onModuleInit() {
    this.authService = this.authClient.getService('AuthService');
    this.adminService = this.adminClient.getService('AdminService');
    this.cameraService = this.cameraClient.getService('CameraService');
    this.partnerService = this.partnerClient.getService('PartnerService');
    this.bullmqService = this.bullmqClient.getService('BullMQService');
    this.mediaRouterService = this.mediaRouterClient.getService('MediaRouterService');
  }

  /**
   * 모듈 종료 시 호출
   * 
   * 필요한 경우 리소스 정리를 수행합니다.
   * 현재는 특별한 정리 작업이 필요하지 않습니다.
   */
  onModuleDestroy() {
    // Cleanup if needed
  }

  /**
   * 인증 서비스 인스턴스 반환
   * 
   * @returns {any} 인증 서비스 인스턴스
   * @description 사용자 인증, 권한 관리 등의 기능을 제공하는 서비스
   */
  getAuthService() {
    return this.authService;
  }

  /**
   * 관리자 서비스 인스턴스 반환
   * 
   * @returns {any} 관리자 서비스 인스턴스
   * @description 시스템 관리자 기능을 제공하는 서비스
   */
  getAdminService() {
    return this.adminService;
  }

  /**
   * 카메라 서비스 인스턴스 반환
   * 
   * @returns {any} 카메라 서비스 인스턴스
   * @description 카메라 디바이스 관리 기능을 제공하는 서비스
   */
  getCameraService() {
    return this.cameraService;
  }

  /**
   * 파트너 서비스 인스턴스 반환
   * 
   * @returns {any} 파트너 서비스 인스턴스
   * @description 파트너 조직 관리 기능을 제공하는 서비스
   */
  getPartnerService() {
    return this.partnerService;
  }

  /**
   * BullMQ 서비스 인스턴스 반환
   * 
   * @returns {any} BullMQ 서비스 인스턴스
   * @description 작업 큐 관리 기능을 제공하는 서비스
   */
  getBullmqService() {
    return this.bullmqService;
  }

  /**
   * 미디어 라우터 서비스 인스턴스 반환
   * 
   * @returns {any} 미디어 라우터 서비스 인스턴스
   * @description 미디어 스트림 라우팅 기능을 제공하는 서비스
   */
  getMediaRouterService() {
    return this.mediaRouterService;
  }

  /**
   * 서비스 이름으로 서비스 인스턴스 반환
   * 
   * @param serviceName 서비스 이름 (소문자)
   * @returns {any} 해당 서비스 인스턴스
   * @throws {Error} 알 수 없는 서비스 이름인 경우
   * 
   * @example
   * ```typescript
   * const service = grpcClient.getService('auth');
   * const user = await service.getUser({ id: '123' }).toPromise();
   * ```
   */
  getService(serviceName: string) {
    switch (serviceName.toLowerCase()) {
      case 'auth':
        return this.getAuthService();
      case 'admin':
        return this.getAdminService();
      case 'camera':
        return this.getCameraService();
      case 'partner':
        return this.getPartnerService();
      case 'bullmq':
        return this.getBullmqService();
      case 'media_router':
        return this.getMediaRouterService();
      default:
        throw new Error(`Unknown service: ${serviceName}`);
    }
  }
}
