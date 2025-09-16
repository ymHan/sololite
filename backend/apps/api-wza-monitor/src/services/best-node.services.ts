import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RpcException } from '@nestjs/microservices';

type PickArgs = { partnerId: string | null; app: string; protocol: string; maxAge: number };

@Injectable()
export class BestNodeService {
  constructor(private readonly db: DataSource) {}

  async pickBestNode({ partnerId, app, protocol, maxAge }: PickArgs) {
    // app, protocol은 확장 포인트. 현재는 점수 기반으로만 선택.
    const sql = `
      SELECT n.id AS node_id,
             n.name AS node_name,
             n.host AS ingest_domain,
             n.host AS playback_domain,
             n.rtmp_port,
             n.hls_port_http,
             n.hls_port_https,
             ml.router_score,
             ml.live_streams,
             ml.nic_out_mbps AS egress_mbps,
             ml.collected_at,
             n.drain_mode,
             n.maintenance_until,
             n.max_sessions,
             n.max_egress_mbps
      FROM   public.wowza_node n
      JOIN   public.wowza_metric_latest ml ON ml.node_id = n.id
      LEFT JOIN public.wowza_node_partner_acl a
             ON a.node_id = n.id AND a.partner_id = $1
      WHERE  n.enabled = true
        AND  n.drain_mode = false
        AND  (n.maintenance_until IS NULL OR n.maintenance_until < now())
        AND  COALESCE(a.allowed, true) = true
        AND  ml.collected_at >= now() - ($2 || ' seconds')::interval
        AND  (n.max_sessions IS NULL OR ml.live_streams < n.max_sessions)
        AND  (n.max_egress_mbps IS NULL OR ml.nic_out_mbps < n.max_egress_mbps)
      ORDER BY ml.router_score ASC, ml.collected_at DESC
      LIMIT 1;
    `;
    const rows = await this.db.query(sql, [partnerId, maxAge]);
    if (!rows?.length) {
      throw new RpcException({ code: 9, message: 'ROUTE01: no eligible node' }); // FAILED_PRECONDITION
    }
    return rows[0];
  }
}
