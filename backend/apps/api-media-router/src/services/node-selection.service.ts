<<<<<<< HEAD
import { Injectable, Logger } from '@nestjs/common';
=======
import { Injectable, Logger, Inject } from '@nestjs/common';
>>>>>>> fix/detacehd-20250918
import { ClientGrpc } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { ConfigService } from '@nestjs/config';

interface WzaMonitorClient {
  getBestNode(data: {
    partner_id?: string;
    app?: string;
    protocol?: string;
    max_age_sec?: number;
  }): Observable<{
    node: {
      node_id: string;
      ingest_domain: string;
      playback_domain: string;
      router_score: number;
      live_streams: number;
      egress_mbps: number;
      collected_at_iso: string;
    };
  }>;
}

@Injectable()
export class NodeSelectionService {
  private readonly logger = new Logger(NodeSelectionService.name);
  private wzaMonitorClient: WzaMonitorClient;

  constructor(
<<<<<<< HEAD
    private readonly _configService: ConfigService,
    private readonly _client: ClientGrpc,
=======
    private readonly configService: ConfigService,
    @Inject('WZA_MONITOR_CLIENT') private readonly client: ClientGrpc,
>>>>>>> fix/detacehd-20250918
  ) {}

  onModuleInit() {
    this.wzaMonitorClient = this._client.getService<WzaMonitorClient>('WzaMonitor');
  }

  /**
   * 최적 노드 선택
   */
  async selectBestNode(params: {
    partnerId: string;
    app: string;
    protocol: string;
    maxAgeSec?: number;
  }): Promise<{
    node_id: string;
    ingest_domain: string;
    playback_domain: string;
    router_score: number;
    live_streams: number;
    egress_mbps: number;
    collected_at_iso: string;
  }> {
    try {
      this.logger.debug(
        `Selecting best node for partner ${params.partnerId}, app ${params.app}, protocol ${params.protocol}`,
      );

      const response = await this.wzaMonitorClient
        .getBestNode({
          partner_id: params.partnerId,
          app: params.app,
          protocol: params.protocol,
          max_age_sec: params.maxAgeSec || 30,
        })
        .toPromise();

      if (!response?.node) {
        throw new Error('No suitable node found');
      }

      this.logger.debug(
        `Selected node ${response.node.node_id} with score ${response.node.router_score}`,
      );
      return response.node;
    } catch (error) {
      this.logger.error(`Failed to select best node:`, error);
      throw new Error(`Node selection failed: ${error.message}`);
    }
  }

  /**
   * 여러 노드 후보 조회 (로드밸런싱용)
   */
  async getCandidateNodes(params: {
    partnerId: string;
    app: string;
    protocol: string;
    maxAgeSec?: number;
    limit?: number;
  }): Promise<
    Array<{
      node_id: string;
      ingest_domain: string;
      playback_domain: string;
      router_score: number;
      live_streams: number;
      egress_mbps: number;
      collected_at_iso: string;
    }>
  > {
    try {
      // 현재는 단일 노드만 반환하지만, 향후 여러 노드 지원 가능
      const node = await this.selectBestNode(params);
      return [node];
    } catch (error) {
      this.logger.error(`Failed to get candidate nodes:`, error);
      return [];
    }
  }

  /**
   * 노드 상태 검증
   */
  async validateNodeHealth(nodeId: string): Promise<boolean> {
    try {
      // 노드 상태 확인 로직 (향후 구현)
      this.logger.debug(`Validating health for node ${nodeId}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to validate node health for ${nodeId}:`, error);
      return false;
    }
  }
}
