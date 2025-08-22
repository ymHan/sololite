import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Body, 
  Param, 
  Query,
  HttpCode,
  HttpStatus 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { MediaDistributionService } from './media-distribution.service';
import { 
  StreamRequestDto,
  StreamResponseDto,
  MediaDistributionStatusDto,
  LoadBalancingConfigDto,
  DistributionStrategy
} from '../common/dto/media-distribution.dto';

@ApiTags('media-distribution')
@Controller('media-distribution')
export class MediaDistributionController {
  constructor(private readonly mediaDistributionService: MediaDistributionService) {}

  @Post('streams')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '스트림을 미디어 서버에 배분' })
  @ApiResponse({ 
    status: 201, 
    description: '스트림이 성공적으로 배분됨',
    type: StreamResponseDto 
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async distributeStream(@Body() streamRequest: StreamRequestDto): Promise<StreamResponseDto> {
    return this.mediaDistributionService.distributeStream(streamRequest);
  }

  @Get('status')
  @ApiOperation({ summary: '미디어 배분 상태 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '미디어 배분 상태 정보',
    type: MediaDistributionStatusDto 
  })
  async getDistributionStatus(): Promise<MediaDistributionStatusDto> {
    return this.mediaDistributionService.getDistributionStatus();
  }

  @Put('config/load-balancing')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '로드 밸런싱 설정 업데이트' })
  @ApiResponse({ status: 200, description: '설정이 성공적으로 업데이트됨' })
  @ApiResponse({ status: 400, description: '잘못된 설정' })
  async updateLoadBalancingConfig(@Body() config: LoadBalancingConfigDto): Promise<void> {
    return this.mediaDistributionService.updateLoadBalancingConfig(config);
  }

  @Post('streams/:streamId/release')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '스트림 해제' })
  @ApiParam({ name: 'streamId', description: '스트림 ID' })
  @ApiParam({ name: 'serverId', description: '미디어 서버 ID' })
  @ApiResponse({ status: 200, description: '스트림이 성공적으로 해제됨' })
  @ApiResponse({ status: 404, description: '스트림을 찾을 수 없음' })
  async releaseStream(
    @Param('streamId') streamId: string,
    @Query('serverId') serverId: string
  ): Promise<void> {
    return this.mediaDistributionService.releaseStream(streamId, serverId);
  }

  @Get('servers')
  @ApiOperation({ summary: '미디어 서버 목록 조회' })
  @ApiQuery({ name: 'status', required: false, description: '서버 상태 필터 (healthy, unhealthy)' })
  @ApiQuery({ name: 'type', required: false, description: '서버 타입 필터 (rtmp, wowza)' })
  @ApiResponse({ status: 200, description: '미디어 서버 목록' })
  async getMediaServers(
    @Query('status') status?: string,
    @Query('type') type?: string
  ) {
    const distributionStatus = await this.mediaDistributionService.getDistributionStatus();
    let servers = distributionStatus.servers;

    if (status) {
      servers = servers.filter(server => server.status === status);
    }

    if (type) {
      servers = servers.filter(server => server.type === type);
    }

    return {
      servers,
      total: servers.length,
      filtered: true,
    };
  }

  @Get('servers/:serverId')
  @ApiOperation({ summary: '특정 미디어 서버 정보 조회' })
  @ApiParam({ name: 'serverId', description: '미디어 서버 ID' })
  @ApiResponse({ status: 200, description: '미디어 서버 정보' })
  @ApiResponse({ status: 404, description: '서버를 찾을 수 없음' })
  async getMediaServer(@Param('serverId') serverId: string) {
    const distributionStatus = await this.mediaDistributionService.getDistributionStatus();
    const server = distributionStatus.servers.find(s => s.id === serverId);
    
    if (!server) {
      throw new Error(`Media server ${serverId} not found`);
    }

    return server;
  }

  @Get('analytics')
  @ApiOperation({ summary: '미디어 배분 분석 정보' })
  @ApiQuery({ name: 'period', required: false, description: '분석 기간 (1h, 24h, 7d)', default: '24h' })
  @ApiResponse({ status: 200, description: '분석 정보' })
  async getAnalytics(@Query('period') period: string = '24h') {
    const distributionStatus = await this.mediaDistributionService.getDistributionStatus();
    
    // 간단한 분석 정보 계산
    const totalServers = distributionStatus.servers.length;
    const healthyServers = distributionStatus.servers.filter(s => s.status === 'healthy').length;
    const rtmpServers = distributionStatus.servers.filter(s => s.type === 'rtmp').length;
    const wowzaServers = distributionStatus.servers.filter(s => s.type === 'wowza').length;
    
    const avgConnections = totalServers > 0 ? distributionStatus.totalConnections / totalServers : 0;
    const maxConnections = Math.max(...distributionStatus.servers.map(s => s.currentConnections));
    
    return {
      period,
      summary: {
        totalServers,
        healthyServers,
        unhealthyServers: totalServers - healthyServers,
        rtmpServers,
        wowzaServers,
        totalConnections: distributionStatus.totalConnections,
        averageConnections: Math.round(avgConnections * 100) / 100,
        maxConnections,
      },
      distributionStrategy: distributionStatus.currentStrategy,
      serverUtilization: distributionStatus.servers.map(server => ({
        id: server.id,
        type: server.type,
        utilization: Math.round((server.currentConnections / server.maxConnections) * 100),
        cpuUsage: server.cpuUsage,
        memoryUsage: server.memoryUsage,
      })),
    };
  }
}

