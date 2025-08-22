/**
 * 오버레이 작업 관리 서비스
 * 
 * 오버레이 작업의 생성, 실행, 모니터링, 취소를 담당
 * - 작업 큐 관리 및 우선순위 처리
 * - GStreamer 파이프라인과의 연동
 * - 작업 상태 추적 및 메트릭 수집
 */

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { EventEmitter } from 'events';
import { GStreamerService } from './gstreamer.service';
import { 
  OverlayJobDto, 
  OverlayJobResponseDto, 
  OverlayJobStatusDto,
  OverlayConfigDto,
  CancelOverlayJobDto,
  UpdateOverlayJobDto 
} from './dto/overlay-job.dto';

/**
 * 오버레이 작업 상태
 */
export enum OverlayJobStatus {
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

/**
 * 오버레이 작업 내부 표현
 */
export interface OverlayJob {
  id: string;
  dto: OverlayJobDto;
  status: OverlayJobStatus;
  priority: 'low' | 'normal' | 'high';
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  pipelineId?: string;
  progress: number;
  errorMessage?: string;
  metrics?: {
    fps: number;
    bitrate: number;
    cpuUsage: number;
    memoryUsage: number;
    lastUpdated: Date;
  };
  retryCount: number;
  maxRetries: number;
}

/**
 * 작업 우선순위 가중치
 */
const PRIORITY_WEIGHTS = {
  low: 1,
  normal: 2,
  high: 3,
};

@Injectable()
export class OverlayJobService implements OnModuleInit {
  private readonly logger = new Logger(OverlayJobService.name);
  private readonly eventEmitter = new EventEmitter();
  
  // 작업 관리
  private jobs: Map<string, OverlayJob> = new Map();
  private jobQueue: OverlayJob[] = [];
  private processingJobs: Set<string> = new Set();
  
  // 설정
  private maxConcurrentJobs: number = 3;
  private jobTimeout: number = 300000; // 5분
  private retryDelay: number = 5000; // 5초

  constructor(private gstreamerService: GStreamerService) {}

  /**
   * 모듈 초기화
   */
  async onModuleInit() {
    this.logger.log('Overlay job service initialized');
    
    // 정기적인 작업 상태 체크 시작
    this.startJobMonitoring();
  }

  /**
   * 오버레이 작업 제출
   */
  async submitJob(jobDto: OverlayJobDto): Promise<OverlayJobResponseDto> {
    this.logger.log(`Submitting overlay job: ${jobDto.jobId}`);

    // 작업 생성
    const job: OverlayJob = {
      id: jobDto.jobId,
      dto: jobDto,
      status: OverlayJobStatus.QUEUED,
      priority: jobDto.priority || 'normal',
      createdAt: new Date(),
      progress: 0,
      retryCount: 0,
      maxRetries: 3,
    };

    // 작업 저장
    this.jobs.set(job.id, job);
    
    // 큐에 추가
    this.addToQueue(job);
    
    // 작업 처리 시작
    this.processQueue();

    return {
      jobId: job.id,
      assignedWorker: 'local', // 로컬 워커
      status: 'assigned',
      message: 'Job queued successfully',
      estimatedDuration: this.estimateJobDuration(jobDto),
    };
  }

  /**
   * 작업을 큐에 추가 (우선순위 기반)
   */
  private addToQueue(job: OverlayJob): void {
    const weight = PRIORITY_WEIGHTS[job.priority];
    
    // 우선순위가 높은 작업을 앞에 배치
    let insertIndex = 0;
    for (let i = 0; i < this.jobQueue.length; i++) {
      if (PRIORITY_WEIGHTS[this.jobQueue[i].priority] < weight) {
        insertIndex = i + 1;
      }
    }
    
    this.jobQueue.splice(insertIndex, 0, job);
    this.logger.log(`Job ${job.id} added to queue at position ${insertIndex}`);
  }

  /**
   * 작업 큐 처리
   */
  private async processQueue(): Promise<void> {
    // 동시 실행 중인 작업 수 확인
    if (this.processingJobs.size >= this.maxConcurrentJobs) {
      return;
    }

    // 큐에서 작업 가져오기
    while (this.jobQueue.length > 0 && this.processingJobs.size < this.maxConcurrentJobs) {
      const job = this.jobQueue.shift();
      if (job) {
        await this.executeJob(job);
      }
    }
  }

  /**
   * 작업 실행
   */
  private async executeJob(job: OverlayJob): Promise<void> {
    try {
      this.logger.log(`Executing overlay job: ${job.id}`);
      
      // 상태 업데이트
      job.status = OverlayJobStatus.PROCESSING;
      job.startedAt = new Date();
      this.processingJobs.add(job.id);
      
      // GStreamer 파이프라인 생성
      const pipelineId = `overlay_${job.id}`;
      const pipelineName = `Overlay Pipeline ${job.id}`;
      
      // 코드 자동 선택
      const codec = job.dto.codec === 'auto' ? this.selectOptimalCodec() : job.dto.codec || 'x264';
      
      // 오버레이 설정 변환
      const overlays = this.convertOverlayConfigs(job.dto.overlays);
      
      // 파이프라인 생성
      const pipeline = await this.gstreamerService.createPipeline(
        pipelineId,
        pipelineName,
        codec === 'nvenc' ? 'gpu-nvenc' : 'cpu-x264',
        {
          input: {
            type: 'rtmp',
            url: job.dto.sourceUrl,
            format: 'h264',
            resolution: '1920x1080',
            framerate: 30,
            bitrate: 5000000,
          },
          output: {
            type: 'rtmp',
            url: `rtmp://localhost:1935/${job.dto.streamKey}`, // 로컬 RTMP 서버로 출력
            format: 'h264',
            resolution: '1920x1080',
            framerate: 30,
            bitrate: 5000000,
            codec,
          },
          overlays,
          maxRestarts: job.maxRetries,
          restartDelay: this.retryDelay,
        }
      );

      // 파이프라인 ID 저장
      job.pipelineId = pipelineId;
      
      // 이벤트 발생
      this.eventEmitter.emit('jobStarted', job);
      
      this.logger.log(`Job ${job.id} started with pipeline ${pipelineId}`);
      
    } catch (error) {
      this.logger.error(`Failed to execute job ${job.id}: ${error.message}`);
      
      // 오류 처리
      await this.handleJobError(job, error);
    }
  }

  /**
   * 최적의 코덱 선택
   */
  private selectOptimalCodec(): 'x264' | 'nvenc' {
    // 시스템 리소스 확인
    const resources = this.gstreamerService.getSystemResources();
    
    if (resources.gstreamer.nvidiaGpuType !== 'none') {
      return 'nvenc';
    }
    
    return 'x264';
  }

  /**
   * 오버레이 설정 변환
   */
  private convertOverlayConfigs(overlayDtos: OverlayConfigDto[]): any[] {
    return overlayDtos.map(dto => ({
      type: dto.type,
      position: dto.position,
      x: dto.x || this.getDefaultPosition(dto.position).x,
      y: dto.y || this.getDefaultPosition(dto.position).y,
      width: dto.width,
      height: dto.height,
      properties: {
        ...dto.properties,
        // 기본값 설정
        fontSize: dto.properties.fontSize || 24,
        color: dto.properties.color || '#FFFFFF',
        opacity: dto.properties.opacity || 1.0,
      },
    }));
  }

  /**
   * 위치별 기본 좌표 반환
   */
  private getDefaultPosition(position: string): { x: number; y: number } {
    switch (position) {
      case 'top-left': return { x: 10, y: 10 };
      case 'top-right': return { x: 1810, y: 10 };
      case 'bottom-left': return { x: 10, y: 1010 };
      case 'bottom-right': return { x: 1810, y: 1010 };
      case 'center': return { x: 960, y: 540 };
      default: return { x: 10, y: 10 };
    }
  }

  /**
   * 작업 오류 처리
   */
  private async handleJobError(job: OverlayJob, error: Error): Promise<void> {
    job.errorMessage = error.message;
    
    if (job.retryCount < job.maxRetries) {
      // 재시도
      job.retryCount++;
      job.status = OverlayJobStatus.QUEUED;
      job.progress = 0;
      
      this.logger.log(`Retrying job ${job.id} (attempt ${job.retryCount}/${job.maxRetries})`);
      
      // 지연 후 재큐잉
      setTimeout(() => {
        this.addToQueue(job);
        this.processQueue();
      }, this.retryDelay);
      
    } else {
      // 최대 재시도 횟수 초과
      job.status = OverlayJobStatus.FAILED;
      job.completedAt = new Date();
      
      this.logger.error(`Job ${job.id} failed after ${job.maxRetries} retries`);
      
      // 이벤트 발생
      this.eventEmitter.emit('jobFailed', job);
    }
    
    // 처리 중인 작업에서 제거
    this.processingJobs.delete(job.id);
  }

  /**
   * 작업 상태 조회
   */
  getJobStatus(jobId: string): OverlayJobStatusDto | null {
    const job = this.jobs.get(jobId);
    if (!job) {
      return null;
    }

    return {
      jobId: job.id,
      status: job.status,
      progress: job.progress,
      startTime: job.startedAt,
      endTime: job.completedAt,
      errorMessage: job.errorMessage,
      outputUrl: job.pipelineId ? `rtmp://localhost:1935/${job.dto.streamKey}` : undefined,
      metrics: job.metrics,
    };
  }

  /**
   * 모든 작업 상태 조회
   */
  getAllJobStatuses(): OverlayJobStatusDto[] {
    return Array.from(this.jobs.values()).map(job => this.getJobStatus(job.id));
  }

  /**
   * 작업 취소
   */
  async cancelJob(cancelDto: CancelOverlayJobDto): Promise<boolean> {
    const job = this.jobs.get(cancelDto.jobId);
    if (!job) {
      return false;
    }

    this.logger.log(`Cancelling job: ${cancelDto.jobId}`);

    // 큐에서 제거
    const queueIndex = this.jobQueue.findIndex(j => j.id === cancelDto.jobId);
    if (queueIndex !== -1) {
      this.jobQueue.splice(queueIndex, 1);
    }

    // 실행 중인 작업 중단
    if (job.pipelineId) {
      try {
        await this.gstreamerService.stopPipeline(job.pipelineId);
      } catch (error) {
        this.logger.error(`Failed to stop pipeline ${job.pipelineId}: ${error.message}`);
      }
    }

    // 상태 업데이트
    job.status = OverlayJobStatus.CANCELLED;
    job.completedAt = new Date();
    
    // 처리 중인 작업에서 제거
    this.processingJobs.delete(job.id);

    // 이벤트 발생
    this.eventEmitter.emit('jobCancelled', job);

    return true;
  }

  /**
   * 작업 업데이트
   */
  async updateJob(updateDto: UpdateOverlayJobDto): Promise<boolean> {
    const job = this.jobs.get(updateDto.jobId);
    if (!job) {
      return false;
    }

    this.logger.log(`Updating job: ${updateDto.jobId}`);

    // 업데이트 가능한 상태인지 확인
    if (job.status !== OverlayJobStatus.QUEUED) {
      throw new Error('Cannot update job that is already processing or completed');
    }

    // 속성 업데이트
    if (updateDto.overlays) {
      job.dto.overlays = updateDto.overlays;
    }
    if (updateDto.codec) {
      job.dto.codec = updateDto.codec;
    }
    if (updateDto.priority) {
      job.priority = updateDto.priority;
      // 우선순위가 변경되면 큐 재정렬
      this.reorderQueue(job);
    }

    return true;
  }

  /**
   * 큐 재정렬
   */
  private reorderQueue(job: OverlayJob): void {
    // 큐에서 제거
    const queueIndex = this.jobQueue.findIndex(j => j.id === job.id);
    if (queueIndex !== -1) {
      this.jobQueue.splice(queueIndex, 1);
      // 새로운 우선순위로 재추가
      this.addToQueue(job);
    }
  }

  /**
   * 작업 지속 시간 추정
   */
  private estimateJobDuration(jobDto: OverlayJobDto): number {
    // 오버레이 복잡도에 따른 추정
    let baseDuration = 30000; // 30초 기본
    
    for (const overlay of jobDto.overlays) {
      switch (overlay.type) {
        case 'text':
          baseDuration += 5000; // 텍스트: +5초
          break;
        case 'image':
          baseDuration += 10000; // 이미지: +10초
          break;
        case 'video':
          baseDuration += 15000; // 비디오: +15초
          break;
      }
    }
    
    return baseDuration;
  }

  /**
   * 작업 모니터링 시작
   */
  private startJobMonitoring(): void {
    setInterval(() => {
      this.monitorJobs();
    }, 10000); // 10초마다 체크
  }

  /**
   * 작업 모니터링
   */
  private monitorJobs(): void {
    const now = Date.now();
    
    for (const job of this.processingJobs) {
      const jobData = this.jobs.get(job);
      if (!jobData) continue;

      // 타임아웃 체크
      if (jobData.startedAt && (now - jobData.startedAt.getTime()) > this.jobTimeout) {
        this.logger.warn(`Job ${job} timed out`);
        this.handleJobError(jobData, new Error('Job timeout'));
      }

      // 진행률 업데이트 (파이프라인 메트릭 기반)
      if (jobData.pipelineId) {
        const pipeline = this.gstreamerService.getPipeline(jobData.pipelineId);
        if (pipeline && pipeline.metrics) {
          jobData.metrics = {
            fps: pipeline.metrics.fps,
            bitrate: pipeline.metrics.bitrate,
            cpuUsage: pipeline.metrics.cpuUsage,
            memoryUsage: pipeline.metrics.memoryUsage,
            lastUpdated: new Date(),
          };
        }
      }
    }
  }

  /**
   * 이벤트 리스너 등록
   */
  on(event: string, listener: (...args: any[]) => void): void {
    this.eventEmitter.on(event, listener);
  }

  /**
   * 이벤트 리스너 제거
   */
  off(event: string, listener: (...args: any[]) => void): void {
    this.eventEmitter.off(event, listener);
  }

  /**
   * 서비스 상태 조회
   */
  getServiceStatus(): any {
    return {
      totalJobs: this.jobs.size,
      queuedJobs: this.jobQueue.length,
      processingJobs: this.processingJobs.size,
      maxConcurrentJobs: this.maxConcurrentJobs,
      jobTimeout: this.jobTimeout,
      retryDelay: this.retryDelay,
    };
  }
}
