import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { 
  FosWorkerInfo, 
  FosWorkerStatus, 
  OverlayJobDto,
  OverlayJobResponseDto,
  FosWorkerHealthCheckDto,
  FosWorkerRegistrationDto
} from '../common/dto/fos-worker.dto';

@Injectable()
export class FosWorkerService implements OnModuleInit {
  private readonly logger = new Logger(FosWorkerService.name);
  private fosWorkers: Map<string, FosWorkerInfo> = new Map();
  private overlayJobs: Map<string, OverlayJobDto> = new Map();
  private jobAssignments: Map<string, string> = new Map(); // jobId -> workerId
  private healthCheckInterval: NodeJS.Timeout;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    this.startHealthCheck();
    this.logger.log('FosWorkerService initialized');
  }

  private startHealthCheck() {
    const interval = this.configService.get<number>('environment.healthCheckInterval') || 30000;
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, interval);
  }

  private async performHealthCheck() {
    this.logger.debug('Performing health check on FOS workers');
    
    for (const [workerId, worker] of this.fosWorkers) {
      try {
        // 실제 헬스 체크 로직 구현 필요
        // 여기서는 간단한 시뮬레이션
        const isHealthy = Math.random() > 0.05; // 95% 확률로 정상
        
        if (isHealthy) {
          worker.status = worker.currentJobs > 0 ? FosWorkerStatus.PROCESSING : FosWorkerStatus.IDLE;
          worker.cpuUsage = Math.floor(Math.random() * 60) + 20; // 20-80%
          worker.memoryUsage = Math.floor(Math.random() * 50) + 30; // 30-80%
        } else {
          worker.status = FosWorkerStatus.ERROR;
        }
        
        worker.lastHealthCheck = new Date().toISOString();
        this.fosWorkers.set(workerId, worker);
      } catch (error) {
        this.logger.error(`Health check failed for worker ${workerId}:`, error);
        worker.status = FosWorkerStatus.OFFLINE;
        this.fosWorkers.set(workerId, worker);
      }
    }
  }

  async registerWorker(registration: FosWorkerRegistrationDto): Promise<FosWorkerInfo> {
    this.logger.log(`Registering FOS worker: ${registration.workerId}`);

    const worker: FosWorkerInfo = {
      ...registration,
      status: FosWorkerStatus.IDLE,
      currentJobs: 0,
      cpuUsage: 0,
      memoryUsage: 0,
      lastHealthCheck: new Date().toISOString(),
    };

    this.fosWorkers.set(registration.workerId, worker);
    this.logger.log(`FOS worker ${registration.workerId} registered successfully`);
    
    return worker;
  }

  async unregisterWorker(workerId: string): Promise<void> {
    this.logger.log(`Unregistering FOS worker: ${workerId}`);
    
    // 해당 워커에 할당된 작업들을 다른 워커로 재배정
    const assignedJobs = Array.from(this.jobAssignments.entries())
      .filter(([_, assignedWorkerId]) => assignedWorkerId === workerId);
    
    for (const [jobId, _] of assignedJobs) {
      await this.reassignJob(jobId, workerId);
    }
    
    this.fosWorkers.delete(workerId);
    this.logger.log(`FOS worker ${workerId} unregistered successfully`);
  }

  async updateWorkerHealth(healthCheck: FosWorkerHealthCheckDto): Promise<void> {
    const worker = this.fosWorkers.get(healthCheck.workerId);
    if (!worker) {
      throw new Error(`FOS worker ${healthCheck.workerId} not found`);
    }

    worker.status = healthCheck.status;
    worker.cpuUsage = healthCheck.cpuUsage;
    worker.memoryUsage = healthCheck.memoryUsage;
    worker.currentJobs = healthCheck.currentJobs;
    worker.lastHealthCheck = healthCheck.timestamp;

    this.fosWorkers.set(healthCheck.workerId, worker);
    this.logger.debug(`Updated health status for worker ${healthCheck.workerId}`);
  }

  async assignOverlayJob(job: OverlayJobDto): Promise<OverlayJobResponseDto> {
    this.logger.log(`Assigning overlay job ${job.jobId} for stream ${job.streamId}`);

    // 적절한 FOS Worker 선택
    const selectedWorker = this.selectWorker(job);
    if (!selectedWorker) {
      throw new Error('No available FOS worker found');
    }

    // 작업 할당
    this.overlayJobs.set(job.jobId, job);
    this.jobAssignments.set(job.jobId, selectedWorker.id);
    
    // 워커 상태 업데이트
    selectedWorker.currentJobs++;
    selectedWorker.status = selectedWorker.currentJobs >= selectedWorker.maxConcurrentJobs 
      ? FosWorkerStatus.BUSY 
      : FosWorkerStatus.PROCESSING;
    this.fosWorkers.set(selectedWorker.id, selectedWorker);

    const response: OverlayJobResponseDto = {
      jobId: job.jobId,
      assignedWorker: selectedWorker,
      status: 'assigned',
      assignedAt: new Date().toISOString(),
      estimatedCompletion: new Date(Date.now() + (job.estimatedDuration || 30) * 1000).toISOString(),
    };

    this.logger.log(`Job ${job.jobId} assigned to worker ${selectedWorker.id}`);
    return response;
  }

  private selectWorker(job: OverlayJobDto): FosWorkerInfo | null {
    const availableWorkers = Array.from(this.fosWorkers.values())
      .filter(worker => 
        worker.status !== FosWorkerStatus.OFFLINE && 
        worker.status !== FosWorkerStatus.ERROR &&
        worker.currentJobs < worker.maxConcurrentJobs
      );

    if (availableWorkers.length === 0) {
      return null;
    }

    // 우선순위 기반 선택
    const priorityWorkers = availableWorkers.filter(worker => 
      worker.supportedOverlays?.includes(job.type)
    );

    if (priorityWorkers.length > 0) {
      // 지원하는 워커 중에서 가장 적은 작업을 가진 워커 선택
      return priorityWorkers.reduce((min, current) => 
        current.currentJobs < min.currentJobs ? current : min
      );
    }

    // 지원하지 않는 워커 중에서 가장 적은 작업을 가진 워커 선택
    return availableWorkers.reduce((min, current) => 
      current.currentJobs < min.currentJobs ? current : min
    );
  }

  private async reassignJob(jobId: string, excludeWorkerId: string): Promise<void> {
    const job = this.overlayJobs.get(jobId);
    if (!job) return;

    // 현재 할당 제거
    this.jobAssignments.delete(jobId);
    
    // 다른 워커에 재할당 시도
    try {
      await this.assignOverlayJob(job);
      this.logger.log(`Job ${jobId} reassigned to different worker`);
    } catch (error) {
      this.logger.error(`Failed to reassign job ${jobId}:`, error);
      // 작업을 대기 상태로 유지하거나 실패 처리
    }
  }

  async completeJob(jobId: string, workerId: string): Promise<void> {
    this.logger.log(`Completing job ${jobId} by worker ${workerId}`);

    // 작업 완료 처리
    this.overlayJobs.delete(jobId);
    this.jobAssignments.delete(jobId);

    // 워커 상태 업데이트
    const worker = this.fosWorkers.get(workerId);
    if (worker && worker.currentJobs > 0) {
      worker.currentJobs--;
      worker.status = worker.currentJobs === 0 ? FosWorkerStatus.IDLE : FosWorkerStatus.PROCESSING;
      this.fosWorkers.set(workerId, worker);
    }

    this.logger.log(`Job ${jobId} completed successfully`);
  }

  async getWorkerStatus(workerId: string): Promise<FosWorkerInfo | null> {
    return this.fosWorkers.get(workerId) || null;
  }

  async getAllWorkers(): Promise<FosWorkerInfo[]> {
    return Array.from(this.fosWorkers.values());
  }

  async getJobStatus(jobId: string): Promise<OverlayJobResponseDto | null> {
    const job = this.overlayJobs.get(jobId);
    const assignedWorkerId = this.jobAssignments.get(jobId);
    
    if (!job || !assignedWorkerId) {
      return null;
    }

    const assignedWorker = this.fosWorkers.get(assignedWorkerId);
    if (!assignedWorker) {
      return null;
    }

    return {
      jobId: job.jobId,
      assignedWorker,
      status: 'processing',
      assignedAt: new Date().toISOString(),
      estimatedCompletion: new Date(Date.now() + (job.estimatedDuration || 30) * 1000).toISOString(),
    };
  }

  async getWorkersSummary(): Promise<{
    total: number;
    idle: number;
    processing: number;
    busy: number;
    offline: number;
    error: number;
  }> {
    const workers = Array.from(this.fosWorkers.values());
    
    return {
      total: workers.length,
      idle: workers.filter(w => w.status === FosWorkerStatus.IDLE).length,
      processing: workers.filter(w => w.status === FosWorkerStatus.PROCESSING).length,
      busy: workers.filter(w => w.status === FosWorkerStatus.BUSY).length,
      offline: workers.filter(w => w.status === FosWorkerStatus.OFFLINE).length,
      error: workers.filter(w => w.status === FosWorkerStatus.ERROR).length,
    };
  }

  onModuleDestroy() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
  }
}

