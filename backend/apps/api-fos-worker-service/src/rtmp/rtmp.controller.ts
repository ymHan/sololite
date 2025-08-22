/**
 * RTMP 컨트롤러
 * 
 * RTMP 스트림 관리 API 엔드포인트
 */

import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RtmpService } from './rtmp.service';

@ApiTags('RTMP')
@Controller('api/rtmp')
export class RtmpController {
  constructor(private readonly rtmpService: RtmpService) {}

  @Get('health')
  @ApiOperation({ summary: 'RTMP 서비스 헬스 체크' })
  @ApiResponse({ status: 200, description: '서비스 정상 동작' })
  async getHealth() {
    return this.rtmpService.getHealth();
  }
}
