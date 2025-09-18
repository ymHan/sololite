import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  HttpStatus,
  HttpCode,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiSecurity,
} from '@nestjs/swagger';
import { MediaRouterService } from '../services/media-router.service';
import { PartnerAclGuard } from '../guards/partner-acl.guard';
import { RateLimitInterceptor } from '../interceptors/rate-limit.interceptor';
import {
  Protocol,
  GetStreamUrlDto,
  StreamUrlResponseDto,
  GetIngestUrlDto,
  IngestUrlResponseDto,
  GetPlaybackUrlDto,
  PlaybackUrlResponseDto,
  Protocol,
} from '../dto/media-router.dto';

/**
 * Media Router Controller
 *
 * @description
 * - 미디어 라우팅 HTTP API 컨트롤러
 * - 파트너 요청을 받아 최적 노드 선택 및 URL 생성
 * - 캐시, 레이트 리밋, 서명 처리 포함
 */
@ApiTags('media-router')
@Controller('api/v1/media-router')
@UseGuards(PartnerAclGuard)
@UseInterceptors(RateLimitInterceptor)
@ApiBearerAuth()
@ApiSecurity('JWT-auth')
@ApiSecurity('api-key')
export class MediaRouterController {
  constructor(private readonly _mediaRouterService: MediaRouterService) {}

  /**
   * 스트림 URL 생성 (통합)
   */
  @Post('stream-url')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '스트림 URL 생성' })
  @ApiResponse({
    status: 200,
    description: '스트림 URL이 성공적으로 생성됨',
    type: StreamUrlResponseDto,
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 429, description: '레이트 리밋 초과' })
  async getStreamUrl(@Body() dto: GetStreamUrlDto): Promise<StreamUrlResponseDto> {
    return await this._mediaRouterService.getStreamUrl(dto);
  }

  /**
   * 인제스트 URL 생성 (스트리밍 업로드용)
   */
  @Post('ingest-url')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '인제스트 URL 생성' })
  @ApiResponse({
    status: 200,
    description: '인제스트 URL이 성공적으로 생성됨',
    type: IngestUrlResponseDto,
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 429, description: '레이트 리밋 초과' })
  async getIngestUrl(@Body() dto: GetIngestUrlDto): Promise<IngestUrlResponseDto> {
    return await this._mediaRouterService.getIngestUrl(dto);
  }

  /**
   * 재생 URL 생성 (스트리밍 시청용)
   */
  @Post('playback-url')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '재생 URL 생성' })
  @ApiResponse({
    status: 200,
    description: '재생 URL이 성공적으로 생성됨',
    type: PlaybackUrlResponseDto,
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 429, description: '레이트 리밋 초과' })
  async getPlaybackUrl(@Body() dto: GetPlaybackUrlDto): Promise<PlaybackUrlResponseDto> {
    return await this._mediaRouterService.getPlaybackUrl(dto);
  }

  /**
   * RTMP 인제스트 URL 생성 (간편 버전)
   */
  @Get('rtmp-ingest')
  @ApiOperation({ summary: 'RTMP 인제스트 URL 생성 (간편)' })
  @ApiQuery({ name: 'partner_id', description: '파트너 ID' })
  @ApiQuery({ name: 'app', description: '앱 이름', example: 'live' })
  @ApiQuery({ name: 'stream_key', description: '스트림 키', example: 'stream123' })
  @ApiQuery({
    name: 'max_age_sec',
    required: false,
    description: '최대 노드 나이 (초)',
    example: 30,
  })
  @ApiResponse({
    status: 200,
    description: 'RTMP 인제스트 URL이 성공적으로 생성됨',
    type: IngestUrlResponseDto,
  })
  async getRtmpIngest(
    @Query('partner_id') partnerId: string,
    @Query('app') app: string,
    @Query('stream_key') streamKey: string,
    @Query('max_age_sec') maxAgeSec?: number,
  ): Promise<IngestUrlResponseDto> {
    const dto: GetIngestUrlDto = {
      partner_id: partnerId,
      app,
      stream_key: streamKey,
      protocol: Protocol.RTMP,
      max_age_sec: maxAgeSec,
    };
    return await this._mediaRouterService.getIngestUrl(dto);
  }

  /**
   * HLS 재생 URL 생성 (간편 버전)
   */
  @Get('hls-playback')
  @ApiOperation({ summary: 'HLS 재생 URL 생성 (간편)' })
  @ApiQuery({ name: 'partner_id', description: '파트너 ID' })
  @ApiQuery({ name: 'app', description: '앱 이름', example: 'live' })
  @ApiQuery({ name: 'stream_key', description: '스트림 키', example: 'stream123' })
  @ApiQuery({
    name: 'max_age_sec',
    required: false,
    description: '최대 노드 나이 (초)',
    example: 30,
  })
  @ApiResponse({
    status: 200,
    description: 'HLS 재생 URL이 성공적으로 생성됨',
    type: PlaybackUrlResponseDto,
  })
  async getHlsPlayback(
    @Query('partner_id') partnerId: string,
    @Query('app') app: string,
    @Query('stream_key') streamKey: string,
    @Query('max_age_sec') maxAgeSec?: number,
  ): Promise<PlaybackUrlResponseDto> {
    const dto: GetPlaybackUrlDto = {
      partner_id: partnerId,
      app,
      stream_key: streamKey,
      protocol: Protocol.HLS,
      max_age_sec: maxAgeSec,
    };
    return await this._mediaRouterService.getPlaybackUrl(dto);
  }

  /**
   * 서비스 상태 확인
   */
  @Get('health')
  @ApiOperation({ summary: '서비스 상태 확인' })
  @ApiResponse({ status: 200, description: '서비스가 정상 동작 중' })
  async getHealth(): Promise<{ status: string; timestamp: string }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }
}
