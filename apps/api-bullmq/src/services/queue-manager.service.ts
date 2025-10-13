import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, Job, QueueEvents } from 'bullmq';
import Redis from 'ioredis';
import { BullMQService } from './bullmq.service';
import { ReservationStatus, JobType } from '@libs/entities/bullmq-service';

export interface QueueConfig {
  name: string;
  concurrency: number;
  removeOnComplete: number;
  removeOnFail: number;
  defaultJobOptions: {
    removeOnComplete: number;
    removeOnFail: number;
    attempts: number;
    backoff: {
      type: 'exponential';
      delay: number;
    };
  };
}

@Injectable()
export class QueueManagerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueManagerService.name);
  private redis: Redis;
  private queues: Map<string, Queue> = new Map();
  private workers: Map<string, Worker> = new Map();
  private queueEvents: Map<string, QueueEvents> = new Map();

  constructor(
    private configService: ConfigService,
    private bullmqService: BullMQService,
  ) {}

  async onModuleInit() {
    try {
      await this.initializeRedis();
      await this.initializeQueues();
      await this.startWorkers();
      this.logger.log('Queue Manager initialized successfully');
    } catch (error) {
      this.logger.warn('Queue Manager initialization failed (Redis not available):', error.message);
      this.logger.warn('BullMQ Service will continue without queue functionality');
    }
  }

  async onModuleDestroy() {
    try {
      await this.stopWorkers();
      await this.closeQueues();
      if (this.redis) {
        await this.redis.quit();
      }
      this.logger.log('Queue Manager destroyed successfully');
    } catch (error) {
      this.logger.warn('Error during Queue Manager destruction:', error.message);
    }
  }

  private async initializeRedis() {
    const nodeEnv = this.configService.get('NODE_ENV', 'development');

    // 환경별 Redis 설정
    let redisConfig;
    if (nodeEnv === 'production') {
      redisConfig = {
        host: this.configService.get('REDIS_HOST', '192.168.1.64'),
        port: this.configService.get('REDIS_PORT', 6379),
        password: this.configService.get('REDIS_PASSWORD'),
        db: this.configService.get('REDIS_DB', 0),
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: null, // BullMQ 요구사항
      };
    } else {
      // Development 환경에서는 로컬 Redis 사용
      redisConfig = {
        host: this.configService.get('REDIS_HOST', 'localhost'),
        port: this.configService.get('REDIS_PORT', 6379),
        password: this.configService.get('REDIS_PASSWORD'),
        db: this.configService.get('REDIS_DB', 0),
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: null, // BullMQ 요구사항
      };
    }

    this.logger.log(
      `Connecting to Redis at ${redisConfig.host}:${redisConfig.port} (${nodeEnv} environment)`,
    );

    this.redis = new Redis(redisConfig);

    this.redis.on('error', (error) => {
      this.logger.error('Redis connection error:', error);
    });

    this.redis.on('connect', () => {
      this.logger.log(`Connected to Redis at ${redisConfig.host}:${redisConfig.port}`);
    });

    // Redis 연결 확인
    await this.redis.ping();
  }

  private async initializeQueues() {
    const queueConfigs: QueueConfig[] = [
      {
        name: 'recording',
        concurrency: 5,
        removeOnComplete: 100,
        removeOnFail: 50,
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 50,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      },
      {
        name: 'processing',
        concurrency: 3,
        removeOnComplete: 50,
        removeOnFail: 25,
        defaultJobOptions: {
          removeOnComplete: 50,
          removeOnFail: 25,
          attempts: 2,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
        },
      },
      {
        name: 'cleanup',
        concurrency: 2,
        removeOnComplete: 200,
        removeOnFail: 100,
        defaultJobOptions: {
          removeOnComplete: 200,
          removeOnFail: 100,
          attempts: 1,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
        },
      },
    ];

    for (const config of queueConfigs) {
      const queue = new Queue(config.name, {
        connection: this.redis,
        defaultJobOptions: config.defaultJobOptions,
      });

      const queueEvents = new QueueEvents(config.name, {
        connection: this.redis,
      });

      this.queues.set(config.name, queue);
      this.queueEvents.set(config.name, queueEvents);

      // 큐 이벤트 리스너 설정
      this.setupQueueEventListeners(queueEvents, config.name);

      this.logger.log(`Queue '${config.name}' initialized`);
    }
  }

  private setupQueueEventListeners(queueEvents: QueueEvents, queueName: string) {
    queueEvents.on(
      'completed',
      async (args: { jobId: string; returnvalue: string; prev?: string }) => {
        this.logger.log(`Job ${args.jobId} completed in queue ${queueName}`);
        await this.bullmqService.updateJobProgress(args.jobId, 100, {
          returnvalue: args.returnvalue,
        });
      },
    );

    queueEvents.on(
      'failed',
      async (args: { jobId: string; failedReason: string; prev?: string }) => {
        this.logger.error(`Job ${args.jobId} failed in queue ${queueName}:`, args.failedReason);
        await this.bullmqService.updateJobProgress(args.jobId, -1, null, {
          message: args.failedReason,
        });
      },
    );

    queueEvents.on('progress', async (args: { jobId: string; data: any }) => {
      this.logger.debug(`Job ${args.jobId} progress: ${args.data}% in queue ${queueName}`);
      await this.bullmqService.updateJobProgress(args.jobId, args.data);
    });

    queueEvents.on('active', async (args: { jobId: string; prev?: string }) => {
      this.logger.log(`Job ${args.jobId} started in queue ${queueName}`);
      await this.bullmqService.updateJobProgress(args.jobId, 0);
    });
  }

  private async startWorkers() {
    // Recording Worker
    const recordingWorker = new Worker(
      'recording',
      async (job: Job) => {
        return await this.processRecordingJob(job);
      },
      {
        connection: this.redis,
        concurrency: 5,
      },
    );

    // Processing Worker
    const processingWorker = new Worker(
      'processing',
      async (job: Job) => {
        return await this.processProcessingJob(job);
      },
      {
        connection: this.redis,
        concurrency: 3,
      },
    );

    // Cleanup Worker
    const cleanupWorker = new Worker(
      'cleanup',
      async (job: Job) => {
        return await this.processCleanupJob(job);
      },
      {
        connection: this.redis,
        concurrency: 2,
      },
    );

    this.workers.set('recording', recordingWorker);
    this.workers.set('processing', processingWorker);
    this.workers.set('cleanup', cleanupWorker);

    // Worker 이벤트 리스너 설정
    this.setupWorkerEventListeners(recordingWorker, 'recording');
    this.setupWorkerEventListeners(processingWorker, 'processing');
    this.setupWorkerEventListeners(cleanupWorker, 'cleanup');

    this.logger.log('All workers started successfully');
  }

  private setupWorkerEventListeners(worker: Worker, workerName: string) {
    worker.on('completed', (job: Job) => {
      this.logger.log(`Worker ${workerName} completed job ${job.id}`);
    });

    worker.on('failed', (job: Job | undefined, error: Error) => {
      this.logger.error(`Worker ${workerName} failed job ${job?.id}:`, error);
    });

    worker.on('error', (error: Error) => {
      this.logger.error(`Worker ${workerName} error:`, error);
    });
  }

  // =====================================================================
  // Job Processing Methods
  // =====================================================================

  private async processRecordingJob(job: Job): Promise<any> {
    const { reservationId, channelKey, startTime, endTime } = job.data;

    this.logger.log(`Processing recording job for reservation ${reservationId}`);

    try {
      // 예약 상태를 PROCESSING으로 업데이트
      await this.bullmqService.updateReservationStatus(
        reservationId,
        ReservationStatus.PROCESSING,
        'recording-worker',
      );

      // 실제 녹화 로직 시뮬레이션
      await this.simulateRecordingProcess(job, startTime, endTime);

      // 예약 상태를 COMPLETED로 업데이트
      await this.bullmqService.updateReservationStatus(
        reservationId,
        ReservationStatus.COMPLETED,
        'recording-worker',
      );

      return {
        reservationId,
        status: 'completed',
        recordedAt: new Date(),
        duration: new Date(endTime).getTime() - new Date(startTime).getTime(),
      };
    } catch (error) {
      // 예약 상태를 FAILED로 업데이트
      await this.bullmqService.updateReservationStatus(
        reservationId,
        ReservationStatus.FAILED,
        'recording-worker',
      );

      throw error;
    }
  }

  private async processProcessingJob(job: Job): Promise<any> {
    const { reservationId, processingType } = job.data;

    this.logger.log(`Processing ${processingType} job for reservation ${reservationId}`);

    // 처리 로직 시뮬레이션
    await this.simulateProcessingProcess(job, processingType);

    return {
      reservationId,
      processingType,
      processedAt: new Date(),
      status: 'completed',
    };
  }

  private async processCleanupJob(job: Job): Promise<any> {
    const { reservationId, cleanupType } = job.data;

    this.logger.log(`Processing ${cleanupType} cleanup job for reservation ${reservationId}`);

    // 정리 로직 시뮬레이션
    await this.simulateCleanupProcess(job, cleanupType);

    return {
      reservationId,
      cleanupType,
      cleanedAt: new Date(),
      status: 'completed',
    };
  }

  // =====================================================================
  // Simulation Methods (실제 구현에서는 실제 로직으로 교체)
  // =====================================================================

  private async simulateRecordingProcess(job: Job, startTime: Date, endTime: Date): Promise<void> {
    const duration = new Date(endTime).getTime() - new Date(startTime).getTime();
    const steps = 10;
    const stepDuration = duration / steps;

    for (let i = 1; i <= steps; i++) {
      await new Promise((resolve) => setTimeout(resolve, stepDuration));
      const progress = Math.round((i / steps) * 100);
      await job.updateProgress(progress);
    }
  }

  private async simulateProcessingProcess(job: Job, processingType: string): Promise<void> {
    const steps = 5;
    const stepDuration = 1000;

    for (let i = 1; i <= steps; i++) {
      await new Promise((resolve) => setTimeout(resolve, stepDuration));
      const progress = Math.round((i / steps) * 100);
      await job.updateProgress(progress);
    }
  }

  private async simulateCleanupProcess(job: Job, cleanupType: string): Promise<void> {
    const steps = 3;
    const stepDuration = 500;

    for (let i = 1; i <= steps; i++) {
      await new Promise((resolve) => setTimeout(resolve, stepDuration));
      const progress = Math.round((i / steps) * 100);
      await job.updateProgress(progress);
    }
  }

  // =====================================================================
  // Public API Methods
  // =====================================================================

  async addRecordingJob(data: {
    reservationId: string;
    channelKey: string;
    startTime: Date;
    endTime: Date;
    priority?: number;
    delay?: number;
  }): Promise<Job> {
    let queue = this.queues.get('recording');
    if (!queue) {
      // 큐가 없으면 즉시 생성
      await this.initializeQueues();
      queue = this.queues.get('recording');
      if (!queue) {
        throw new Error('Failed to initialize recording queue');
      }
    }

    const job = await queue.add(
      'record-channel',
      {
        reservationId: data.reservationId,
        channelKey: data.channelKey,
        startTime: data.startTime,
        endTime: data.endTime,
      },
      {
        priority: data.priority || 0,
        delay: data.delay || 0,
        jobId: `recording-${data.reservationId}`,
      },
    );

    // Job 메타데이터 생성
    await this.bullmqService.createJobMetadata({
      jobId: job.id!,
      reservationId: data.reservationId,
      queueName: 'recording',
      jobType: JobType.RECORDING,
      priority: data.priority || 0,
      delayMs: data.delay || 0,
      jobData: job.data,
    });

    this.logger.log(`Recording job added: ${job.id}`);
    return job;
  }

  async addProcessingJob(data: {
    reservationId: string;
    processingType: string;
    priority?: number;
    delay?: number;
  }): Promise<Job> {
    let queue = this.queues.get('processing');
    if (!queue) {
      await this.initializeQueues();
      queue = this.queues.get('processing');
      if (!queue) {
        throw new Error('Failed to initialize processing queue');
      }
    }

    const job = await queue.add(
      'process-recording',
      {
        reservationId: data.reservationId,
        processingType: data.processingType,
      },
      {
        priority: data.priority || 0,
        delay: data.delay || 0,
        jobId: `processing-${data.reservationId}-${data.processingType}`,
      },
    );

    // Job 메타데이터 생성
    await this.bullmqService.createJobMetadata({
      jobId: job.id!,
      reservationId: data.reservationId,
      queueName: 'processing',
      jobType: JobType.PROCESSING,
      priority: data.priority || 0,
      delayMs: data.delay || 0,
      jobData: job.data,
    });

    this.logger.log(`Processing job added: ${job.id}`);
    return job;
  }

  async addCleanupJob(data: {
    reservationId: string;
    cleanupType: string;
    priority?: number;
    delay?: number;
  }): Promise<Job> {
    let queue = this.queues.get('cleanup');
    if (!queue) {
      await this.initializeQueues();
      queue = this.queues.get('cleanup');
      if (!queue) {
        throw new Error('Failed to initialize cleanup queue');
      }
    }

    const job = await queue.add(
      'cleanup-resources',
      {
        reservationId: data.reservationId,
        cleanupType: data.cleanupType,
      },
      {
        priority: data.priority || 0,
        delay: data.delay || 0,
        jobId: `cleanup-${data.reservationId}-${data.cleanupType}`,
      },
    );

    // Job 메타데이터 생성
    await this.bullmqService.createJobMetadata({
      jobId: job.id!,
      reservationId: data.reservationId,
      queueName: 'cleanup',
      jobType: JobType.CLEANUP,
      priority: data.priority || 0,
      delayMs: data.delay || 0,
      jobData: job.data,
    });

    this.logger.log(`Cleanup job added: ${job.id}`);
    return job;
  }

  async getQueueStats(queueName: string): Promise<any> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue '${queueName}' not found`);
    }

    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaiting(),
      queue.getActive(),
      queue.getCompleted(),
      queue.getFailed(),
      queue.getDelayed(),
    ]);

    return {
      queueName,
      counts: {
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length,
        delayed: delayed.length,
      },
      jobs: {
        waiting: waiting.slice(0, 10), // 최근 10개만
        active: active.slice(0, 10),
        completed: completed.slice(0, 10),
        failed: failed.slice(0, 10),
        delayed: delayed.slice(0, 10),
      },
    };
  }

  async getAllQueueStats(): Promise<any> {
    const stats = {};
    for (const queueName of this.queues.keys()) {
      stats[queueName] = await this.getQueueStats(queueName);
    }
    return stats;
  }

  async removeJob(queueName: string, jobId: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue '${queueName}' not found`);
    }

    await queue.remove(jobId);
    this.logger.log(`Job ${jobId} removed from queue ${queueName}`);
  }

  async pauseQueue(queueName: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue '${queueName}' not found`);
    }

    await queue.pause();
    this.logger.log(`Queue ${queueName} paused`);
  }

  async resumeQueue(queueName: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue '${queueName}' not found`);
    }

    await queue.resume();
    this.logger.log(`Queue ${queueName} resumed`);
  }

  private async stopWorkers() {
    for (const [name, worker] of this.workers) {
      await worker.close();
      this.logger.log(`Worker ${name} stopped`);
    }
    this.workers.clear();
  }

  private async closeQueues() {
    for (const [name, queue] of this.queues) {
      await queue.close();
      this.logger.log(`Queue ${name} closed`);
    }
    this.queues.clear();

    for (const [name, events] of this.queueEvents) {
      await events.close();
      this.logger.log(`Queue events ${name} closed`);
    }
    this.queueEvents.clear();
  }
}
