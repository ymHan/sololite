import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job, JobLog, JobOutput } from '../entities';
import { JobType, JobStatus, OverlayPolicy } from '../enums/job.enum';

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job)
    private readonly jobRepository: Repository<Job>,
    @InjectRepository(JobLog)
    private readonly jobLogRepository: Repository<JobLog>,
    @InjectRepository(JobOutput)
    private readonly jobOutputRepository: Repository<JobOutput>,
  ) {}

  async createJob(createJobDto: {
    partnerId?: string;
    cameraId?: string;
    intakeSource?: string;
    intakeRequestId?: string;
    intakeSchemaVer?: string;
    intakePayload: Record<string, any>;
    type: JobType;
    priority?: number;
    scheduledAt?: Date;
    overlay?: OverlayPolicy;
    overlayUrl?: string;
    overlayMeta?: Record<string, any>;
    sourceUrl?: string;
    targetClusterHint?: string;
    outputProfile?: string;
    createdBy?: string;
  }): Promise<Job> {
    const job = this.jobRepository.create({
      ...createJobDto,
      status: JobStatus.PENDING,
      retryCount: 0,
      maxRetries: 3,
      tz: 'Asia/Seoul',
      overlay: createJobDto.overlay || OverlayPolicy.AUTO,
      priority: createJobDto.priority || 100,
    });

    return this.jobRepository.save(job);
  }

  async findAllJobs(
    page: number = 1,
    limit: number = 10,
    status?: JobStatus,
    partnerId?: string,
    cameraId?: string,
  ): Promise<{ jobs: Job[]; total: number }> {
    const queryBuilder = this.jobRepository
      .createQueryBuilder('job')
      .where('job.deletedAt IS NULL');

    if (status) {
      queryBuilder.andWhere('job.status = :status', { status });
    }

    if (partnerId) {
      queryBuilder.andWhere('job.partnerId = :partnerId', { partnerId });
    }

    if (cameraId) {
      queryBuilder.andWhere('job.cameraId = :cameraId', { cameraId });
    }

    const total = await queryBuilder.getCount();
    const jobs = await queryBuilder
      .orderBy('job.priority', 'ASC')
      .addOrderBy('job.scheduledAt', 'ASC')
      .addOrderBy('job.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { jobs, total };
  }

  async findJobById(id: string): Promise<Job> {
    const job = await this.jobRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!job) {
      throw new NotFoundException(`Job with ID ${id} not found`);
    }

    return job;
  }

  async updateJobStatus(
    id: string,
    status: JobStatus,
    startedAt?: Date,
    endedAt?: Date,
  ): Promise<Job> {
    const job = await this.findJobById(id);
    
    job.status = status;
    if (startedAt) job.startedAt = startedAt;
    if (endedAt) job.endedAt = endedAt;

    return this.jobRepository.save(job);
  }

  async addJobLog(
    jobId: string,
    logData: {
      level: string;
      fromService?: string;
      code?: string;
      message?: string;
      context?: Record<string, any>;
    },
  ): Promise<JobLog> {
    await this.findJobById(jobId);
    
    const log = this.jobLogRepository.create({
      jobId,
      ...logData,
    });

    return this.jobLogRepository.save(log);
  }

  async addJobOutput(
    jobId: string,
    outputData: {
      kind: string;
      uri: string;
      meta?: Record<string, any>;
    },
  ): Promise<JobOutput> {
    await this.findJobById(jobId);
    
    const output = this.jobOutputRepository.create({
      jobId,
      ...outputData,
    });

    return this.jobOutputRepository.save(output);
  }

  async deleteJob(id: string): Promise<void> {
    const job = await this.findJobById(id);
    job.deletedAt = new Date();
    await this.jobRepository.save(job);
  }

  async getJobsByStatus(status: JobStatus): Promise<Job[]> {
    return this.jobRepository.find({
      where: { status, deletedAt: null },
      order: { priority: 'ASC', scheduledAt: 'ASC' },
    });
  }

  async getPendingJobs(): Promise<Job[]> {
    return this.getJobsByStatus(JobStatus.PENDING);
  }

  async getRunningJobs(): Promise<Job[]> {
    return this.getJobsByStatus(JobStatus.RUNNING);
  }
}
