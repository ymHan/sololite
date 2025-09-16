import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QueueSettings } from '@libs/entities/bullmq-service';

@Injectable()
export class QueueSettingsService {
  private readonly logger = new Logger(QueueSettingsService.name);

  constructor(
    @InjectRepository(QueueSettings)
    private readonly queueSettingsRepository: Repository<QueueSettings>,
  ) {}

  /**
   * 큐 설정 조회
   */
  async findByQueueName(queueName: string): Promise<QueueSettings> {
    const settings = await this.queueSettingsRepository.findOne({
      where: { queueName, deletedAt: null },
    });

    if (!settings) {
      throw new NotFoundException(`Queue settings not found for queue: ${queueName}`);
    }

    return settings;
  }

  /**
   * 모든 활성 큐 설정 조회
   */
  async findAllActive(): Promise<QueueSettings[]> {
    return this.queueSettingsRepository.find({
      where: { isActive: true, deletedAt: null },
      order: { queueName: 'ASC' },
    });
  }

  /**
   * 큐 설정 생성 또는 업데이트
   */
  async upsert(queueName: string, settingsData: Partial<QueueSettings>): Promise<QueueSettings> {
    const existingSettings = await this.queueSettingsRepository.findOne({
      where: { queueName, deletedAt: null },
    });

    if (existingSettings) {
      // 기존 설정 업데이트
      Object.assign(existingSettings, settingsData);
      return this.queueSettingsRepository.save(existingSettings);
    } else {
      // 새 설정 생성
      const newSettings = this.queueSettingsRepository.create({
        queueName,
        ...settingsData,
      });
      return this.queueSettingsRepository.save(newSettings);
    }
  }

  /**
   * 큐 설정 비활성화
   */
  async deactivate(queueName: string): Promise<void> {
    const settings = await this.findByQueueName(queueName);
    settings.isActive = false;
    await this.queueSettingsRepository.save(settings);
  }

  /**
   * 큐 설정 삭제 (soft delete)
   */
  async delete(queueName: string): Promise<void> {
    const settings = await this.findByQueueName(queueName);
    await this.queueSettingsRepository.softDelete(settings.id);
  }

  /**
   * 기본 큐 설정 초기화
   */
  async initializeDefaultSettings(): Promise<void> {
    const defaultQueues = [
      {
        queueName: 'recording',
        maxConcurrency: 5,
        retryAttempts: 3,
        retryDelayMs: 2000,
        removeOnComplete: 100,
        removeOnFail: 50,
      },
      {
        queueName: 'processing',
        maxConcurrency: 3,
        retryAttempts: 2,
        retryDelayMs: 1000,
        removeOnComplete: 50,
        removeOnFail: 25,
      },
    ];

    for (const queueConfig of defaultQueues) {
      await this.upsert(queueConfig.queueName, queueConfig);
    }

    this.logger.log('Default queue settings initialized');
  }
}
