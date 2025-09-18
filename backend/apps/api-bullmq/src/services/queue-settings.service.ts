import { Injectable } from '@nestjs/common';

@Injectable()
export class QueueSettingsService {
  async findAllActive() {
    return [];
  }

  async findByQueueName(queueName: string) {
    return null;
  }

  async upsert(queueName: string, settingsData: any) {
    return { queueName, ...settingsData };
  }

  async delete(queueName: string) {
    return true;
  }
}
