import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { BestNodeService } from '../services/best-node.services';

@ApiTags('monitor')
@Controller('monitor')
export class MonitorController {
  constructor(private readonly bestNodeService: BestNodeService) {}

  @Get('best-node')
  @ApiOperation({ summary: '최적 노드 조회' })
  @ApiQuery({ name: 'partnerId', description: '파트너 ID', required: false })
  @ApiQuery({ name: 'app', description: '애플리케이션 이름', required: false })
  @ApiQuery({ name: 'protocol', description: '프로토콜', required: false })
  @ApiQuery({ name: 'maxAge', description: '최대 메트릭 나이 (초)', required: false })
  @ApiResponse({ status: 200, description: '최적 노드 정보' })
  async getBestNode(
    @Query('partnerId') partnerId?: string,
    @Query('app') app?: string,
    @Query('protocol') protocol?: string,
    @Query('maxAge') maxAge?: string,
  ) {
    const maxAgeNum = maxAge ? parseInt(maxAge) : 30;

    // TODO: 실제 구현에서 최적 노드 조회
    return {
      node: {
        node_id: 1,
        node_name: 'node-1',
        ingest_domain: 'ingest.example.com',
        playback_domain: 'playback.example.com',
        rtmp_port: 1935,
        hls_port_http: 80,
        hls_port_https: 443,
        drain_mode: false,
        maintenance_until: null,
        max_sessions: 1000,
        max_egress_mbps: 1000,
        router_score: 85.5,
        live_streams: 5,
        collected_at_iso: new Date().toISOString(),
      },
      partnerId: partnerId || null,
      app: app || 'live',
      protocol: protocol || 'rtmp',
      maxAge: maxAgeNum,
    };
  }

  @Get('candidate-nodes')
  @ApiOperation({ summary: '후보 노드 목록 조회' })
  @ApiQuery({ name: 'partnerId', description: '파트너 ID', required: false })
  @ApiQuery({ name: 'app', description: '애플리케이션 이름', required: false })
  @ApiQuery({ name: 'protocol', description: '프로토콜', required: false })
  @ApiQuery({ name: 'maxAge', description: '최대 메트릭 나이 (초)', required: false })
  @ApiQuery({ name: 'limit', description: '결과 제한 수', required: false })
  @ApiResponse({ status: 200, description: '후보 노드 목록' })
  async getCandidateNodes(
    @Query('partnerId') partnerId?: string,
    @Query('app') app?: string,
    @Query('protocol') protocol?: string,
    @Query('maxAge') maxAge?: string,
    @Query('limit') limit?: string,
  ) {
    const maxAgeNum = maxAge ? parseInt(maxAge) : 30;
    const limitNum = limit ? parseInt(limit) : 10;

    // TODO: 실제 구현에서 후보 노드 목록 조회
    return {
      nodes: [
        {
          node_id: 1,
          node_name: 'node-1',
          ingest_domain: 'ingest1.example.com',
          playback_domain: 'playback1.example.com',
          rtmp_port: 1935,
          hls_port_http: 80,
          hls_port_https: 443,
          drain_mode: false,
          maintenance_until: null,
          max_sessions: 1000,
          max_egress_mbps: 1000,
          router_score: 85.5,
          live_streams: 5,
          collected_at_iso: new Date().toISOString(),
        },
        {
          node_id: 2,
          node_name: 'node-2',
          ingest_domain: 'ingest2.example.com',
          playback_domain: 'playback2.example.com',
          rtmp_port: 1935,
          hls_port_http: 80,
          hls_port_https: 443,
          drain_mode: false,
          maintenance_until: null,
          max_sessions: 1000,
          max_egress_mbps: 1000,
          router_score: 78.2,
          live_streams: 3,
          collected_at_iso: new Date().toISOString(),
        },
      ],
      partnerId: partnerId || null,
      app: app || 'live',
      protocol: protocol || 'rtmp',
      maxAge: maxAgeNum,
      limit: limitNum,
    };
  }

  @Get('node-health/:nodeId')
  @ApiOperation({ summary: '특정 노드의 헬스 상태 조회' })
  @ApiQuery({ name: 'nodeId', description: '노드 ID' })
  @ApiResponse({ status: 200, description: '노드 헬스 상태' })
  async getNodeHealth(@Query('nodeId') nodeId: string) {
    // TODO: 실제 구현에서 노드 헬스 상태 조회
    return {
      node_id: nodeId,
      node_name: `node-${nodeId}`,
      health: 'ok',
      cpu_pct: 25.5,
      mem_pct: 60.2,
      router_score: 85.5,
      live_streams: 5,
      collected_at_iso: new Date().toISOString(),
    };
  }
}
