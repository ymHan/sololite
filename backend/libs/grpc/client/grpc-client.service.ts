import { Injectable, Inject, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { Observable } from 'rxjs';

@Injectable()
export class GrpcClientService implements OnModuleInit, OnModuleDestroy {
  private authService: any;
  private adminService: any;
  private cameraService: any;
  private partnerService: any;
  private bullmqService: any;
  private mediaRouterService: any;

  constructor(
    @Inject('AUTH_SERVICE') private authClient: ClientGrpc,
    @Inject('ADMIN_SERVICE') private adminClient: ClientGrpc,
    @Inject('CAMERA_SERVICE') private cameraClient: ClientGrpc,
    @Inject('PARTNER_SERVICE') private partnerClient: ClientGrpc,
    @Inject('BULLMQ_SERVICE') private bullmqClient: ClientGrpc,
    @Inject('MEDIA_ROUTER_SERVICE') private mediaRouterClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.authService = this.authClient.getService('AuthService');
    this.adminService = this.adminClient.getService('AdminService');
    this.cameraService = this.cameraClient.getService('CameraService');
    this.partnerService = this.partnerClient.getService('PartnerService');
    this.bullmqService = this.bullmqClient.getService('BullMQService');
    this.mediaRouterService = this.mediaRouterClient.getService('MediaRouterService');
  }

  onModuleDestroy() {
    // Cleanup if needed
  }

  // Auth Service
  getAuthService() {
    return this.authService;
  }

  // Admin Service
  getAdminService() {
    return this.adminService;
  }

  // Camera Service
  getCameraService() {
    return this.cameraService;
  }

  // Partner Service
  getPartnerService() {
    return this.partnerService;
  }

  // BullMQ Service
  getBullmqService() {
    return this.bullmqService;
  }

  // Media Router Service
  getMediaRouterService() {
    return this.mediaRouterService;
  }

  // Generic method to get any service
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
