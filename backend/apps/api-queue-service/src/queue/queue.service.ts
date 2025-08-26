import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Queue, QueueStatus, QueuePriority } from '../entities';
import { CreateQueueDto, UpdateQueueDto } from '../dto';

@Injectable()
export class QueueService {
  constructor(
    @InjectRepository(Queue)
    private readonly queueRepository: Repository<Queue>,
  ) {}

  async create(createQueueDto: CreateQueueDto): Promise<Queue> {
    const queue = this.queueRepository.create({
      ...createQueueDto,
      status: QueueStatus.PENDING,
      priority: createQueueDto.priority || QueuePriority.NORMAL,
      maxRetries: createQueueDto.maxRetries || 3,
      retryCount: 0,
    });

    return this.queueRepository.save(queue);
  }

  async findAll(): Promise<Queue[]> {
    return this.queueRepository.find({
      where: { deletedAt: null },
      order: { priority: 'DESC', createdAt: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Queue> {
    const queue = await this.queueRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!queue) {
      throw new NotFoundException('큐 작업을 찾을 수 없습니다.');
    }

    return queue;
  }

  async findPendingJobs(limit: number = 10): Promise<Queue[]> {
    return this.queueRepository.find({
      where: { 
        status: QueueStatus.PENDING,
        deletedAt: null,
      },
      order: { priority: 'DESC', createdAt: 'ASC' },
      take: limit,
    });
  }

  async update(id: string, updateQueueDto: UpdateQueueDto): Promise<Queue> {
    const queue = await this.findOne(id);
    Object.assign(queue, updateQueueDto);
    return this.queueRepository.save(queue);
  }

  async remove(id: string): Promise<void> {
    const queue = await this.findOne(id);
    await this.queueRepository.softDelete(id);
  }

  async startProcessing(id: string, processorId: string): Promise<Queue> {
    const queue = await this.findOne(id);
    
    if (queue.status !== QueueStatus.PENDING) {
      throw new BadRequestException('처리 대기 중인 작업만 시작할 수 있습니다.');
    }

    queue.status = QueueStatus.PROCESSING;
    queue.processedBy = processorId;
    queue.startedAt = new Date();

    return this.queueRepository.save(queue);
  }

  async completeJob(id: string, result: any): Promise<Queue> {
    const queue = await this.findOne(id);
    
    if (queue.status !== QueueStatus.PROCESSING) {
      throw new BadRequestException('처리 중인 작업만 완료할 수 있습니다.');
    }

    queue.status = QueueStatus.COMPLETED;
    queue.result = result;
    queue.completedAt = new Date();

    return this.queueRepository.save(queue);
  }

  async failJob(id: string, errorMessage: string): Promise<Queue> {
    const queue = await this.findOne(id);
    
    if (queue.status !== QueueStatus.PROCESSING) {
      throw new BadRequestException('처리 중인 작업만 실패 처리할 수 있습니다.');
    }

    queue.retryCount += 1;
    
    if (queue.retryCount >= queue.maxRetries) {
      queue.status = QueueStatus.FAILED;
      queue.errorMessage = errorMessage;
    } else {
      queue.status = QueueStatus.PENDING;
      queue.processedBy = null;
      queue.startedAt = null;
    }

    return this.queueRepository.save(queue);
  }

  async cancelJob(id: string): Promise<Queue> {
    const queue = await this.findOne(id);
    
    if (queue.status === QueueStatus.COMPLETED || queue.status === QueueStatus.FAILED) {
      throw new BadRequestException('완료되거나 실패한 작업은 취소할 수 없습니다.');
    }

    queue.status = QueueStatus.CANCELLED;
    return this.queueRepository.save(queue);
  }

  async retryFailedJobs(): Promise<number> {
    const failedJobs = await this.queueRepository.find({
      where: { 
        status: QueueStatus.FAILED,
        deletedAt: null,
      },
    });

    for (const job of failedJobs) {
      job.status = QueueStatus.PENDING;
      job.retryCount = 0;
      job.errorMessage = null;
      job.processedBy = null;
      job.startedAt = null;
      await this.queueRepository.save(job);
    }

    return failedJobs.length;
  }

  async cleanupOldCompletedJobs(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.queueRepository.delete({
      status: QueueStatus.COMPLETED,
      completedAt: LessThan(cutoffDate),
    });

    return result.affected || 0;
  }
}
