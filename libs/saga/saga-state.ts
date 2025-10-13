import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SagaStateEntity } from '@libs/entities/saga-service';

export interface SagaStateData {
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  currentStep: number;
  data: any;
  executedSteps: string[];
  error?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

@Injectable()
export class SagaStateService {
  private readonly logger = new Logger(SagaStateService.name);

  constructor(
    @InjectRepository(SagaStateEntity, 'write')
    private writeRepository: Repository<SagaStateEntity>,
    @InjectRepository(SagaStateEntity, 'read')
    private readRepository: Repository<SagaStateEntity>,
  ) {}

  async saveSagaState(sagaId: string, state: SagaStateData): Promise<void> {
    try {
      const entity = this.writeRepository.create({
        sagaId,
        status: state.status,
        currentStep: state.currentStep,
        data: state.data,
        executedSteps: state.executedSteps,
        error: state.error,
      });

      await this.writeRepository.save(entity);
      this.logger.debug(`Saga state saved: ${sagaId}`);
    } catch (error) {
      this.logger.error(`Failed to save saga state for ${sagaId}:`, error);
      throw error;
    }
  }

  async updateSagaState(sagaId: string, updates: Partial<SagaStateData>): Promise<void> {
    try {
      await this.writeRepository.update(
        { sagaId },
        {
          ...updates,
          updatedAt: new Date(),
        }
      );
      this.logger.debug(`Saga state updated: ${sagaId}`);
    } catch (error) {
      this.logger.error(`Failed to update saga state for ${sagaId}:`, error);
      throw error;
    }
  }

  async getSagaState(sagaId: string): Promise<SagaStateData | null> {
    try {
      const entity = await this.readRepository.findOne({
        where: { sagaId },
      });

      if (!entity) {
        return null;
      }

      return {
        status: entity.status as any,
        currentStep: entity.currentStep,
        data: entity.data,
        executedSteps: entity.executedSteps,
        error: entity.error,
        createdAt: entity.createdAt,
        updatedAt: entity.updatedAt,
      };
    } catch (error) {
      this.logger.error(`Failed to get saga state for ${sagaId}:`, error);
      throw error;
    }
  }

  async deleteSagaState(sagaId: string): Promise<void> {
    try {
      await this.writeRepository.delete({ sagaId });
      this.logger.debug(`Saga state deleted: ${sagaId}`);
    } catch (error) {
      this.logger.error(`Failed to delete saga state for ${sagaId}:`, error);
      throw error;
    }
  }

  async getSagaStatesByStatus(status: string): Promise<SagaStateData[]> {
    try {
      const entities = await this.readRepository.find({
        where: { status },
        order: { createdAt: 'DESC' },
      });

      return entities.map(entity => ({
        status: entity.status as any,
        currentStep: entity.currentStep,
        data: entity.data,
        executedSteps: entity.executedSteps,
        error: entity.error,
        createdAt: entity.createdAt,
        updatedAt: entity.updatedAt,
      }));
    } catch (error) {
      this.logger.error(`Failed to get saga states by status ${status}:`, error);
      throw error;
    }
  }

  async cleanupCompletedSagas(olderThanDays: number = 7): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

      const result = await this.writeRepository
        .createQueryBuilder()
        .delete()
        .where('status = :status', { status: 'completed' })
        .andWhere('updatedAt < :cutoffDate', { cutoffDate })
        .execute();

      this.logger.log(`Cleaned up ${result.affected} completed saga states`);
      return result.affected || 0;
    } catch (error) {
      this.logger.error('Failed to cleanup completed sagas:', error);
      throw error;
    }
  }
}
