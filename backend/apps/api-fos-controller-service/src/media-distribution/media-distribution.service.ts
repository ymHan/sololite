/**
 * 미디어 배분 서비스
 * 
 * 이 서비스는 4대의 미디어 서버(RTMP + Wowza)에 대한 로드 밸런싱을 담당합니다.
 * 
 * 주요 기능:
 * - 미디어 서버 상태 모니터링 및 헬스 체크
 * - 다양한 배분 전략 지원 (Round Robin, Least Connections, Weighted, Load-based)
 * - Wowza 서버 전용 모니터링 (WowzaMonitorService 활용)
 * - 실시간 부하 분석 및 최적화
 * - 자동 장애 감지 및 복구
 */

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { 
  MediaServerInfo, 
  MediaServerType, 
  DistributionStrategy,
  StreamRequestDto,
  StreamResponseDto,
  MediaDistributionStatusDto,
  LoadBalancingConfigDto,
  ServerStatus
} from '../common/dto/media-distribution.dto';
import { WowzaMonitorService } from '../common/services/wowza-monitor.service';

@Injectable()
export class MediaDistributionService implements OnModuleInit {
  private readonly logger = new Logger(MediaDistributionService.name);
  
  // ===== 서비스 상태 관리 =====
  /** 미디어 서버 정보를 저장하는 Map (serverId -> MediaServerInfo) */
  private mediaServers: Map<string, MediaServerInfo> = new Map();
  
  /** 현재 사용 중인 배분 전략 */
  private currentStrategy: DistributionStrategy = DistributionStrategy.ROUND_ROBIN;
  
  /** Round Robin 전략에서 사용하는 현재 인덱스 */
  private roundRobinIndex = 0;
  
  /** 서버별 가중치 정보 (Weighted 전략용) */
  private serverWeights: Map<string, number> = new Map();
  
  /** 헬스 체크 타이머 */
  private healthCheckInterval: NodeJS.Timeout;

  constructor(
    private configService: ConfigService,
    private wowzaMonitorService: WowzaMonitorService
  ) {}

  /**
   * 모듈 초기화 시 호출되는 메서드
   * 
   * - 미디어 서버 초기화
   * - 헬스 체크 타이머 시작
   */
  async onModuleInit() {
    this.initializeMediaServers();
    this.startHealthCheck();
    this.logger.log('MediaDistributionService initialized');
  }

  /**
   * 미디어 서버 초기화
   * 
   * 환경 설정에 따라 미디어 서버들을 초기화합니다.
   * - 절반은 RTMP 서버, 절반은 Wowza 서버로 구성
   * - 각 서버의 기본 설정값 설정
   * - 서버별 가중치 초기화
   */
  private initializeMediaServers() {
    const serverCount = this.configService.get<number>('environment.mediaServerCount');
    const serverEndpoints = this.configService.get<string[]>('environment.mediaServerEndpoints');
    const rtmpEndpoint = this.configService.get<string>('environment.rtmpServerEndpoint');
    const wowzaEndpoint = this.configService.get<string>('environment.wowzaServerEndpoint');

    for (let i = 0; i < serverCount; i++) {
      const serverId = `media-server-${i + 1}`;
      const isRtmp = i < Math.ceil(serverCount / 2); // 절반은 RTMP, 절반은 Wowza
      
      // 서버 기본 정보 생성
      const server: MediaServerInfo = {
        id: serverId,
        type: isRtmp ? MediaServerType.RTMP : MediaServerType.WOWZA,
        endpoint: serverEndpoints[i] || (isRtmp ? rtmpEndpoint : wowzaEndpoint),
        status: ServerStatus.HEALTHY,        // 초기 상태는 정상
        currentConnections: 0,               // 현재 연결 수 초기화
        maxConnections: 100,                 // 최대 연결 수 설정
        weight: 1,                           // 기본 가중치
        cpuUsage: 0,                         // CPU 사용률 초기화
        memoryUsage: 0,                      // 메모리 사용률 초기화
        loadScore: 0,                        // 부하 점수 초기화
        lastHealthCheck: new Date().toISOString(), // 헬스 체크 시간 설정
        consecutiveFailures: 0,              // 연속 실패 횟수 초기화
      };

      // 서버 정보 저장
      this.mediaServers.set(serverId, server);
      this.serverWeights.set(serverId, 1);
    }

    this.logger.log(`Initialized ${this.mediaServers.size} media servers`);
  }

  private startHealthCheck() {
    const interval = this.configService.get<number>('environment.healthCheckInterval') || 30000;
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, interval);
  }

  private async performHealthCheck() {
    this.logger.debug('Performing health check on media servers');
    
    for (const [serverId, server] of this.mediaServers) {
      try {
        if (server.type === MediaServerType.WOWZA) {
          // Wowza 서버는 전용 모니터링 서비스 사용
          await this.checkWowzaServerHealth(server);
        } else {
          // RTMP 서버는 기본 헬스 체크
          await this.checkRtmpServerHealth(server);
        }
      } catch (error) {
        this.logger.error(`Health check failed for server ${serverId}:`, error);
        server.status = ServerStatus.UNHEALTHY;
        server.consecutiveFailures = (server.consecutiveFailures || 0) + 1;
        this.mediaServers.set(serverId, server);
      }
    }
  }

  private async checkWowzaServerHealth(server: MediaServerInfo) {
    try {
      const wowzaStatus = await this.wowzaMonitorService.checkWowzaServerLoad(server.endpoint);
      
      // Wowza 전용 메트릭 업데이트
      if (wowzaStatus.metrics) {
        server.wowzaMetrics = wowzaStatus.metrics;
      }
      
      // 서버 상태 업데이트
      server.status = wowzaStatus.status;
      server.loadScore = wowzaStatus.loadScore;
      server.currentConnections = wowzaStatus.metrics.activeConnections;
      server.maxConnections = wowzaStatus.metrics.maxConnections;
      server.lastHealthCheck = new Date().toISOString();
      
      // 연속 실패 횟수 리셋
      if (wowzaStatus.status !== ServerStatus.OFFLINE && wowzaStatus.status !== ServerStatus.UNHEALTHY) {
        server.consecutiveFailures = 0;
      } else {
        server.consecutiveFailures = (server.consecutiveFailures || 0) + 1;
      }
      
      this.mediaServers.set(server.id, server);
      
      this.logger.debug(`Wowza server ${server.id} health check: status=${wowzaStatus.status}, loadScore=${wowzaStatus.loadScore}`);
    } catch (error) {
      this.logger.error(`Wowza health check failed for ${server.id}:`, error);
      server.status = ServerStatus.UNHEALTHY;
      server.consecutiveFailures = (server.consecutiveFailures || 0) + 1;
      this.mediaServers.set(server.id, server);
    }
  }

  private async checkRtmpServerHealth(server: MediaServerInfo) {
    try {
      // RTMP 서버는 간단한 연결 테스트
      const isHealthy = Math.random() > 0.1; // 90% 확률로 정상 (실제로는 RTMP 연결 테스트 필요)
      
      if (isHealthy) {
        server.status = ServerStatus.HEALTHY;
        server.cpuUsage = Math.floor(Math.random() * 80) + 10; // 10-90%
        server.memoryUsage = Math.floor(Math.random() * 70) + 20; // 20-90%
        server.loadScore = Math.floor(Math.random() * 50) + 10; // 10-60%
        server.consecutiveFailures = 0;
      } else {
        server.status = ServerStatus.UNHEALTHY;
        server.consecutiveFailures = (server.consecutiveFailures || 0) + 1;
      }
      
      server.lastHealthCheck = new Date().toISOString();
      this.mediaServers.set(server.id, server);
    } catch (error) {
      server.status = ServerStatus.UNHEALTHY;
      server.consecutiveFailures = (server.consecutiveFailures || 0) + 1;
      this.mediaServers.set(server.id, server);
    }
  }

  async distributeStream(streamRequest: StreamRequestDto): Promise<StreamResponseDto> {
    this.logger.log(`Distributing stream ${streamRequest.streamId} with strategy: ${streamRequest.strategy || this.currentStrategy}`);

    const strategy = streamRequest.strategy || this.currentStrategy;
    const selectedServer = this.selectServer(strategy, streamRequest);

    if (!selectedServer) {
      throw new Error('No available media server found');
    }

    // 서버 연결 수 증가
    selectedServer.currentConnections++;
    this.mediaServers.set(selectedServer.id, selectedServer);

    // 스트림 URL 생성
    const streamUrl = this.generateStreamUrl(selectedServer, streamRequest);

    const response: StreamResponseDto = {
      streamId: streamRequest.streamId,
      assignedServer: selectedServer,
      streamUrl,
      strategy,
      assignedAt: new Date().toISOString(),
    };

    this.logger.log(`Stream ${streamRequest.streamId} assigned to server ${selectedServer.id}`);
    return response;
  }

  private selectServer(strategy: DistributionStrategy, request?: StreamRequestDto): MediaServerInfo | null {
    // 건강한 서버만 필터링 (연속 실패 3회 미만)
    const healthyServers = Array.from(this.mediaServers.values())
      .filter(server => 
        server.status !== ServerStatus.OFFLINE && 
        server.status !== ServerStatus.UNHEALTHY &&
        (server.consecutiveFailures || 0) < 3 &&
        server.currentConnections < server.maxConnections
      );

    if (healthyServers.length === 0) {
      return null;
    }

    switch (strategy) {
      case DistributionStrategy.ROUND_ROBIN:
        return this.roundRobinSelection(healthyServers);
      
      case DistributionStrategy.LEAST_CONNECTIONS:
        return this.leastConnectionsSelection(healthyServers);
      
      case DistributionStrategy.WEIGHTED:
        return this.weightedSelection(healthyServers);
      
      case DistributionStrategy.LOAD_BASED:
        return this.loadBasedSelection(healthyServers);
      
      default:
        return this.roundRobinSelection(healthyServers);
    }
  }

  private roundRobinSelection(servers: MediaServerInfo[]): MediaServerInfo {
    const server = servers[this.roundRobinIndex % servers.length];
    this.roundRobinIndex = (this.roundRobinIndex + 1) % servers.length;
    return server;
  }

  private leastConnectionsSelection(servers: MediaServerInfo[]): MediaServerInfo {
    return servers.reduce((min, current) => 
      current.currentConnections < min.currentConnections ? current : min
    );
  }

  private weightedSelection(servers: MediaServerInfo[]): MediaServerInfo {
    const totalWeight = servers.reduce((sum, server) => sum + (server.weight || 1), 0);
    let random = Math.random() * totalWeight;
    
    for (const server of servers) {
      random -= (server.weight || 1);
      if (random <= 0) {
        return server;
      }
    }
    
    return servers[0]; // fallback
  }

  private loadBasedSelection(servers: MediaServerInfo[]): MediaServerInfo {
    // 부하 점수가 낮은 서버 우선 선택
    return servers.reduce((min, current) => {
      const currentLoad = current.loadScore || 0;
      const minLoad = min.loadScore || 0;
      return currentLoad < minLoad ? current : min;
    });
  }

  private generateStreamUrl(server: MediaServerInfo, request: StreamRequestDto): string {
    if (server.type === MediaServerType.RTMP) {
      return `${server.endpoint}/live/${request.streamId}`;
    } else {
      return `${server.endpoint}/live/${request.streamId}/manifest.m3u8`;
    }
  }

  async getDistributionStatus(): Promise<MediaDistributionStatusDto> {
    const servers = Array.from(this.mediaServers.values());
    const totalConnections = servers.reduce((sum, server) => sum + server.currentConnections, 0);
    const activeServers = servers.filter(server => 
      server.status === ServerStatus.HEALTHY || server.status === ServerStatus.BUSY
    ).length;

    return {
      totalServers: servers.length,
      activeServers,
      totalConnections,
      currentStrategy: this.currentStrategy,
      servers,
    };
  }

  async updateLoadBalancingConfig(config: LoadBalancingConfigDto): Promise<void> {
    this.currentStrategy = config.strategy;
    
    if (config.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.startHealthCheck();
    }

    if (config.serverWeights) {
      for (const [serverId, weight] of Object.entries(config.serverWeights)) {
        this.serverWeights.set(serverId, weight);
        const server = this.mediaServers.get(serverId);
        if (server) {
          server.weight = weight;
          this.mediaServers.set(serverId, server);
        }
      }
    }

    this.logger.log(`Load balancing configuration updated: strategy=${config.strategy}`);
  }

  async releaseStream(streamId: string, serverId: string): Promise<void> {
    const server = this.mediaServers.get(serverId);
    if (server && server.currentConnections > 0) {
      server.currentConnections--;
      this.mediaServers.set(serverId, server);
      this.logger.log(`Released stream ${streamId} from server ${serverId}`);
    }
  }

  onModuleDestroy() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
  }
}

