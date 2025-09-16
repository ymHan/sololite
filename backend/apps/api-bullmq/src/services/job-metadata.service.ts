import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobMetadata, JobType } from '@libs/entities/bullmq-service';

@Injectable()
export class JobMetadataService {
  private readonly logger = new Logger(JobMetadataService.name);

  constructor(
    @InjectRepository(JobMetadata)
    private readonly jobMetadataRepository: Repository<JobMetadata>,
  ) {}

  /**
   * 작업 메타데이터 생성
   */
  async create(jobData: {
    jobId: string;
    reservationId: string;
    queueName: string;
    jobType?: JobType;
    priority?: number;
    delayMs?: number;
    jobData?: Record<string, any>;
  }): Promise<JobMetadata> {
    const metadata = this.jobMetadataRepository.create({
      jobType: JobType.RECORDING,
      priority: 0,
      delayMs: 0,
      jobData: {},
      ...jobData,
    });

    return this.jobMetadataRepository.save(metadata);
  }

  /**
   * Job ID로 메타데이터 조회
   */
  async findByJobId(jobId: string): Promise<JobMetadata> {
    const metadata = await this.jobMetadataRepository.findOne({
      where: { jobId, deletedAt: null },
      relations: ['reservation'],
    });

    if (!metadata) {
      throw new NotFoundException(`Job metadata not found for job ID: ${jobId}`);
    }

    return metadata;
  }

  /**
   * 예약 ID로 메타데이터 조회
   */
  async findByReservationId(reservationId: string): Promise<JobMetadata[]> {
    return this.jobMetadataRepository.find({
      where: { reservationId, deletedAt: null },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * 큐별 작업 목록 조회
   */
  async findByQueueName(queueName: string, limit = 100): Promise<JobMetadata[]> {
    return this.jobMetadataRepository.find({
      where: { queueName, deletedAt: null },
      order: { priority: 'DESC', createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * 작업 진행률 업데이트
   */
  async updateProgress(jobId: string, progress: number): Promise<JobMetadata> {
    const metadata = await this.findByJobId(jobId);
    metadata.progress = Math.max(0, Math.min(100, progress));
    return this.jobMetadataRepository.save(metadata);
  }

  /**
   * 작업 시작 시간 기록
   */
  async markStarted(jobId: string): Promise<JobMetadata> {
    const metadata = await this.findByJobId(jobId);
    metadata.startedAt = new Date();
    metadata.progress = 10;
    return this.jobMetadataRepository.save(metadata);
  }

  /**
   * 작업 완료 처리
   */
  async markCompleted(jobId: string, resultData?: Record<string, any>): Promise<JobMetadata> {
    const metadata = await this.findByJobId(jobId);
    metadata.completedAt = new Date();
    metadata.progress = 100;
    metadata.resultData = resultData || {};
    return this.jobMetadataRepository.save(metadata);
  }

  /**
   * 작업 실패 처리
   */
  async markFailed(jobId: string, errorData: Record<string, any>): Promise<JobMetadata> {
    const metadata = await this.findByJobId(jobId);
    metadata.completedAt = new Date();
    metadata.progress = 0;
    metadata.errorData = errorData;
    return this.jobMetadataRepository.save(metadata);
  }

  /**
   * 작업 우선순위 업데이트
   */
  async updatePriority(jobId: string, priority: number): Promise<JobMetadata> {
    const metadata = await this.findByJobId(jobId);
    metadata.priority = priority;
    return this.jobMetadataRepository.save(metadata);
  }

  /**
   * 작업 통계 조회
   */
  async getJobStatistics(queueName?: string): Promise<{
    total: number;
    completed: number;
    failed: number;
    inProgress: number;
    avgProcessingTime: number;
  }> {
    const query = this.jobMetadataRepository
      .createQueryBuilder('job')
      .where('job.deletedAt IS NULL');

    if (queueName) {
      query.andWhere('job.queueName = :queueName', { queueName });
    }

    const jobs = await query.getMany();

    const completed = jobs.filter((job) => job.completedAt && !job.errorData).length;
    const failed = jobs.filter((job) => job.errorData).length;
    const inProgress = jobs.filter((job) => !job.completedAt && job.startedAt).length;

    const processingTimes = jobs
      .filter((job) => job.startedAt && job.completedAt)
      .map((job) => job.completedAt.getTime() - job.startedAt.getTime());

    const avgProcessingTime =
      processingTimes.length > 0
        ? processingTimes.reduce((sum, time) => sum + time, 0) / processingTimes.length
        : 0;

    return {
      total: jobs.length,
      completed,
      failed,
      inProgress,
      avgProcessingTime,
    };
  }
}
