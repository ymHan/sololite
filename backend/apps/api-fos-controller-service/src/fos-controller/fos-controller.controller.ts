import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Param, 
  HttpCode,
  HttpStatus,
  Query
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { FosControllerService } from './fos-controller.service';
import { 
  StreamRequestDto,
  StreamResponseDto,
  OverlayJobDto,
  OverlayJobResponseDto
} from '../common/dto';

@ApiTags('fos-controller')
@Controller('fos-controller')
export class FosControllerController {
  constructor(private readonly fosControllerService: FosControllerService) {}

  @Post('streams')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '스트림 요청 처리 및 미디어 서버 배분' })
  @ApiResponse({ 
    status: 201, 
    description: '스트림이 성공적으로 처리되고 배분됨',
    type: StreamResponseDto 
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async processStreamRequest(@Body() streamRequest: StreamRequestDto): Promise<StreamResponseDto> {
    return this.fosControllerService.processStreamRequest(streamRequest);
  }

  @Post('overlay-jobs')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '오버레이 작업을 FOS Worker에 할당' })
  @ApiResponse({ 
    status: 201, 
    description: '오버레이 작업이 성공적으로 할당됨',
    type: OverlayJobResponseDto 
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 500, description: '사용 가능한 FOS Worker가 없음' })
  async processOverlayJob(@Body() overlayJob: OverlayJobDto): Promise<OverlayJobResponseDto> {
    return this.fosControllerService.processOverlayJob(overlayJob);
  }

  @Post('streams-with-overlay')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '스트림과 오버레이 작업을 함께 처리' })
  @ApiResponse({ 
    status: 201, 
    description: '스트림과 오버레이 작업이 성공적으로 처리됨' 
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 500, description: '처리 실패' })
  async processStreamWithOverlay(
    @Body() request: { stream: StreamRequestDto; overlay: OverlayJobDto }
  ) {
    return this.fosControllerService.processStreamWithOverlay(request.stream, request.overlay);
  }

  @Post('streams/:streamId/release')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '스트림 해제' })
  @ApiParam({ name: 'streamId', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림이 성공적으로 해제됨' })
  @ApiResponse({ status: 404, description: '스트림을 찾을 수 없음' })
  async releaseStream(
    @Param('streamId') streamId: string,
    @Query('serverId') serverId: string
  ): Promise<void> {
    return this.fosControllerService.releaseStream(streamId, serverId);
  }

  @Post('overlay-jobs/:jobId/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '오버레이 작업 완료 처리' })
  @ApiParam({ name: 'jobId', description: '작업 ID' })
  @ApiResponse({ status: 200, description: '작업이 성공적으로 완료됨' })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  async completeOverlayJob(
    @Param('jobId') jobId: string,
    @Query('workerId') workerId: string
  ): Promise<void> {
    return this.fosControllerService.completeOverlayJob(jobId, workerId);
  }

  @Get('system/status')
  @ApiOperation({ summary: '전체 시스템 상태 조회' })
  @ApiResponse({ status: 200, description: '시스템 상태 정보' })
  async getSystemStatus() {
    return this.fosControllerService.getSystemStatus();
  }

  @Get('streams/:streamId/status')
  @ApiOperation({ summary: '특정 스트림 상태 조회' })
  @ApiParam({ name: 'streamId', description: '스트림 ID' })
  @ApiResponse({ status: 200, description: '스트림 상태 정보' })
  @ApiResponse({ status: 404, description: '스트림을 찾을 수 없음' })
  async getStreamStatus(@Param('streamId') streamId: string) {
    return this.fosControllerService.getStreamStatus(streamId);
  }

  @Post('system/optimize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '시스템 최적화 수행' })
  @ApiResponse({ status: 200, description: '시스템 최적화가 성공적으로 수행됨' })
  async optimizeSystem() {
    return this.fosControllerService.optimizeSystem();
  }

  @Get('health')
  @ApiOperation({ summary: '서비스 헬스 체크' })
  @ApiResponse({ status: 200, description: '서비스가 정상적으로 동작 중' })
  async healthCheck() {
    return {
      status: 'healthy',
      service: 'api-fos-controller-service',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
  }

  @Get('info')
  @ApiOperation({ summary: '서비스 정보 조회' })
  @ApiResponse({ status: 200, description: '서비스 정보' })
  async getServiceInfo() {
    return {
      name: 'FOS Controller Service',
      description: 'Overlay 서비스를 담당하는 fos-worker와 4대의 미디어 서버 간의 영상 배분을 판단하는 서비스',
      version: '1.0.0',
      features: [
        '미디어 서버 로드 밸런싱',
        'FOS Worker 작업 분배',
        '스트림 배분 전략 관리',
        '시스템 상태 모니터링',
        '자동 최적화',
      ],
      supportedStrategies: [
        'round-robin',
        'least-connections', 
        'weighted',
        'load-based',
      ],
      mediaServerTypes: [
        'RTMP Server',
        'Wowza Media Server',
      ],
    };
  }
}

