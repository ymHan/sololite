import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RpcException } from '@nestjs/microservices';

type PickArgs = { partnerId: string | null; _app: string; _protocol: string; maxAge: number };

@Injectable()
export class BestNodeService {
  constructor(private readonly _db: DataSource) {
    // TODO: 실제 구현에서 _db 사용
  }

  async pickBestNode({ partnerId, _app, _protocol, maxAge }: PickArgs) {
    // app, protocol은 확장 포인트. 현재는 점수 기반으로만 선택.
    // TODO: app과 protocol에 따른 필터링 로직 추가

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
    const rows = await this._db.query(sql, [partnerId, maxAge]);
    if (!rows?.length) {
      throw new RpcException({ code: 9, message: 'ROUTE01: no eligible node' }); // FAILED_PRECONDITION
    }
    return rows[0];
  }

  /**
   * 여러 노드 후보 조회 (로드밸런싱용)
   * TODO: app과 protocol에 따른 필터링 로직 추가
   */
  async getCandidateNodes({
    partnerId,
    _app,
    _protocol,
    maxAge,
    limit,
  }: {
    partnerId: string | null;
    _app: string;
    _protocol: string;
    maxAge: number;
    limit: number;
  }) {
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
      LIMIT $3;
    `;
    return await this._db.query(sql, [partnerId, maxAge, limit]);
  }

  /**
   * 노드 헬스 정보 조회
   */
  async getNodeHealth(nodeId: string) {
    const sql = `
      SELECT n.id AS node_id,
             n.name AS node_name,
             ml.health,
             ml.cpu_pct,
             ml.mem_pct,
             ml.router_score,
             ml.live_streams,
             ml.collected_at
      FROM   public.wowza_node n
      JOIN   public.wowza_metric_latest ml ON ml.node_id = n.id
      WHERE  n.id = $1;
    `;
    const rows = await this._db.query(sql, [nodeId]);
    if (!rows?.length) {
      throw new Error(`Node ${nodeId} not found`);
    }
    return rows[0];
  }

  /**
   * 노드 메트릭 히스토리 조회
   */
  async getNodeMetrics(nodeId: string, hours: number) {
    const sql = `
      SELECT n.id AS node_id,
             n.name AS node_name,
             m.collected_at,
             m.cpu_pct,
             m.mem_pct,
             m.nic_out_mbps,
             m.nic_in_mbps,
             m.disk_iowait_pct,
             m.live_streams,
             m.vod_sessions,
             m.http_sessions,
             m.rtmp_sessions,
             m.health
      FROM   public.wowza_node n
      JOIN   public.wowza_metric m ON m.node_id = n.id
      WHERE  n.id = $1
        AND  m.collected_at >= now() - ($2 || ' hours')::interval
      ORDER BY m.collected_at DESC;
    `;
    const rows = await this._db.query(sql, [nodeId, hours]);

    return {
      node_id: nodeId,
      node_name: rows[0]?.node_name || 'Unknown',
      metrics: rows,
    };
  }
}
