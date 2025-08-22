/**
 * 오버레이 서비스
 * 
 * RTMP in→overlay→RTMP out 파이프라인 처리
 * - 오버레이 작업 큐 관리
 * - 백프레셔 및 작업 수용 한도 제어
 * - GStreamer 파이프라인과의 연동
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { GStreamerService } from '../gstreamer/gstreamer.service';
import { 
  OverlayJobRequestDto, 
  OverlayJobResponseDto, 
  OverlayJobStatusUpdateDto,
  OverlayJobStatus,
  TextOverlayConfig,
  ImageOverlayConfig
} from '../common/dto/overlay-job.dto';

/**
 * 오버레이 작업 정보
 */
export interface OverlayJob {
  id: string;
  request: OverlayJobRequestDto;
  status: OverlayJobStatus;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  pipelineId?: string;
  progress: number;
  processedFrames: number;
  processingFps: number;
  errorMessage?: string;
  metadata: Record<string, any>;
}

/**
 * 작업 큐 상태
 */
export interface QueueStatus {
  totalJobs: number;
  pendingJobs: number;
  processingJobs: number;
  completedJobs: number;
  failedJobs: number;
  maxConcurrentJobs: number;
  availableSlots: number;
  queueBackpressure: number; // 0-1, 높을수록 백프레셔
}

@Injectable()
export class OverlayService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OverlayService.name);
  private readonly eventEmitter = new EventEmitter();
  
  // ===== 작업 관리 =====
  private jobs: Map<string, OverlayJob> = new Map();
  private jobQueue: string[] = [];
  private processingJobs: Set<string> = new Set();
  
  // ===== 설정 =====
  private maxConcurrentJobs: number;
  private maxQueueSize: number;
  private jobTimeout: number;
  private backpressureThreshold: number;
  
  // ===== 메트릭 =====
  private totalJobsProcessed: number = 0;
  private totalProcessingTime: number = 0;
  private averageProcessingTime: number = 0;

  constructor(
    private configService: ConfigService,
    private gstreamerService: GStreamerService
  ) {
    this.maxConcurrentJobs = this.configService.get<number>('environment.maxConcurrentJobs') || 4;
    this.maxQueueSize = this.configService.get<number>('environment.maxQueueSize') || 100;
    this.jobTimeout = this.configService.get<number>('environment.jobTimeout') || 300000; // 5분
    this.backpressureThreshold = this.configService.get<number>('environment.backpressureThreshold') || 0.8;
  }

  /**
   * 모듈 초기화
   */
  async onModuleInit() {
    this.logger.log('Initializing Overlay service...');
    this.logger.log(`Max concurrent jobs: ${this.maxConcurrentJobs}`);
    this.logger.log(`Max queue size: ${this.maxQueueSize}`);
    
    // 정기적인 작업 상태 정리 시작
    this.startJobCleanup();
    
    this.logger.log('Overlay service initialized successfully');
  }

  /**
   * 모듈 종료
   */
  async onModuleDestroy() {
    this.logger.log('Shutting down Overlay service...');
    
    // 모든 작업 정리
    await this.cleanupAllJobs();
    
    this.logger.log('Overlay service shutdown complete');
  }

  /**
   * 오버레이 작업 제출
   */
  async submitJob(request: OverlayJobRequestDto): Promise<OverlayJobResponseDto> {
    // 백프레셔 확인
    if (this.isBackpressureActive()) {
      throw new Error('Service is under high load. Please try again later.');
    }

    // 큐 크기 확인
    if (this.jobQueue.length >= this.maxQueueSize) {
      throw new Error('Job queue is full. Please try again later.');
    }

    // 작업 생성
    const job: OverlayJob = {
      id: request.jobId || uuidv4(),
      request,
      status: OverlayJobStatus.PENDING,
      createdAt: new Date(),
      progress: 0,
      processedFrames: 0,
      processingFps: 0,
      metadata: request.metadata || {},
    };

    // 작업 저장 및 큐에 추가
    this.jobs.set(job.id, job);
    this.jobQueue.push(job.id);
    
    this.logger.log(`Job ${job.id} submitted and queued`);

    // 작업 처리 시작 시도
    this.processNextJob();

    return {
      jobId: job.id,
      status: job.status,
      startedAt: job.startedAt?.toISOString(),
      processedFrames: job.processedFrames,
      processingFps: job.processingFps,
      outputStreamUrl: request.outputStreamUrl,
      progress: job.progress,
    };
  }

  /**
   * 백프레셔 활성화 여부 확인
   */
  private isBackpressureActive(): boolean {
    const queueBackpressure = this.jobQueue.length / this.maxQueueSize;
    return queueBackpressure > this.backpressureThreshold;
  }

  /**
   * 다음 작업 처리
   */
  private async processNextJob(): Promise<void> {
    // 동시 작업 수 제한 확인
    if (this.processingJobs.size >= this.maxConcurrentJobs) {
      return;
    }

    // 큐에서 다음 작업 가져오기
    const nextJobId = this.jobQueue.shift();
    if (!nextJobId) {
      return;
    }

    const job = this.jobs.get(nextJobId);
    if (!job) {
      return;
    }

    try {
      // 작업 상태 업데이트
      job.status = OverlayJobStatus.PROCESSING;
      job.startedAt = new Date();
      this.processingJobs.add(job.id);

      this.logger.log(`Starting job ${job.id}`);

      // GStreamer 파이프라인 생성
      await this.createOverlayPipeline(job);

      // 작업 진행률 모니터링 시작
      this.startJobMonitoring(job.id);

    } catch (error) {
      this.logger.error(`Failed to start job ${job.id}: ${error.message}`);
      job.status = OverlayJobStatus.FAILED;
      job.errorMessage = error.message;
      this.processingJobs.delete(job.id);
    }
  }

  /**
   * 오버레이 파이프라인 생성
   */
  private async createOverlayPipeline(job: OverlayJob): Promise<void> {
    try {
      // GStreamer 파이프라인 설정 구성
      const pipelineConfig = this.buildPipelineConfig(job);
      
      // 파이프라인 생성
      const pipeline = await this.gstreamerService.createPipeline(
        job.id,
        `overlay-${job.id}`,
        pipelineConfig.output.codec === 'nvenc' ? 'gpu-nvenc' : 'cpu-x264',
        pipelineConfig
      );

      job.pipelineId = pipeline.id;
      this.logger.log(`Pipeline ${pipeline.id} created for job ${job.id}`);

    } catch (error) {
      throw new Error(`Failed to create overlay pipeline: ${error.message}`);
    }
  }

  /**
   * 파이프라인 설정 구성
   */
  private buildPipelineConfig(job: OverlayJob): any {
    const { request } = job;
    
    // 오버레이 설정을 GStreamer 형식으로 변환
    const overlays = request.overlays.map(overlay => {
      if (overlay.type === 'text') {
        const textOverlay = overlay as TextOverlayConfig;
        return {
          type: 'text',
          position: overlay.position,
          x: overlay.x || 0,
          y: overlay.y || 0,
          width: overlay.width,
          height: overlay.height,
          properties: {
            text: textOverlay.text,
            font: textOverlay.font || 'Sans',
            fontSize: textOverlay.fontSize || 24,
            color: textOverlay.color || 'white',
            backgroundColor: textOverlay.backgroundColor,
            borderColor: textOverlay.borderColor,
            borderWidth: textOverlay.borderWidth || 0,
          },
        };
      } else if (overlay.type === 'image') {
        const imageOverlay = overlay as ImageOverlayConfig;
        return {
          type: 'image',
          position: overlay.position,
          x: overlay.x || 0,
          y: overlay.y || 0,
          width: overlay.width || 100,
          height: overlay.height || 100,
          properties: {
            imagePath: imageOverlay.imagePath,
            format: imageOverlay.format,
            quality: imageOverlay.quality || 90,
          },
        };
      }
      return overlay;
    });

    return {
      input: {
        type: 'rtmp',
        url: request.inputStreamUrl,
        format: 'h264',
        resolution: '1920x1080',
        framerate: 30,
        bitrate: 5000000,
      },
      output: {
        type: 'rtmp',
        url: request.outputStreamUrl,
        format: 'h264',
        resolution: '1920x1080',
        framerate: 30,
        bitrate: 5000000,
        codec: 'x264', // 임시로 CPU 코덱 사용
      },
      overlays,
      maxRestarts: 3,
      restartDelay: 5000,
    };
  }

  /**
   * 작업 모니터링 시작
   */
  private startJobMonitoring(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    const monitorInterval = setInterval(async () => {
      try {
        // 작업 상태 확인
        if (job.status === OverlayJobStatus.COMPLETED || 
            job.status === OverlayJobStatus.FAILED ||
            job.status === OverlayJobStatus.CANCELLED) {
          clearInterval(monitorInterval);
          return;
        }

        // GStreamer 파이프라인 상태 확인
        if (job.pipelineId) {
          const pipeline = this.gstreamerService.getPipeline(job.pipelineId);
          if (pipeline) {
            // 메트릭 업데이트
            job.processedFrames = Math.floor(pipeline.metrics.fps * (Date.now() - job.startedAt!.getTime()) / 1000);
            job.processingFps = pipeline.metrics.fps || 0;
            
            // 진행률 계산 (임시 구현)
            if (job.request.estimatedDuration) {
              const elapsed = (Date.now() - job.startedAt!.getTime()) / 1000;
              job.progress = Math.min(Math.floor((elapsed / job.request.estimatedDuration) * 100), 100);
            }

            // 파이프라인 상태에 따른 작업 상태 업데이트
            if (pipeline.state === 'error') {
              job.status = OverlayJobStatus.FAILED;
              job.errorMessage = pipeline.lastError || 'Pipeline error';
              await this.completeJob(jobId);
            }
          }
        }

        // 작업 타임아웃 확인
        if (job.startedAt && (Date.now() - job.startedAt.getTime()) > this.jobTimeout) {
          job.status = OverlayJobStatus.FAILED;
          job.errorMessage = 'Job timeout';
          await this.completeJob(jobId);
        }

      } catch (error) {
        this.logger.error(`Error monitoring job ${jobId}: ${error.message}`);
      }
    }, 1000); // 1초마다 체크
  }

  /**
   * 작업 완료 처리
   */
  async completeJob(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) return;

    try {
      // GStreamer 파이프라인 정지
      if (job.pipelineId) {
        await this.gstreamerService.stopPipeline(job.pipelineId);
      }

      // 작업 상태 업데이트
      job.status = OverlayJobStatus.COMPLETED;
      job.completedAt = new Date();
      job.progress = 100;

      // 처리 시간 계산
      if (job.startedAt && job.completedAt) {
        const processingTime = job.completedAt.getTime() - job.startedAt.getTime();
        this.totalProcessingTime += processingTime;
        this.totalJobsProcessed++;
        this.averageProcessingTime = this.totalProcessingTime / this.totalJobsProcessed;
      }

      // 처리 중인 작업에서 제거
      this.processingJobs.delete(jobId);

      this.logger.log(`Job ${jobId} completed successfully`);

      // 다음 작업 처리
      this.processNextJob();

    } catch (error) {
      this.logger.error(`Error completing job ${jobId}: ${error.message}`);
      job.status = OverlayJobStatus.FAILED;
      job.errorMessage = error.message;
    }
  }

  /**
   * 작업 상태 업데이트
   */
  async updateJobStatus(jobId: string, update: OverlayJobStatusUpdateDto): Promise<boolean> {
    const job = this.jobs.get(jobId);
    if (!job) {
      return false;
    }

    // 상태 업데이트
    if (update.status) {
      job.status = update.status;
    }

    // 진행률 업데이트
    if (update.progress !== undefined) {
      job.progress = update.progress;
    }

    // 메트릭 업데이트
    if (update.processedFrames !== undefined) {
      job.processedFrames = update.processedFrames;
    }

    if (update.processingFps !== undefined) {
      job.processingFps = update.processingFps;
    }

    // 오류 메시지 업데이트
    if (update.errorMessage) {
      job.errorMessage = update.errorMessage;
    }

    // 메타데이터 업데이트
    if (update.metadata) {
      job.metadata = { ...job.metadata, ...update.metadata };
    }

    this.logger.debug(`Job ${jobId} status updated: ${update.status}`);

    // 특정 상태에 따른 추가 처리
    if (update.status === OverlayJobStatus.COMPLETED) {
      await this.completeJob(jobId);
    } else if (update.status === OverlayJobStatus.FAILED) {
      job.status = OverlayJobStatus.FAILED;
      this.processingJobs.delete(jobId);
      this.processNextJob();
    }

    return true;
  }

  /**
   * 작업 정보 조회
   */
  getJob(jobId: string): OverlayJob | undefined {
    return this.jobs.get(jobId);
  }

  /**
   * 모든 작업 조회
   */
  getAllJobs(): OverlayJob[] {
    return Array.from(this.jobs.values());
  }

  /**
   * 큐 상태 조회
   */
  getQueueStatus(): QueueStatus {
    const totalJobs = this.jobs.size;
    const pendingJobs = this.jobQueue.length;
    const processingJobs = this.processingJobs.size;
    const completedJobs = Array.from(this.jobs.values()).filter(j => 
      j.status === OverlayJobStatus.COMPLETED
    ).length;
    const failedJobs = Array.from(this.jobs.values()).filter(j => 
      j.status === OverlayJobStatus.FAILED
    ).length;

    const queueBackpressure = this.maxQueueSize > 0 ? pendingJobs / this.maxQueueSize : 0;

    return {
      totalJobs,
      pendingJobs,
      processingJobs,
      completedJobs,
      failedJobs,
      maxConcurrentJobs: this.maxConcurrentJobs,
      availableSlots: Math.max(0, this.maxConcurrentJobs - processingJobs),
      queueBackpressure,
    };
  }

  /**
   * 작업 정리 시작
   */
  private startJobCleanup(): void {
    setInterval(() => {
      this.cleanupCompletedJobs();
    }, 60000); // 1분마다 실행
  }

  /**
   * 완료된 작업 정리
   */
  private cleanupCompletedJobs(): void {
    const now = Date.now();
    const cleanupThreshold = 24 * 60 * 60 * 1000; // 24시간

    for (const [jobId, job] of this.jobs) {
      if (job.completedAt && (now - job.completedAt.getTime()) > cleanupThreshold) {
        this.jobs.delete(jobId);
        this.logger.debug(`Cleaned up old job ${jobId}`);
      }
    }
  }

  /**
   * 모든 작업 정리
   */
  async cleanupAllJobs(): Promise<void> {
    // 모든 작업 취소
    for (const jobId of this.processingJobs) {
      await this.cancelJob(jobId);
    }

    // 큐 비우기
    this.jobQueue = [];

    // 작업 목록 비우기
    this.jobs.clear();

    this.logger.log('All jobs cleaned up');
  }

  /**
   * 작업 취소
   */
  async cancelJob(jobId: string): Promise<boolean> {
    const job = this.jobs.get(jobId);
    if (!job) {
      return false;
    }

    try {
      // GStreamer 파이프라인 정지
      if (job.pipelineId) {
        await this.gstreamerService.stopPipeline(job.pipelineId);
      }

      // 작업 상태 업데이트
      job.status = OverlayJobStatus.CANCELLED;
      job.completedAt = new Date();

      // 처리 중인 작업에서 제거
      this.processingJobs.delete(jobId);

      // 큐에서 제거 (아직 처리되지 않은 경우)
      const queueIndex = this.jobQueue.indexOf(jobId);
      if (queueIndex > -1) {
        this.jobQueue.splice(queueIndex, 1);
      }

      this.logger.log(`Job ${jobId} cancelled`);

      return true;
    } catch (error) {
      this.logger.error(`Error cancelling job ${jobId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 서비스 통계 조회
   */
  getServiceStats(): any {
    return {
      totalJobsProcessed: this.totalJobsProcessed,
      averageProcessingTime: this.averageProcessingTime,
      currentLoad: this.processingJobs.size / this.maxConcurrentJobs,
      queueBackpressure: this.getQueueStatus().queueBackpressure,
      uptime: process.uptime(),
    };
  }
}
