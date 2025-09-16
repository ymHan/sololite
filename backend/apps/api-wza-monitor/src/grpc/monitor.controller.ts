import { Controller } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { BestNodeService } from '../services/best-node.services';

type Req = { partner_id?: string; app?: string; protocol?: string; max_age_sec?: number };
type NodeListReq = {
  partner_id?: string;
  app?: string;
  protocol?: string;
  max_age_sec?: number;
  limit?: number;
};
type NodeHealthReq = { node_id: string };
type MetricReq = { node_id: string; hours?: number };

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

type NodeHealth = {
  node_id: string;
  node_name: string;
  health: string;
  cpu_pct: number;
  mem_pct: number;
  router_score: number;
  live_streams: number;
  collected_at_iso: string;
};

type MetricData = {
  collected_at_iso: string;
  cpu_pct: number;
  mem_pct: number;
  nic_out_mbps: number;
  nic_in_mbps: number;
  disk_iowait_pct: number;
  live_streams: number;
  vod_sessions: number;
  http_sessions: number;
  rtmp_sessions: number;
  health: string;
};

@Controller()
export class WzaMonitorController {
  constructor(private readonly _svc: BestNodeService) {
    // TODO: 실제 구현에서 _svc 사용
  }

  @GrpcMethod('WzaMonitor', 'GetBestNode')
  async getBestNode(req: Req): Promise<{ node: BestNode }> {
    const partnerId = req.partner_id || null;
    const app = req.app || 'live';
    const protocol = req.protocol || 'rtmp';
    const maxAge = req.max_age_sec && req.max_age_sec > 0 ? req.max_age_sec : 30;

    const row = await this._svc.pickBestNode({ partnerId, _app: app, _protocol: protocol, maxAge });
    if (!row) {
      throw new RpcException({ code: 9, message: 'ROUTE01: no eligible node' });
    }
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
        maintenance_until: row.maintenance_until
          ? new Date(row.maintenance_until).toISOString()
          : null,
        max_sessions: row.max_sessions ? Number(row.max_sessions) : null,
        max_egress_mbps: row.max_egress_mbps ? Number(row.max_egress_mbps) : null,
      },
    };
  }

  @GrpcMethod('WzaMonitor', 'GetNodeList')
  async getNodeList(req: NodeListReq): Promise<{ nodes: BestNode[] }> {
    const partnerId = req.partner_id || null;
    const app = req.app || 'live';
    const protocol = req.protocol || 'rtmp';
    const maxAge = req.max_age_sec && req.max_age_sec > 0 ? req.max_age_sec : 30;
    const limit = req.limit && req.limit > 0 ? req.limit : 10;

    const rows = await this._svc.getCandidateNodes({
      partnerId,
      _app: app,
      _protocol: protocol,
      maxAge,
      limit,
    });

    const nodes = rows.map((row) => ({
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
      maintenance_until: row.maintenance_until
        ? new Date(row.maintenance_until).toISOString()
        : null,
      max_sessions: row.max_sessions ? Number(row.max_sessions) : null,
      max_egress_mbps: row.max_egress_mbps ? Number(row.max_egress_mbps) : null,
    }));

    return { nodes };
  }

  @GrpcMethod('WzaMonitor', 'GetNodeHealth')
  async getNodeHealth(req: NodeHealthReq): Promise<NodeHealth> {
    const nodeId = req.node_id;
    const health = await this._svc.getNodeHealth(nodeId);

    return {
      node_id: health.node_id,
      node_name: health.node_name,
      health: health.health,
      cpu_pct: Number(health.cpu_pct),
      mem_pct: Number(health.mem_pct),
      router_score: Number(health.router_score),
      live_streams: Number(health.live_streams),
      collected_at_iso: health.collected_at
        ? new Date(health.collected_at).toISOString()
        : new Date().toISOString(),
    };
  }

  @GrpcMethod('WzaMonitor', 'GetNodeMetrics')
  async getNodeMetrics(
    req: MetricReq,
  ): Promise<{ node_id: string; node_name: string; metrics: MetricData[] }> {
    const nodeId = req.node_id;
    const hours = req.hours && req.hours > 0 ? req.hours : 24;

    const result = await this._svc.getNodeMetrics(nodeId, hours);

    const metrics = result.metrics.map((metric) => ({
      collected_at_iso: new Date(metric.collected_at).toISOString(),
      cpu_pct: Number(metric.cpu_pct),
      mem_pct: Number(metric.mem_pct),
      nic_out_mbps: Number(metric.nic_out_mbps),
      nic_in_mbps: Number(metric.nic_in_mbps),
      disk_iowait_pct: Number(metric.disk_iowait_pct),
      live_streams: Number(metric.live_streams),
      vod_sessions: Number(metric.vod_sessions),
      http_sessions: Number(metric.http_sessions),
      rtmp_sessions: Number(metric.rtmp_sessions),
      health: metric.health,
    }));

    return {
      node_id: result.node_id,
      node_name: result.node_name,
      metrics,
    };
  }
}
