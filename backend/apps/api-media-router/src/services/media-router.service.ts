import { Injectable, Logger } from '@nestjs/common';
import { NodeSelectionService } from './node-selection.service';
import { UrlGenerationService } from './url-generation.service';
import { CacheService } from './cache.service';
import { RateLimitService } from './rate-limit.service';
import { SignatureService } from './signature.service';
import {
  GetStreamUrlDto,
  StreamUrlResponseDto,
  GetIngestUrlDto,
  IngestUrlResponseDto,
  GetPlaybackUrlDto,
  PlaybackUrlResponseDto,
  Protocol,
  StreamType,
} from '../dto/media-router.dto';

@Injectable()
export class MediaRouterService {
  private readonly logger = new Logger(MediaRouterService.name);

  constructor(
    private readonly _nodeSelectionService: NodeSelectionService,
    private readonly _urlGenerationService: UrlGenerationService,
    private readonly _cacheService: CacheService,
    private readonly _rateLimitService: RateLimitService,
    private readonly _signatureService: SignatureService,
  ) {}

  /**
   * 스트림 URL 생성 (통합)
   */
  async getStreamUrl(dto: GetStreamUrlDto): Promise<StreamUrlResponseDto> {
    try {
      // 레이트 리밋 확인
      await this._rateLimitService.checkRateLimit(dto.partner_id, 'stream_url');

      // 캐시 확인
      const cacheKey = this.generateCacheKey('stream_url', dto);
      const cached = await this._cacheService.get<StreamUrlResponseDto>(cacheKey);
      if (cached && dto.use_cache !== false) {
        this.logger.debug(`Returning cached stream URL for partner ${dto.partner_id}`);
        return cached as StreamUrlResponseDto;
      }

      // 최적 노드 선택
      const node = await this._nodeSelectionService.selectBestNode({
        partnerId: dto.partner_id,
        app: dto.app,
        protocol: dto.protocol,
        maxAgeSec: dto.max_age_sec,
      });

      // URL 생성
      const url = this._urlGenerationService.generateUrl({
        nodeDomain: dto.stream_type === StreamType.LIVE ? node.ingest_domain : node.playback_domain,
        app: dto.app,
        streamKey: dto.stream_key || 'default',
        protocol: dto.protocol,
        streamType: dto.stream_type,
        useHttps: true,
      });

      // 서명 생성
      const expiresAt = new Date(Date.now() + 3600000); // 1시간 후 만료
      const signature = await this._signatureService.generateSignature({
        url,
        partnerId: dto.partner_id,
        expiresAt,
      });

      // 서명된 URL 생성
      let signedUrl = this._urlGenerationService.addSignatureToUrl(url, signature);
      signedUrl = this._urlGenerationService.addExpirationToUrl(signedUrl, expiresAt);

      const response: StreamUrlResponseDto = {
        url: signedUrl,
        node_id: node.node_id,
        node_name: node.ingest_domain,
        router_score: node.router_score,
        cache_ttl: 300, // 5분 캐시
        signature,
        expires_at: expiresAt.toISOString(),
      };

      // 캐시 저장
      if (dto.use_cache !== false) {
        await this._cacheService.set(cacheKey, response, 300);
      }

      this.logger.debug(`Generated stream URL for partner ${dto.partner_id}: ${url}`);
      return response;
    } catch (error) {
      this.logger.error(`Failed to generate stream URL for partner ${dto.partner_id}:`, error);
      throw error;
    }
  }

  /**
   * 인제스트 URL 생성 (스트리밍 업로드용)
   */
  async getIngestUrl(dto: GetIngestUrlDto): Promise<IngestUrlResponseDto> {
    try {
      // 레이트 리밋 확인
      await this._rateLimitService.checkRateLimit(dto.partner_id, 'ingest_url');

      // 캐시 확인
      const cacheKey = this.generateCacheKey('ingest_url', dto);
      const cached = await this._cacheService.get<IngestUrlResponseDto>(cacheKey);
      if (cached) {
        this.logger.debug(`Returning cached ingest URL for partner ${dto.partner_id}`);
        return cached as IngestUrlResponseDto;
      }

      // 최적 노드 선택
      const node = await this._nodeSelectionService.selectBestNode({
        partnerId: dto.partner_id,
        app: dto.app,
        protocol: dto.protocol || Protocol.RTMP,
        maxAgeSec: dto.max_age_sec,
      });

      // 인제스트 URL 생성
      const url = this._urlGenerationService.generateIngestUrl({
        nodeDomain: node.ingest_domain,
        app: dto.app,
        streamKey: dto.stream_key,
        protocol: dto.protocol || Protocol.RTMP,
      });

      const expiresAt = new Date(Date.now() + 7200000); // 2시간 후 만료
      const response: IngestUrlResponseDto = {
        ingest_url: url,
        node_id: node.node_id,
        node_name: node.ingest_domain,
        router_score: node.router_score,
        cache_ttl: 600, // 10분 캐시
        expires_at: expiresAt.toISOString(),
      };

      // 캐시 저장
      await this._cacheService.set(cacheKey, response, 600);

      this.logger.debug(`Generated ingest URL for partner ${dto.partner_id}: ${url}`);
      return response;
    } catch (error) {
      this.logger.error(`Failed to generate ingest URL for partner ${dto.partner_id}:`, error);
      throw error;
    }
  }

  /**
   * 재생 URL 생성 (스트리밍 시청용)
   */
  async getPlaybackUrl(dto: GetPlaybackUrlDto): Promise<PlaybackUrlResponseDto> {
    try {
      // 레이트 리밋 확인
      await this._rateLimitService.checkRateLimit(dto.partner_id, 'playback_url');

      // 캐시 확인
      const cacheKey = this.generateCacheKey('playback_url', dto);
      const cached = await this._cacheService.get<PlaybackUrlResponseDto>(cacheKey);
      if (cached) {
        this.logger.debug(`Returning cached playback URL for partner ${dto.partner_id}`);
        return cached as PlaybackUrlResponseDto;
      }

      // 최적 노드 선택
      const node = await this._nodeSelectionService.selectBestNode({
        partnerId: dto.partner_id,
        app: dto.app,
        protocol: dto.protocol || Protocol.HLS,
        maxAgeSec: dto.max_age_sec,
      });

      // 재생 URL 생성
      const url = this._urlGenerationService.generatePlaybackUrl({
        nodeDomain: node.playback_domain,
        app: dto.app,
        streamKey: dto.stream_key,
        protocol: dto.protocol || Protocol.HLS,
        useHttps: true,
      });

      const expiresAt = new Date(Date.now() + 1800000); // 30분 후 만료
      const response: PlaybackUrlResponseDto = {
        playback_url: url,
        node_id: node.node_id,
        node_name: node.playback_domain,
        router_score: node.router_score,
        cache_ttl: 60, // 1분 캐시
        expires_at: expiresAt.toISOString(),
      };

      // 캐시 저장
      await this._cacheService.set(cacheKey, response, 60);

      this.logger.debug(`Generated playback URL for partner ${dto.partner_id}: ${url}`);
      return response;
    } catch (error) {
      this.logger.error(`Failed to generate playback URL for partner ${dto.partner_id}:`, error);
      throw error;
    }
  }

  /**
   * 캐시 키 생성
   */
  private generateCacheKey(type: string, dto: any): string {
    const { partner_id, app, stream_key, protocol, stream_type } = dto;
    return `media_router:${type}:${partner_id}:${app}:${stream_key || 'default'}:${protocol}:${stream_type || 'live'}`;
  }
}
