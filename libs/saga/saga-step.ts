export interface SagaStep<T = any, R = any> {
  name: string;
  execute: (data: T) => Promise<R>;
  compensate: (data: T) => Promise<void>;
  retryable?: boolean;
  maxRetries?: number;
  timeout?: number;
}

export interface SagaStepResult<T = any> {
  success: boolean;
  data?: T;
  error?: Error;
  stepName: string;
  executionTime: number;
}

export class SagaStepExecutor {
  async executeStep<T, R>(
    step: SagaStep<T, R>,
    data: T,
    retryCount: number = 0
  ): Promise<SagaStepResult<R>> {
    const startTime = Date.now();
    
    try {
      const result = await this.executeWithTimeout(step.execute(data), step.timeout);
      
      return {
        success: true,
        data: result,
        stepName: step.name,
        executionTime: Date.now() - startTime,
      };
    } catch (error) {
      if (step.retryable && retryCount < (step.maxRetries || 3)) {
        return this.executeStep(step, data, retryCount + 1);
      }
      
      return {
        success: false,
        error: error as Error,
        stepName: step.name,
        executionTime: Date.now() - startTime,
      };
    }
  }

  async compensateStep<T>(
    step: SagaStep<T>,
    data: T
  ): Promise<void> {
    try {
      await this.executeWithTimeout(step.compensate(data), step.timeout);
    } catch (error) {
      // Log compensation error but don't throw
      console.error(`Compensation failed for step ${step.name}:`, error);
    }
  }

  private async executeWithTimeout<T>(
    promise: Promise<T>,
    timeout?: number
  ): Promise<T> {
    if (!timeout) {
      return promise;
    }

    return Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Step execution timeout')), timeout);
      }),
    ]);
  }
}
