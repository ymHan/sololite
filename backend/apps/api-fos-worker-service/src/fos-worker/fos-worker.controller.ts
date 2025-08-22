/**
 * FOS Worker 컨트롤러
 * 
 * FOS Worker의 상태 및 정보를 제공하는 API 엔드포인트를 정의합니다.
 */

import { Controller, Get, Post, Body, HttpStatus, HttpException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { FosWorkerService, WorkerStatus } from './fos-worker.service';

@ApiTags('fos-worker')
@Controller('fos-worker')
export class FosWorkerController {
  constructor(private readonly fosWorkerService: FosWorkerService) {}

  /**
   * Worker 상태 확인
   */
  @Get('health')
  @ApiOperation({ summary: 'Worker 상태 확인', description: 'FOS Worker의 현재 상태를 확인합니다.' })
  @ApiResponse({ 
    status: 200, 
    description: 'Worker 상태 정보',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'healthy' },
        timestamp: { type: 'string', example: '2024-01-01T00:00:00.000Z' },
        uptime: { type: 'number', example: 3600 },
        workerId: { type: 'string', example: 'worker-001' },
        workerName: { type: 'string', example: 'FOS Worker 1' }
      }
    }
  })
  getHealth() {
    const status = this.fosWorkerService.getWorkerStatus();
    const isHealthy = status.status !== 'offline' && status.currentJobs <= status.maxJobs;
    
    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: status.uptime,
      workerId: status.workerId,
      workerName: status.workerName,
      details: status
    };
  }

  /**
   * Worker 정보 조회
   */
  @Get('info')
  @ApiOperation({ summary: 'Worker 정보 조회', description: 'FOS Worker의 상세 정보를 조회합니다.' })
  @ApiResponse({ 
    status: 200, 
    description: 'Worker 정보',
    schema: {
      type: 'object',
      properties: {
        workerId: { type: 'string', example: 'worker-001' },
        workerName: { type: 'string', example: 'FOS Worker 1' },
        maxConcurrentJobs: { type: 'number', example: 3 },
        isRegistered: { type: 'boolean', example: true },
        fosControllerEndpoint: { type: 'string', example: 'http://localhost:3005' }
      }
    }
  })
  getWorkerInfo() {
    return this.fosWorkerService.getWorkerInfo();
  }

  /**
   * Worker 상태 조회
   */
  @Get('status')
  @ApiOperation({ summary: 'Worker 상태 조회', description: 'FOS Worker의 현재 상태 정보를 조회합니다.' })
  @ApiResponse({ 
    status: 200, 
    description: 'Worker 상태 정보',
    type: 'object'
  })
  getWorkerStatus(): WorkerStatus {
    return this.fosWorkerService.getWorkerStatus();
  }

  /**
   * Worker 등록 상태 확인
   */
  @Get('registration')
  @ApiOperation({ summary: '등록 상태 확인', description: 'FOS Controller에 등록된 상태인지 확인합니다.' })
  @ApiResponse({ 
    status: 200, 
    description: '등록 상태',
    schema: {
      type: 'object',
      properties: {
        isRegistered: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Worker is registered with FOS Controller' }
      }
    }
  })
  getRegistrationStatus() {
    const info = this.fosWorkerService.getWorkerInfo();
    
    return {
      isRegistered: info.isRegistered,
      message: info.isRegistered 
        ? 'Worker is registered with FOS Controller'
        : 'Worker is not registered with FOS Controller'
    };
  }

  /**
   * 수동 등록 시도
   */
  @Post('register')
  @ApiOperation({ summary: '수동 등록', description: 'FOS Controller에 수동으로 등록을 시도합니다.' })
  @ApiResponse({ 
    status: 200, 
    description: '등록 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Registration successful' }
      }
    }
  })
  @ApiResponse({ 
    status: 500, 
    description: '등록 실패',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Registration failed' }
      }
    }
  })
  async manualRegister() {
    try {
      // 실제로는 FosWorkerService에 수동 등록 메서드를 추가해야 함
      // 여기서는 현재 등록 상태만 반환
      const info = this.fosWorkerService.getWorkerInfo();
      
      if (info.isRegistered) {
        return {
          success: true,
          message: 'Worker is already registered'
        };
      } else {
        return {
          success: false,
          message: 'Manual registration not implemented yet'
        };
      }
    } catch (error) {
      throw new HttpException({
        success: false,
        message: `Registration failed: ${error.message}`
      }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Worker 재시작
   */
  @Post('restart')
  @ApiOperation({ summary: 'Worker 재시작', description: 'FOS Worker를 재시작합니다.' })
  @ApiResponse({ 
    status: 200, 
    description: '재시작 요청 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Restart request received' }
      }
    }
  })
  requestRestart() {
    // 실제 구현에서는 graceful shutdown 후 재시작 로직 필요
    return {
      success: true,
      message: 'Restart request received. Worker will restart shortly.',
      note: 'This is a placeholder implementation. Actual restart logic needs to be implemented.'
    };
  }

  /**
   * Worker 통계 정보
   */
  @Get('stats')
  @ApiOperation({ summary: '통계 정보 조회', description: 'FOS Worker의 통계 정보를 조회합니다.' })
  @ApiResponse({ 
    status: 200, 
    description: 'Worker 통계 정보',
    schema: {
      type: 'object',
      properties: {
        workerId: { type: 'string', example: 'worker-001' },
        uptime: { type: 'number', example: 3600 },
        totalJobsProcessed: { type: 'number', example: 150 },
        currentJobs: { type: 'number', example: 2 },
        maxJobs: { type: 'number', example: 3 },
        cpuUsage: { type: 'number', example: 45.2 },
        memoryUsage: { type: 'number', example: 67.8 },
        lastHeartbeat: { type: 'string', example: '2024-01-01T00:00:00.000Z' }
      }
    }
  })
  getWorkerStats() {
    const status = this.fosWorkerService.getWorkerStatus();
    
    return {
      workerId: status.workerId,
      uptime: status.uptime,
      totalJobsProcessed: 0, // 실제 구현에서는 누적 작업 수 추적 필요
      currentJobs: status.currentJobs,
      maxJobs: status.maxJobs,
      cpuUsage: status.cpuUsage,
      memoryUsage: status.memoryUsage,
      lastHeartbeat: status.lastHeartbeat,
      note: 'Some statistics are placeholder values and need actual implementation'
    };
  }
}
