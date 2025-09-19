import { Injectable, Logger } from '@nestjs/common';
import { SagaStep } from './saga-step';
import { SagaTransaction } from './saga-transaction';

export interface CompensationStrategy {
  name: string;
  execute: (transaction: SagaTransaction, step: SagaStep) => Promise<void>;
  retryable?: boolean;
  maxRetries?: number;
}

export interface CompensationResult {
  success: boolean;
  compensatedSteps: string[];
  failedCompensations: string[];
  totalTime: number;
}

@Injectable()
export class SagaCompensationService {
  private readonly logger = new Logger(SagaCompensationService.name);
  private readonly strategies: Map<string, CompensationStrategy> = new Map();

  constructor() {
    this.registerDefaultStrategies();
  }

  registerStrategy(strategy: CompensationStrategy): void {
    this.strategies.set(strategy.name, strategy);
    this.logger.log(`Compensation strategy registered: ${strategy.name}`);
  }

  async executeCompensation(
    transaction: SagaTransaction,
    steps: SagaStep[],
    strategyName: string = 'default'
  ): Promise<CompensationResult> {
    const startTime = Date.now();
    const compensatedSteps: string[] = [];
    const failedCompensations: string[] = [];

    this.logger.log(`Starting compensation for saga ${transaction.getSagaId()} using strategy: ${strategyName}`);

    const strategy = this.strategies.get(strategyName);
    if (!strategy) {
      throw new Error(`Compensation strategy not found: ${strategyName}`);
    }

    // Execute compensation in reverse order
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      
      try {
        this.logger.debug(`Compensating step: ${step.name}`);
        
        await strategy.execute(transaction, step);
        compensatedSteps.push(step.name);
        
        this.logger.debug(`Successfully compensated step: ${step.name}`);
      } catch (error) {
        this.logger.error(`Failed to compensate step ${step.name}:`, error);
        failedCompensations.push(step.name);
        
        // Continue with other compensations unless strategy is not retryable
        if (!strategy.retryable) {
          break;
        }
      }
    }

    const result: CompensationResult = {
      success: failedCompensations.length === 0,
      compensatedSteps,
      failedCompensations,
      totalTime: Date.now() - startTime,
    };

    this.logger.log(`Compensation completed for saga ${transaction.getSagaId()}:`, result);
    
    return result;
  }

  private registerDefaultStrategies(): void {
    // Default compensation strategy
    this.registerStrategy({
      name: 'default',
      execute: async (transaction: SagaTransaction, step: SagaStep) => {
        await step.compensate(transaction.getContext().data);
      },
      retryable: true,
      maxRetries: 3,
    });

    // Immediate compensation strategy (no retries)
    this.registerStrategy({
      name: 'immediate',
      execute: async (transaction: SagaTransaction, step: SagaStep) => {
        await step.compensate(transaction.getContext().data);
      },
      retryable: false,
    });

    // Delayed compensation strategy
    this.registerStrategy({
      name: 'delayed',
      execute: async (transaction: SagaTransaction, step: SagaStep) => {
        // Add delay before compensation
        await new Promise(resolve => setTimeout(resolve, 1000));
        await step.compensate(transaction.getContext().data);
      },
      retryable: true,
      maxRetries: 2,
    });
  }

  async executePartialCompensation(
    transaction: SagaTransaction,
    steps: SagaStep[],
    fromStepIndex: number,
    strategyName: string = 'default'
  ): Promise<CompensationResult> {
    const stepsToCompensate = steps.slice(0, fromStepIndex + 1);
    return this.executeCompensation(transaction, stepsToCompensate, strategyName);
  }

  async executeSelectiveCompensation(
    transaction: SagaTransaction,
    steps: SagaStep[],
    stepNames: string[],
    strategyName: string = 'default'
  ): Promise<CompensationResult> {
    const stepsToCompensate = steps.filter(step => stepNames.includes(step.name));
    return this.executeCompensation(transaction, stepsToCompensate, strategyName);
  }

  // Compensation health check
  async healthCheck(): Promise<{ status: string; strategies: string[] }> {
    return {
      status: 'healthy',
      strategies: Array.from(this.strategies.keys()),
    };
  }
}
