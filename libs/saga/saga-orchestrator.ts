import { Injectable, Logger } from '@nestjs/common';
import { SagaStep, SagaStepExecutor, SagaStepResult } from './saga-step';
import { SagaStateService } from './saga-state';

export interface SagaDefinition<T = any> {
  sagaId: string;
  steps: SagaStep<T>[];
  timeout?: number;
  retryable?: boolean;
  maxRetries?: number;
}

export interface SagaExecutionResult<T = any> {
  sagaId: string;
  success: boolean;
  data?: T;
  error?: Error;
  executedSteps: SagaStepResult[];
  compensatedSteps: string[];
  totalExecutionTime: number;
}

@Injectable()
export class SagaOrchestrator {
  private readonly logger = new Logger(SagaOrchestrator.name);
  private readonly stepExecutor = new SagaStepExecutor();

  constructor(private sagaStateService: SagaStateService) {}

  async executeSaga<T>(
    definition: SagaDefinition<T>,
    initialData: T,
  ): Promise<SagaExecutionResult<T>> {
    const sagaId = definition.sagaId;
    const startTime = Date.now();

    this.logger.log(`Starting saga execution: ${sagaId}`);

    // Create saga context
    const sagaContext = {
      sagaId,
      steps: definition.steps,
      startTime: Date.now(),
      currentStep: 0,
      data: initialData,
    };

    try {
      // Save initial state
      await this.sagaStateService.saveSagaState(sagaId, {
        status: 'running',
        currentStep: 0,
        data: initialData,
        executedSteps: [],
      });

      const executedSteps: SagaStepResult[] = [];
      let currentData = initialData;

      // Execute steps sequentially
      for (let i = 0; i < definition.steps.length; i++) {
        const step = definition.steps[i];
        this.logger.log(`Executing step ${i + 1}/${definition.steps.length}: ${step.name}`);

        const stepResult = await this.stepExecutor.executeStep(step, currentData);
        executedSteps.push(stepResult);

        if (!stepResult.success) {
          this.logger.error(
            `Step ${step.name} failed: ${stepResult.error?.message || 'Unknown error'}`,
            stepResult.error?.stack,
          );

          // Execute compensation for all executed steps in reverse order
          const compensatedSteps = await this.compensateExecutedSteps(
            definition.steps.slice(0, i),
            initialData,
          );

          return {
            sagaId,
            success: false,
            error: stepResult.error,
            executedSteps,
            compensatedSteps,
            totalExecutionTime: Date.now() - startTime,
          };
        }

        // Update data for next step
        if (stepResult.data) {
          currentData = { ...currentData, ...stepResult.data };
        }

        // Update saga state
        await this.sagaStateService.updateSagaState(sagaId, {
          currentStep: i + 1,
          data: currentData,
          executedSteps: executedSteps.map((s) => s.stepName),
        });
      }

      // Mark saga as completed
      await this.sagaStateService.updateSagaState(sagaId, {
        status: 'completed',
      });

      this.logger.log(`Saga ${sagaId} completed successfully`);

      return {
        sagaId,
        success: true,
        data: currentData,
        executedSteps,
        compensatedSteps: [],
        totalExecutionTime: Date.now() - startTime,
      };
    } catch (error) {
      this.logger.error(`Saga ${sagaId} failed with unexpected error:`, error);

      // Cleanup saga state
      await this.sagaStateService.deleteSagaState(sagaId);

      throw error;
    }
  }

  private async compensateExecutedSteps<T>(steps: SagaStep<T>[], data: T): Promise<string[]> {
    const compensatedSteps: string[] = [];

    // Execute compensation in reverse order
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      this.logger.log(`Compensating step: ${step.name}`);

      await this.stepExecutor.compensateStep(step, data);
      compensatedSteps.push(step.name);
    }

    return compensatedSteps;
  }

  async getSagaStatus(sagaId: string) {
    return this.sagaStateService.getSagaState(sagaId);
  }

  async cancelSaga(sagaId: string) {
    const state = await this.sagaStateService.getSagaState(sagaId);
    if (!state || state.status === 'completed') {
      throw new Error(`Saga ${sagaId} not found or already completed`);
    }

    // Mark as cancelled and trigger compensation
    await this.sagaStateService.updateSagaState(sagaId, {
      status: 'cancelled',
    });

    this.logger.log(`Saga ${sagaId} cancelled`);
  }
}
