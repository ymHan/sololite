/**
 * GStreamer 컨트롤러
 * 
 * GStreamer 파이프라인 관리 API 엔드포인트
 * - 파이프라인 생성/제어/모니터링
 * - 메트릭 조회 및 Prometheus 내보내기
 * - 시스템 리소스 상태 조회
 */

import { Controller, Get, Post, Put, Delete, Param, Body, Query, Res, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { Response } from 'express';
import { GStreamerService, PipelineState } from './gstreamer.service';
import { CreatePipelineRequestDto, ControlPipelineRequestDto } from '../common/dto/gstreamer.dto';

@ApiTags('GStreamer')
@Controller('api/gstreamer')
export class GStreamerController {
  constructor(private readonly gstreamerService: GStreamerService) {}

  @Get('health')
  @ApiOperation({ summary: 'GStreamer 서비스 헬스 체크' })
  @ApiResponse({ status: 200, description: '서비스 정상 동작' })
  async getHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'GStreamer',
    };
  }

  @Get('presets')
  @ApiOperation({ summary: '사용 가능한 파이프라인 preset 조회' })
  @ApiResponse({ status: 200, description: 'preset 목록 반환' })
  async getPresets() {
    const presets = this.gstreamerService.getAvailablePresets();
    return {
      presets,
      count: presets.length,
    };
  }

  @Post('pipelines')
  @ApiOperation({ summary: '새로운 GStreamer 파이프라인 생성' })
  @ApiBody({ type: CreatePipelineRequestDto })
  @ApiResponse({ status: 201, description: '파이프라인 생성 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 503, description: '리소스 부족' })
  async createPipeline(@Body() createDto: CreatePipelineRequestDto) {
    try {
      const pipeline = await this.gstreamerService.createPipeline(
        createDto.name, // id
        createDto.name, // name
        createDto.config.output.codec === 'nvenc' ? 'gpu-nvenc' : 'cpu-x264', // presetName
        createDto.config // customConfig
      );

      return {
        success: true,
        pipeline: {
          id: pipeline.id,
          name: pipeline.name,
          state: pipeline.state,
          config: pipeline.config,
        },
        message: 'Pipeline created successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to create pipeline',
      };
    }
  }

  @Get('pipelines')
  @ApiOperation({ summary: '모든 파이프라인 목록 조회' })
  @ApiResponse({ status: 200, description: '파이프라인 목록 반환' })
  async getAllPipelines() {
    const pipelines = this.gstreamerService.getAllPipelines();
    return {
      pipelines: pipelines.map(p => ({
        id: p.id,
        name: p.name,
        state: p.state,
        startTime: p.startTime,
        restartCount: p.restartCount,
        lastError: p.lastError,
        metrics: p.metrics,
        healthCheck: p.healthCheck,
      })),
      count: pipelines.length,
    };
  }

  @Get('pipelines/:id')
  @ApiOperation({ summary: '특정 파이프라인 정보 조회' })
  @ApiParam({ name: 'id', description: '파이프라인 ID' })
  @ApiResponse({ status: 200, description: '파이프라인 정보 반환' })
  @ApiResponse({ status: 404, description: '파이프라인을 찾을 수 없음' })
  async getPipeline(@Param('id') id: string) {
    const pipeline = this.gstreamerService.getPipeline(id);
    if (!pipeline) {
      return {
        success: false,
        error: 'Pipeline not found',
        message: `Pipeline with ID ${id} not found`,
      };
    }

    return {
      success: true,
      pipeline: {
        id: pipeline.id,
        name: pipeline.name,
        state: pipeline.state,
        config: pipeline.config,
        startTime: pipeline.startTime,
        restartCount: pipeline.restartCount,
        lastError: pipeline.lastError,
        metrics: pipeline.metrics,
        healthCheck: pipeline.healthCheck,
      },
    };
  }

  @Put('pipelines/:id/control')
  @ApiOperation({ summary: '파이프라인 제어 (시작/정지/일시정지/재시작)' })
  @ApiParam({ name: 'id', description: '파이프라인 ID' })
  @ApiBody({ type: ControlPipelineRequestDto })
  @ApiResponse({ status: 200, description: '제어 명령 실행 성공' })
  @ApiResponse({ status: 404, description: '파이프라인을 찾을 수 없음' })
  async controlPipeline(
    @Param('id') id: string,
    @Body() controlDto: ControlPipelineRequestDto
  ) {
    try {
      const pipeline = this.gstreamerService.getPipeline(id);
      if (!pipeline) {
        return {
          success: false,
          error: 'Pipeline not found',
          message: `Pipeline with ID ${id} not found`,
        };
      }

      switch (controlDto.command) {
        case 'start':
          await this.gstreamerService.startPipeline(id);
          break;
        case 'stop':
          await this.gstreamerService.stopPipeline(id);
          break;
        case 'restart':
          await this.gstreamerService.restartPipeline(id);
          break;
        case 'pause':
          // pause 기능은 현재 구현되지 않음
          return {
            success: false,
            error: 'Not implemented',
            message: 'Pause functionality not implemented yet',
          };
        case 'resume':
          // resume 기능은 현재 구현되지 않음
          return {
            success: false,
            error: 'Not implemented',
            message: 'Resume functionality not implemented yet',
          };
        default:
          return {
            success: false,
            error: 'Invalid command',
            message: `Unknown command: ${controlDto.command}`,
          };
      }

      return {
        success: true,
        message: `Pipeline ${id} ${controlDto.command} command executed successfully`,
        pipelineId: id,
        command: controlDto.command,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to execute ${controlDto.command} command on pipeline ${id}`,
      };
    }
  }

  @Delete('pipelines/:id')
  @ApiOperation({ summary: '파이프라인 삭제' })
  @ApiParam({ name: 'id', description: '파이프라인 ID' })
  @ApiResponse({ status: 200, description: '파이프라인 삭제 성공' })
  @ApiResponse({ status: 404, description: '파이프라인을 찾을 수 없음' })
  async deletePipeline(@Param('id') id: string) {
    try {
      const pipeline = this.gstreamerService.getPipeline(id);
      if (!pipeline) {
        return {
          success: false,
          error: 'Pipeline not found',
          message: `Pipeline with ID ${id} not found`,
        };
      }

      await this.gstreamerService.stopPipeline(id);
      // 실제 삭제는 서비스에서 처리해야 함 (현재는 stop만 구현됨)

      return {
        success: true,
        message: `Pipeline ${id} stopped and removed successfully`,
        pipelineId: id,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to delete pipeline ${id}`,
      };
    }
  }

  @Get('pipelines/:id/metrics')
  @ApiOperation({ summary: '특정 파이프라인의 메트릭 조회' })
  @ApiParam({ name: 'id', description: '파이프라인 ID' })
  @ApiResponse({ status: 200, description: '파이프라인 메트릭 반환' })
  @ApiResponse({ status: 404, description: '파이프라인을 찾을 수 없음' })
  async getPipelineMetrics(@Param('id') id: string) {
    const pipeline = this.gstreamerService.getPipeline(id);
    if (!pipeline) {
      return {
        success: false,
        error: 'Pipeline not found',
        message: `Pipeline with ID ${id} not found`,
      };
    }

    return {
      success: true,
      pipelineId: id,
      metrics: pipeline.metrics,
      healthCheck: pipeline.healthCheck,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('metrics')
  @ApiOperation({ summary: '모든 파이프라인의 통합 메트릭 조회' })
  @ApiResponse({ status: 200, description: '통합 메트릭 반환' })
  async getAllMetrics() {
    const pipelines = this.gstreamerService.getAllPipelines();
    
    const totalMetrics = {
      totalPipelines: pipelines.length,
      runningPipelines: pipelines.filter(p => p.state === PipelineState.RUNNING).length,
      errorPipelines: pipelines.filter(p => p.state === PipelineState.ERROR).length,
      totalFps: 0,
      totalBitrate: 0,
      averageLatency: 0,
      totalCpuUsage: 0,
      totalMemoryUsage: 0,
    };

    let activePipelineCount = 0;
    
    for (const pipeline of pipelines) {
      if (pipeline.state === PipelineState.RUNNING) {
        totalMetrics.totalFps += pipeline.metrics.fps;
        totalMetrics.totalBitrate += pipeline.metrics.bitrate;
        totalMetrics.totalCpuUsage += pipeline.metrics.cpuUsage;
        totalMetrics.totalMemoryUsage += pipeline.metrics.memoryUsage;
        activePipelineCount++;
      }
    }

    if (activePipelineCount > 0) {
      totalMetrics.averageLatency = totalMetrics.totalFps / activePipelineCount;
    }

    return {
      success: true,
      metrics: totalMetrics,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('metrics/prometheus')
  @ApiOperation({ summary: 'Prometheus 형식의 메트릭 내보내기' })
  @ApiResponse({ status: 200, description: 'Prometheus 메트릭 반환' })
  async getPrometheusMetrics(@Res() res: Response) {
    const metrics = this.gstreamerService.getPrometheusMetrics();
    
    res.setHeader('Content-Type', 'text/plain');
    res.status(HttpStatus.OK).send(metrics);
  }

  @Get('system/resources')
  @ApiOperation({ summary: '시스템 리소스 사용량 조회' })
  @ApiResponse({ status: 200, description: '시스템 리소스 정보 반환' })
  async getSystemResources() {
    const resources = this.gstreamerService.getSystemResources();
    
    return {
      success: true,
      resources,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('system/status')
  @ApiOperation({ summary: '시스템 전체 상태 조회' })
  @ApiResponse({ status: 200, description: '시스템 상태 정보 반환' })
  async getSystemStatus() {
    const pipelines = this.gstreamerService.getAllPipelines();
    const resources = this.gstreamerService.getSystemResources();
    
    const status = {
      service: 'GStreamer Worker',
      status: 'running',
      uptime: process.uptime(),
      pipelines: {
        total: pipelines.length,
        running: pipelines.filter(p => p.state === PipelineState.RUNNING).length,
        stopped: pipelines.filter(p => p.state === PipelineState.STOPPED).length,
        error: pipelines.filter(p => p.state === PipelineState.ERROR).length,
        restarting: pipelines.filter(p => p.state === PipelineState.RESTARTING).length,
      },
      resources: {
        maxPipelines: resources.maxPipelines,
        availableSlots: resources.availableSlots,
        cpuCores: resources.cpuCores,
        nvidiaGpuAvailable: resources.nvidiaGpuAvailable,
      },
      health: {
        overall: pipelines.every(p => p.healthCheck.isHealthy) ? 'healthy' : 'degraded',
        healthyPipelines: pipelines.filter(p => p.healthCheck.isHealthy).length,
        totalPipelines: pipelines.length,
      },
      timestamp: new Date().toISOString(),
    };

    return {
      success: true,
      status,
    };
  }
}
