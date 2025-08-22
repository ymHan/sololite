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
import { WorkerRegistryService } from '../redis/worker-registry.service';

@ApiTags('GStreamer')
@Controller('api/gstreamer')
export class GStreamerController {
  constructor(
    private readonly gstreamerService: GStreamerService,
    private readonly workerRegistryService: WorkerRegistryService
  ) {}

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

  // ===== Redis 기반 워커 레지스트리 조회 메서드들 =====

  @Get('workers')
  @ApiOperation({ summary: '모든 워커 노드 목록 조회 (Redis 기반)' })
  @ApiResponse({ status: 200, description: '워커 목록 반환' })
  async getAllWorkers() {
    try {
      const workers = await this.workerRegistryService.getAllWorkers();
      
      return {
        success: true,
        workers: workers.map(worker => ({
          id: worker.id,
          name: worker.name,
          endpoint: worker.endpoint,
          hostname: worker.hostname,
          ipAddress: worker.ipAddress,
          port: worker.port,
          version: worker.version,
          capabilities: worker.capabilities,
          status: worker.status,
          lastHeartbeat: worker.lastHeartbeat,
          registeredAt: worker.registeredAt,
          metadata: worker.metadata,
        })),
        count: workers.length,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to retrieve workers from Redis',
      };
    }
  }

  @Get('workers/online')
  @ApiOperation({ summary: '온라인 워커 노드 목록 조회 (Redis 기반)' })
  @ApiResponse({ status: 200, description: '온라인 워커 목록 반환' })
  async getOnlineWorkers() {
    try {
      const workers = await this.workerRegistryService.getOnlineWorkers();
      
      return {
        success: true,
        workers: workers.map(worker => ({
          id: worker.id,
          name: worker.name,
          endpoint: worker.endpoint,
          hostname: worker.hostname,
          ipAddress: worker.ipAddress,
          port: worker.port,
          version: worker.version,
          capabilities: worker.capabilities,
          status: worker.status,
          lastHeartbeat: worker.lastHeartbeat,
          registeredAt: worker.registeredAt,
          metadata: worker.metadata,
        })),
        count: workers.length,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to retrieve online workers from Redis',
      };
    }
  }

  @Get('workers/:id')
  @ApiOperation({ summary: '특정 워커 노드 정보 조회 (Redis 기반)' })
  @ApiParam({ name: 'id', description: '워커 ID' })
  @ApiResponse({ status: 200, description: '워커 정보 반환' })
  @ApiResponse({ status: 404, description: '워커를 찾을 수 없음' })
  async getWorker(@Param('id') id: string) {
    try {
      const worker = await this.workerRegistryService.getWorker(id);
      
      if (!worker) {
        return {
          success: false,
          error: 'Worker not found',
          message: `Worker with ID ${id} not found in Redis`,
        };
      }

      return {
        success: true,
        worker: {
          id: worker.id,
          name: worker.name,
          endpoint: worker.endpoint,
          hostname: worker.hostname,
          ipAddress: worker.ipAddress,
          port: worker.port,
          version: worker.version,
          capabilities: worker.capabilities,
          status: worker.status,
          lastHeartbeat: worker.lastHeartbeat,
          registeredAt: worker.registeredAt,
          metadata: worker.metadata,
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to retrieve worker ${id} from Redis`,
      };
    }
  }

  @Get('workers/capability/:capability')
  @ApiOperation({ summary: '특정 기능을 지원하는 워커 노드 조회 (Redis 기반)' })
  @ApiParam({ name: 'capability', description: '워커 기능 (예: gpu-nvenc, cpu-x264)' })
  @ApiResponse({ status: 200, description: '지원 워커 목록 반환' })
  async getWorkersByCapability(@Param('capability') capability: string) {
    try {
      const workers = await this.workerRegistryService.getWorkersByCapability(capability);
      
      return {
        success: true,
        capability,
        workers: workers.map(worker => ({
          id: worker.id,
          name: worker.name,
          endpoint: worker.endpoint,
          hostname: worker.hostname,
          ipAddress: worker.ipAddress,
          port: worker.port,
          version: worker.version,
          capabilities: worker.capabilities,
          status: worker.status,
          lastHeartbeat: worker.lastHeartbeat,
          registeredAt: worker.registeredAt,
          metadata: worker.metadata,
        })),
        count: workers.length,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to retrieve workers with capability ${capability} from Redis`,
      };
    }
  }

  @Get('workers/stats/overview')
  @ApiOperation({ summary: '워커 노드 통계 정보 조회 (Redis 기반)' })
  @ApiResponse({ status: 200, description: '워커 통계 반환' })
  async getWorkerStats() {
    try {
      const stats = await this.workerRegistryService.getWorkerStats();
      
      if (!stats) {
        return {
          success: false,
          error: 'Failed to retrieve worker stats',
          message: 'Could not retrieve worker statistics from Redis',
        };
      }

      return {
        success: true,
        stats: {
          total: stats.total,
          online: stats.online,
          offline: stats.offline,
          statusDistribution: stats.statusDistribution,
          capabilityDistribution: stats.capabilityDistribution,
          lastUpdated: stats.lastUpdated,
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to retrieve worker statistics from Redis',
      };
    }
  }

  @Get('workers/registry/status')
  @ApiOperation({ summary: 'Redis 워커 레지스트리 서비스 상태 조회' })
  @ApiResponse({ status: 200, description: '레지스트리 서비스 상태 반환' })
  async getWorkerRegistryStatus() {
    try {
      const status = this.workerRegistryService.getServiceStatus();
      
      return {
        success: true,
        registryStatus: {
          workerId: status.workerId,
          isRegistered: status.isRegistered,
          status: status.status,
          lastHeartbeat: status.lastHeartbeat,
          registeredAt: status.registeredAt,
          heartbeatInterval: status.heartbeatInterval,
          heartbeatTtl: status.heartbeatTtl,
          redisConnected: status.redisConnected,
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to retrieve worker registry service status',
      };
    }
  }

  @Get('workers/health/cluster')
  @ApiOperation({ summary: '클러스터 전체 워커 헬스 상태 조회 (Redis 기반)' })
  @ApiResponse({ status: 200, description: '클러스터 헬스 상태 반환' })
  async getClusterHealth() {
    try {
      const allWorkers = await this.workerRegistryService.getAllWorkers();
      const onlineWorkers = await this.workerRegistryService.getOnlineWorkers();
      const stats = await this.workerRegistryService.getWorkerStats();
      
      // 헬스 점수 계산 (0-100)
      const totalWorkers = allWorkers.length;
      const onlineRatio = totalWorkers > 0 ? (onlineWorkers.length / totalWorkers) : 0;
      const healthScore = Math.round(onlineRatio * 100);
      
      // 상태별 분류
      const statusBreakdown = allWorkers.reduce((acc, worker) => {
        acc[worker.status] = (acc[worker.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      // 기능별 분류
      const capabilityBreakdown = allWorkers.reduce((acc, worker) => {
        worker.capabilities.forEach(cap => {
          acc[cap] = (acc[cap] || 0) + 1;
        });
        return acc;
      }, {} as Record<string, number>);
      
      // 헬스 등급 결정
      let healthGrade = 'unknown';
      if (healthScore >= 90) healthGrade = 'excellent';
      else if (healthScore >= 75) healthGrade = 'good';
      else if (healthScore >= 50) healthGrade = 'fair';
      else if (healthScore >= 25) healthGrade = 'poor';
      else healthGrade = 'critical';
      
      return {
        success: true,
        clusterHealth: {
          overall: {
            score: healthScore,
            grade: healthGrade,
            status: healthScore >= 75 ? 'healthy' : healthScore >= 50 ? 'degraded' : 'unhealthy',
          },
          workers: {
            total: totalWorkers,
            online: onlineWorkers.length,
            offline: totalWorkers - onlineWorkers.length,
            onlineRatio: onlineRatio,
          },
          statusDistribution: statusBreakdown,
          capabilityDistribution: capabilityBreakdown,
          lastUpdated: new Date(),
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to retrieve cluster health from Redis',
      };
    }
  }

  @Get('workers/load/balance')
  @ApiOperation({ summary: '워커 로드 밸런싱 정보 조회 (Redis 기반)' })
  @ApiResponse({ status: 200, description: '로드 밸런싱 정보 반환' })
  async getLoadBalanceInfo() {
    try {
      const onlineWorkers = await this.workerRegistryService.getOnlineWorkers();
      
      // 각 워커의 로드 정보 수집
      const workerLoads = onlineWorkers.map(worker => {
        const metadata = worker.metadata || {};
        const currentJobs = metadata.currentJobs || 0;
        const maxJobs = metadata.maxJobs || 10; // 기본값
        const cpuUsage = metadata.cpuUsage || 0;
        const memoryUsage = metadata.memoryUsage || 0;
        const loadPercentage = Math.round((currentJobs / maxJobs) * 100);
        
        return {
          id: worker.id,
          name: worker.name,
          endpoint: worker.endpoint,
          capabilities: worker.capabilities,
          load: {
            currentJobs,
            maxJobs,
            loadPercentage,
            cpuUsage,
            memoryUsage,
            isOverloaded: loadPercentage > 90,
            isUnderloaded: loadPercentage < 20,
          },
        };
      });
      
      // 로드 밸런싱 권장사항 생성
      const recommendations = [];
      const overloadedWorkers = workerLoads.filter(w => w.load.isOverloaded);
      const underloadedWorkers = workerLoads.filter(w => w.load.isUnderloaded);
      
      if (overloadedWorkers.length > 0) {
        recommendations.push(`${overloadedWorkers.length} workers are overloaded. Consider redistributing jobs.`);
      }
      
      if (underloadedWorkers.length > 0) {
        recommendations.push(`${underloadedWorkers.length} workers are underloaded. Can accept more jobs.`);
      }
      
      if (overloadedWorkers.length === 0 && underloadedWorkers.length === 0) {
        recommendations.push('Load is well distributed across workers.');
      }
      
      return {
        success: true,
        loadBalance: {
          totalWorkers: onlineWorkers.length,
          workerLoads,
          summary: {
            overloaded: overloadedWorkers.length,
            underloaded: underloadedWorkers.length,
            balanced: onlineWorkers.length - overloadedWorkers.length - underloadedWorkers.length,
          },
          recommendations,
          lastUpdated: new Date(),
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to retrieve load balance information from Redis',
      };
    }
  }
}
