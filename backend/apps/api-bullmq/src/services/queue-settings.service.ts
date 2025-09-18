import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QueueSettings } from '@libs/entities/bullmq-service';

@Injectable()
export class QueueSettingsService {
  private readonly logger = new Logger(QueueSettingsService.name);

  constructor(
    @InjectRepository(QueueSettings)
    private queueSettingsRepository: Repository<QueueSettings>,
  ) {}

  async findAllActive() {
    try {
      return await this.queueSettingsRepository.find({
        where: { isActive: true },
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error('Failed to find active queue settings:', error);
      return [];
    }
  }

  async findByQueueName(queueName: string) {
    try {
      return await this.queueSettingsRepository.findOne({
        where: { queueName, isActive: true },
      });
    } catch (error) {
      this.logger.error(`Failed to find queue settings for ${queueName}:`, error);
      return null;
    }
  }

  async upsert(queueName: string, settingsData: {
    concurrency?: number;
    removeOnComplete?: number;
    removeOnFail?: number;
    attempts?: number;
    backoff?: {
      type: 'fixed' | 'exponential';
      delay: number;
    };
    delay?: number;
    priority?: number;
    jobId?: string;
    repeat?: {
      pattern?: string;
      tz?: string;
    };
    settings?: any;
  }) {
    try {
      const existingSettings = await this.findByQueueName(queueName);

      if (existingSettings) {
        // 업데이트
        Object.assign(existingSettings, settingsData);
        existingSettings.updatedAt = new Date();
        
        const updatedSettings = await this.queueSettingsRepository.save(existingSettings);
        this.logger.debug(`Updated queue settings for ${queueName}`);
        return updatedSettings;
      } else {
        // 새로 생성
        const newSettings = this.queueSettingsRepository.create({
          queueName,
          concurrency: settingsData.concurrency || 1,
          removeOnComplete: settingsData.removeOnComplete || 10,
          removeOnFail: settingsData.removeOnFail || 5,
          attempts: settingsData.attempts || 3,
          backoff: settingsData.backoff || { type: 'exponential', delay: 2000 },
          delay: settingsData.delay || 0,
          priority: settingsData.priority || 0,
          jobId: settingsData.jobId,
          repeat: settingsData.repeat,
          settings: settingsData.settings || {},
          isActive: true,
        });

        const savedSettings = await this.queueSettingsRepository.save(newSettings);
        this.logger.debug(`Created queue settings for ${queueName}`);
        return savedSettings;
      }
    } catch (error) {
      this.logger.error(`Failed to upsert queue settings for ${queueName}:`, error);
      throw error;
    }
  }

  async delete(queueName: string) {
    try {
      const settings = await this.findByQueueName(queueName);
      if (!settings) {
        throw new NotFoundException(`Queue settings not found for ${queueName}`);
      }

      settings.isActive = false;
      settings.deletedAt = new Date();
      
      await this.queueSettingsRepository.save(settings);
      
      this.logger.debug(`Deleted queue settings for ${queueName}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to delete queue settings for ${queueName}:`, error);
      throw error;
    }
  }

  async updateConcurrency(queueName: string, concurrency: number) {
    try {
      const settings = await this.findByQueueName(queueName);
      if (!settings) {
        throw new NotFoundException(`Queue settings not found for ${queueName}`);
      }

      settings.concurrency = concurrency;
      settings.updatedAt = new Date();
      
      await this.queueSettingsRepository.save(settings);
      
      this.logger.debug(`Updated concurrency for ${queueName} to ${concurrency}`);
      return settings;
    } catch (error) {
      this.logger.error(`Failed to update concurrency for ${queueName}:`, error);
      throw error;
    }
  }

  async updateRetrySettings(queueName: string, attempts: number, backoff: { type: 'fixed' | 'exponential'; delay: number }) {
    try {
      const settings = await this.findByQueueName(queueName);
      if (!settings) {
        throw new NotFoundException(`Queue settings not found for ${queueName}`);
      }

      settings.attempts = attempts;
      settings.backoff = backoff;
      settings.updatedAt = new Date();
      
      await this.queueSettingsRepository.save(settings);
      
      this.logger.debug(`Updated retry settings for ${queueName}`);
      return settings;
    } catch (error) {
      this.logger.error(`Failed to update retry settings for ${queueName}:`, error);
      throw error;
    }
  }

  async updateCleanupSettings(queueName: string, removeOnComplete: number, removeOnFail: number) {
    try {
      const settings = await this.findByQueueName(queueName);
      if (!settings) {
        throw new NotFoundException(`Queue settings not found for ${queueName}`);
      }

      settings.removeOnComplete = removeOnComplete;
      settings.removeOnFail = removeOnFail;
      settings.updatedAt = new Date();
      
      await this.queueSettingsRepository.save(settings);
      
      this.logger.debug(`Updated cleanup settings for ${queueName}`);
      return settings;
    } catch (error) {
      this.logger.error(`Failed to update cleanup settings for ${queueName}:`, error);
      throw error;
    }
  }

  async getDefaultSettings() {
    return {
      concurrency: 1,
      removeOnComplete: 10,
      removeOnFail: 5,
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      delay: 0,
      priority: 0,
      settings: {},
    };
  }

  async resetToDefaults(queueName: string) {
    try {
      const defaultSettings = await this.getDefaultSettings();
      return await this.upsert(queueName, defaultSettings);
    } catch (error) {
      this.logger.error(`Failed to reset settings to defaults for ${queueName}:`, error);
      throw error;
    }
  }
}
