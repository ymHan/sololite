import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Protocol, StreamType } from '../dto/media-router.dto';

@Injectable()
export class UrlGenerationService {
  private readonly logger = new Logger(UrlGenerationService.name);

  constructor(private readonly configService: ConfigService) {}

  /**
   * RTMP 인제스트 URL 생성
   */
  generateRtmpIngestUrl(params: {
    nodeDomain: string;
    app: string;
    streamKey: string;
    port?: number;
  }): string {
    const port = params.port || 1935;
    const url = `rtmp://${params.nodeDomain}:${port}/${params.app}/${params.streamKey}`;
    
    this.logger.debug(`Generated RTMP ingest URL: ${url}`);
    return url;
  }

  /**
   * HLS 재생 URL 생성
   */
  generateHlsPlaybackUrl(params: {
    nodeDomain: string;
    app: string;
    streamKey: string;
    port?: number;
    useHttps?: boolean;
  }): string {
    const protocol = params.useHttps ? 'https' : 'http';
    const port = params.port || (params.useHttps ? 443 : 80);
    const url = `${protocol}://${params.nodeDomain}:${port}/${params.app}/${params.streamKey}/playlist.m3u8`;
    
    this.logger.debug(`Generated HLS playback URL: ${url}`);
    return url;
  }

  /**
   * DASH 재생 URL 생성
   */
  generateDashPlaybackUrl(params: {
    nodeDomain: string;
    app: string;
    streamKey: string;
    port?: number;
    useHttps?: boolean;
  }): string {
    const protocol = params.useHttps ? 'https' : 'http';
    const port = params.port || (params.useHttps ? 443 : 80);
    const url = `${protocol}://${params.nodeDomain}:${port}/${params.app}/${params.streamKey}/manifest.mpd`;
    
    this.logger.debug(`Generated DASH playback URL: ${url}`);
    return url;
  }

  /**
   * 프로토콜에 따른 URL 생성
   */
  generateUrl(params: {
    nodeDomain: string;
    app: string;
    streamKey: string;
    protocol: Protocol;
    streamType: StreamType;
    port?: number;
    useHttps?: boolean;
  }): string {
    const { protocol, streamType, nodeDomain, app, streamKey, port, useHttps } = params;

    switch (protocol) {
      case Protocol.RTMP:
        if (streamType === StreamType.LIVE) {
          return this.generateRtmpIngestUrl({ nodeDomain, app, streamKey, port });
        } else {
          throw new Error('RTMP is only supported for live streams');
        }

      case Protocol.HLS:
        if (streamType === StreamType.LIVE || streamType === StreamType.VOD) {
          return this.generateHlsPlaybackUrl({ nodeDomain, app, streamKey, port, useHttps });
        } else {
          throw new Error('HLS is not supported for this stream type');
        }

      case Protocol.DASH:
        if (streamType === StreamType.LIVE || streamType === StreamType.VOD) {
          return this.generateDashPlaybackUrl({ nodeDomain, app, streamKey, port, useHttps });
        } else {
          throw new Error('DASH is not supported for this stream type');
        }

      default:
        throw new Error(`Unsupported protocol: ${protocol}`);
    }
  }

  /**
   * 인제스트 URL 생성 (스트리밍 업로드용)
   */
  generateIngestUrl(params: {
    nodeDomain: string;
    app: string;
    streamKey: string;
    protocol?: Protocol;
    port?: number;
  }): string {
    const protocol = params.protocol || Protocol.RTMP;
    
    if (protocol === Protocol.RTMP) {
      return this.generateRtmpIngestUrl({
        nodeDomain: params.nodeDomain,
        app: params.app,
        streamKey: params.streamKey,
        port: params.port,
      });
    } else {
      throw new Error(`Ingest is only supported for RTMP protocol, got: ${protocol}`);
    }
  }

  /**
   * 재생 URL 생성 (스트리밍 시청용)
   */
  generatePlaybackUrl(params: {
    nodeDomain: string;
    app: string;
    streamKey: string;
    protocol?: Protocol;
    port?: number;
    useHttps?: boolean;
  }): string {
    const protocol = params.protocol || Protocol.HLS;
    
    switch (protocol) {
      case Protocol.HLS:
        return this.generateHlsPlaybackUrl({
          nodeDomain: params.nodeDomain,
          app: params.app,
          streamKey: params.streamKey,
          port: params.port,
          useHttps: params.useHttps,
        });

      case Protocol.DASH:
        return this.generateDashPlaybackUrl({
          nodeDomain: params.nodeDomain,
          app: params.app,
          streamKey: params.streamKey,
          port: params.port,
          useHttps: params.useHttps,
        });

      default:
        throw new Error(`Playback is not supported for protocol: ${protocol}`);
    }
  }

  /**
   * URL에 서명 추가
   */
  addSignatureToUrl(url: string, signature: string): string {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}signature=${signature}`;
  }

  /**
   * URL에 만료 시간 추가
   */
  addExpirationToUrl(url: string, expiresAt: Date): string {
    const separator = url.includes('?') ? '&' : '?';
    const expires = Math.floor(expiresAt.getTime() / 1000);
    return `${url}${separator}expires=${expires}`;
  }
}
