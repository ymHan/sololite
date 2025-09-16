import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { BestNodeService } from '../services/best-node.services';

type Req = { partner_id?: string; app?: string; protocol?: string; max_age_sec?: number };
type BestNode = {
  node_id: string; 
  node_name: string;
  ingest_domain: string; 
  playback_domain: string;
  rtmp_port: number;
  hls_port_http: number;
  hls_port_https: number;
  router_score: number; 
  live_streams: string | number; 
  egress_mbps: number; 
  collected_at_iso: string;
  drain_mode: boolean;
  maintenance_until: string | null;
  max_sessions: number | null;
  max_egress_mbps: number | null;
};

@Controller()
export class WzaMonitorController {
  constructor(private readonly svc: BestNodeService) {}

  @GrpcMethod('WzaMonitor', 'GetBestNode')
  async getBestNode(req: Req): Promise<{ node: BestNode }> {
    const partnerId = req.partner_id || null;
    const app = req.app || 'live';
    const protocol = req.protocol || 'rtmp';
    const maxAge = req.max_age_sec && req.max_age_sec > 0 ? req.max_age_sec : 30;

    const row = await this.svc.pickBestNode({ partnerId, app, protocol, maxAge });
    return {
      node: {
        node_id: row.node_id,
        node_name: row.node_name,
        ingest_domain: row.ingest_domain,
        playback_domain: row.playback_domain,
        rtmp_port: Number(row.rtmp_port),
        hls_port_http: Number(row.hls_port_http),
        hls_port_https: Number(row.hls_port_https),
        router_score: Number(row.router_score),
        live_streams: Number(row.live_streams) || 0,
        egress_mbps: Number(row.egress_mbps) || 0,
        collected_at_iso: new Date(row.collected_at).toISOString(),
        drain_mode: Boolean(row.drain_mode),
        maintenance_until: row.maintenance_until ? new Date(row.maintenance_until).toISOString() : null,
        max_sessions: row.max_sessions ? Number(row.max_sessions) : null,
        max_egress_mbps: row.max_egress_mbps ? Number(row.max_egress_mbps) : null,
      },
    };
  }
}
