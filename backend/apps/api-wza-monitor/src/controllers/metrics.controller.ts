import { Controller, Get, Post, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { MetricCollectorService } from '../services/metric-collector.service';

@ApiTags('metrics')
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricCollectorService: MetricCollectorService) {}

  @Get('nodes')
  @ApiOperation({ summary: '활성 노드 목록 조회' })
  @ApiResponse({ status: 200, description: '활성 노드 목록' })
  async getActiveNodes() {
    // TODO: 실제 구현에서 활성 노드 목록 반환
    return {
      nodes: [
        {
          id: 1,
          name: 'node-1',
          host: 'node1.example.com',
          apiPort: 8088,
          status: 'active',
        },
        {
          id: 2,
          name: 'node-2',
          host: 'node2.example.com',
          apiPort: 8088,
          status: 'active',
        },
      ],
    };
  }

  @Post('collect/:nodeId')
  @ApiOperation({ summary: '특정 노드의 메트릭 수집 시작' })
  @ApiParam({ name: 'nodeId', description: '노드 ID' })
  @ApiResponse({ status: 200, description: '메트릭 수집 시작됨' })
  async collectMetrics(@Param('nodeId') nodeId: string) {
    // TODO: 실제 구현에서 특정 노드의 메트릭 수집 시작
    return {
      message: `메트릭 수집이 시작되었습니다. 노드 ID: ${nodeId}`,
      nodeId: parseInt(nodeId),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('latest/:nodeId')
  @ApiOperation({ summary: '특정 노드의 최신 메트릭 조회' })
  @ApiParam({ name: 'nodeId', description: '노드 ID' })
  @ApiResponse({ status: 200, description: '최신 메트릭 데이터' })
  async getLatestMetrics(@Param('nodeId') nodeId: string) {
    // TODO: 실제 구현에서 최신 메트릭 데이터 반환
    return {
      nodeId: parseInt(nodeId),
      timestamp: new Date().toISOString(),
      metrics: {
        cpu_pct: 25.5,
        mem_pct: 60.2,
        nic_out_mbps: 100.5,
        nic_in_mbps: 50.3,
        live_streams: 5,
        health: 'ok',
      },
    };
  }

  @Get('history/:nodeId')
  @ApiOperation({ summary: '특정 노드의 메트릭 히스토리 조회' })
  @ApiParam({ name: 'nodeId', description: '노드 ID' })
  @ApiQuery({ name: 'hours', description: '조회할 시간 범위 (시간)', required: false })
  @ApiResponse({ status: 200, description: '메트릭 히스토리 데이터' })
  async getMetricsHistory(@Param('nodeId') nodeId: string, @Query('hours') hours?: string) {
    const hoursNum = hours ? parseInt(hours) : 24;

    // TODO: 실제 구현에서 메트릭 히스토리 반환
    return {
      nodeId: parseInt(nodeId),
      hours: hoursNum,
      timestamp: new Date().toISOString(),
      metrics: [
        {
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          cpu_pct: 25.5,
          mem_pct: 60.2,
          live_streams: 5,
        },
        {
          timestamp: new Date(Date.now() - 1800000).toISOString(),
          cpu_pct: 30.1,
          mem_pct: 65.8,
          live_streams: 7,
        },
        {
          timestamp: new Date().toISOString(),
          cpu_pct: 28.3,
          mem_pct: 62.1,
          live_streams: 6,
        },
      ],
    };
  }
}
