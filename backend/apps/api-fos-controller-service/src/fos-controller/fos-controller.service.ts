import { Injectable, Logger } from '@nestjs/common';
import { MediaDistributionService } from '../media-distribution/media-distribution.service';
import { FosWorkerService } from '../fos-worker/fos-worker.service';
import { 
  StreamRequestDto, 
  StreamResponseDto,
  OverlayJobDto,
  OverlayJobResponseDto,
  MediaDistributionStatusDto
} from '../common/dto';

@Injectable()
export class FosControllerService {
  private readonly logger = new Logger(FosControllerService.name);

  constructor(
    private readonly mediaDistributionService: MediaDistributionService,
    private readonly fosWorkerService: FosWorkerService,
  ) {}

  /**
   * 스트림 요청을 처리하고 적절한 미디어 서버에 배분
   */
  async processStreamRequest(streamRequest: StreamRequestDto): Promise<StreamResponseDto> {
    this.logger.log(`Processing stream request: ${streamRequest.streamId}`);

    try {
      // 1. 미디어 서버에 스트림 배분
      const distributionResult = await this.mediaDistributionService.distributeStream(streamRequest);
      
      this.logger.log(`Stream ${streamRequest.streamId} distributed to ${distributionResult.assignedServer.id}`);
      
      return distributionResult;
    } catch (error) {
      this.logger.error(`Failed to process stream request ${streamRequest.streamId}:`, error);
      throw error;
    }
  }

  /**
   * 오버레이 작업을 FOS Worker에 할당
   */
  async processOverlayJob(overlayJob: OverlayJobDto): Promise<OverlayJobResponseDto> {
    this.logger.log(`Processing overlay job: ${overlayJob.jobId} for stream: ${overlayJob.streamId}`);

    try {
      // FOS Worker에 오버레이 작업 할당
      const jobResult = await this.fosWorkerService.assignOverlayJob(overlayJob);
      
      this.logger.log(`Overlay job ${overlayJob.jobId} assigned to worker ${jobResult.assignedWorker.id}`);
      
      return jobResult;
    } catch (error) {
      this.logger.error(`Failed to process overlay job ${overlayJob.jobId}:`, error);
      throw error;
    }
  }

  /**
   * 스트림과 오버레이 작업을 함께 처리
   */
  async processStreamWithOverlay(
    streamRequest: StreamRequestDto, 
    overlayJob: OverlayJobDto
  ): Promise<{
    stream: StreamResponseDto;
    overlay: OverlayJobResponseDto;
  }> {
    this.logger.log(`Processing stream with overlay: ${streamRequest.streamId}`);

    try {
      // 1. 스트림 배분
      const streamResult = await this.processStreamRequest(streamRequest);
      
      // 2. 오버레이 작업 할당
      const overlayResult = await this.processOverlayJob(overlayJob);
      
      this.logger.log(`Stream with overlay processed successfully: ${streamRequest.streamId}`);
      
      return {
        stream: streamResult,
        overlay: overlayResult,
      };
    } catch (error) {
      this.logger.error(`Failed to process stream with overlay ${streamRequest.streamId}:`, error);
      throw error;
    }
  }

  /**
   * 스트림 해제
   */
  async releaseStream(streamId: string, serverId: string): Promise<void> {
    this.logger.log(`Releasing stream: ${streamId} from server: ${serverId}`);

    try {
      await this.mediaDistributionService.releaseStream(streamId, serverId);
      this.logger.log(`Stream ${streamId} released successfully`);
    } catch (error) {
      this.logger.error(`Failed to release stream ${streamId}:`, error);
      throw error;
    }
  }

  /**
   * 오버레이 작업 완료 처리
   */
  async completeOverlayJob(jobId: string, workerId: string): Promise<void> {
    this.logger.log(`Completing overlay job: ${jobId} by worker: ${workerId}`);

    try {
      await this.fosWorkerService.completeJob(jobId, workerId);
      this.logger.log(`Overlay job ${jobId} completed successfully`);
    } catch (error) {
      this.logger.error(`Failed to complete overlay job ${jobId}:`, error);
      throw error;
    }
  }

  /**
   * 전체 시스템 상태 조회
   */
  async getSystemStatus(): Promise<{
    mediaDistribution: MediaDistributionStatusDto;
    fosWorkers: {
      total: number;
      idle: number;
      processing: number;
      busy: number;
      offline: number;
      error: number;
    };
  }> {
    this.logger.log('Getting system status');

    try {
      const [mediaDistribution, fosWorkers] = await Promise.all([
        this.mediaDistributionService.getDistributionStatus(),
        this.fosWorkerService.getWorkersSummary(),
      ]);

      return {
        mediaDistribution,
        fosWorkers,
      };
    } catch (error) {
      this.logger.error('Failed to get system status:', error);
      throw error;
    }
  }

  /**
   * 특정 스트림의 상태 조회
   */
  async getStreamStatus(streamId: string): Promise<{
    stream?: StreamResponseDto;
    overlay?: OverlayJobResponseDto;
  }> {
    this.logger.log(`Getting stream status: ${streamId}`);

    try {
      // 스트림 상태와 오버레이 작업 상태를 조회
      // 실제 구현에서는 스트림 상태를 추적하는 별도 저장소가 필요할 수 있음
      
      return {
        stream: undefined, // 구현 필요
        overlay: undefined, // 구현 필요
      };
    } catch (error) {
      this.logger.error(`Failed to get stream status ${streamId}:`, error);
      throw error;
    }
  }

  /**
   * 시스템 최적화 수행
   */
  async optimizeSystem(): Promise<{
    message: string;
    optimizations: string[];
  }> {
    this.logger.log('Performing system optimization');

    try {
      const optimizations: string[] = [];
      
      // 1. 미디어 서버 로드 밸런싱 최적화
      const mediaStatus = await this.mediaDistributionService.getDistributionStatus();
      if (mediaStatus.totalConnections > 0) {
        const avgConnections = mediaStatus.totalConnections / mediaStatus.activeServers;
        const overloadedServers = mediaStatus.servers.filter(
          server => server.currentConnections > avgConnections * 1.5
        );
        
        if (overloadedServers.length > 0) {
          optimizations.push(`Found ${overloadedServers.length} overloaded media servers`);
        }
      }

      // 2. FOS Worker 작업 분배 최적화
      const workerSummary = await this.fosWorkerService.getWorkersSummary();
      if (workerSummary.busy > workerSummary.idle) {
        optimizations.push('FOS Workers are overloaded, consider adding more workers');
      }

      this.logger.log(`System optimization completed with ${optimizations.length} optimizations`);
      
      return {
        message: 'System optimization completed successfully',
        optimizations,
      };
    } catch (error) {
      this.logger.error('Failed to perform system optimization:', error);
      throw error;
    }
  }
}

