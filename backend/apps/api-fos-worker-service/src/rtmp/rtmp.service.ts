/**
 * RTMP 서비스
 * 
 * RTMP 스트림 처리 및 관리
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GStreamerService } from '../gstreamer/gstreamer.service';

@Injectable()
export class RtmpService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RtmpService.name);

  constructor(
    private configService: ConfigService,
    private gstreamerService: GStreamerService
  ) {}

  async onModuleInit() {
    this.logger.log('RTMP service initialized');
  }

  async onModuleDestroy() {
    this.logger.log('RTMP service shutdown');
  }

  getHealth() {
    return { status: 'healthy', service: 'RTMP' };
  }
}
