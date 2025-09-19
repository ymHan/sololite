import { Logger } from '@nestjs/common';

export interface TransactionContext {
  sagaId: string;
  stepIndex: number;
  data: any;
  metadata?: Record<string, any>;
}

export class SagaTransaction {
  private readonly logger = new Logger(SagaTransaction.name);
  private readonly sagaId: string;
  private readonly steps: string[];
  private readonly context: TransactionContext;
  private readonly startTime: Date;

  constructor(sagaId: string, steps: any[]) {
    this.sagaId = sagaId;
    this.steps = steps.map(step => step.name);
    this.startTime = new Date();
    this.context = {
      sagaId,
      stepIndex: 0,
      data: {},
      metadata: {},
    };
  }

  getSagaId(): string {
    return this.sagaId;
  }

  getContext(): TransactionContext {
    return { ...this.context };
  }

  updateContext(updates: Partial<TransactionContext>): void {
    Object.assign(this.context, updates);
    this.logger.debug(`Transaction context updated for saga ${this.sagaId}`);
  }

  getCurrentStep(): string | null {
    if (this.context.stepIndex >= this.steps.length) {
      return null;
    }
    return this.steps[this.context.stepIndex];
  }

  getNextStep(): string | null {
    const nextIndex = this.context.stepIndex + 1;
    if (nextIndex >= this.steps.length) {
      return null;
    }
    return this.steps[nextIndex];
  }

  advanceStep(): boolean {
    if (this.context.stepIndex < this.steps.length - 1) {
      this.context.stepIndex++;
      this.logger.debug(`Advanced to step ${this.context.stepIndex}: ${this.getCurrentStep()}`);
      return true;
    }
    return false;
  }

  isCompleted(): boolean {
    return this.context.stepIndex >= this.steps.length;
  }

  getExecutionTime(): number {
    return Date.now() - this.startTime.getTime();
  }

  getProgress(): { current: number; total: number; percentage: number } {
    const current = this.context.stepIndex;
    const total = this.steps.length;
    const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
    
    return { current, total, percentage };
  }

  addMetadata(key: string, value: any): void {
    if (!this.context.metadata) {
      this.context.metadata = {};
    }
    this.context.metadata[key] = value;
  }

  getMetadata(key: string): any {
    return this.context.metadata?.[key];
  }

  getAllMetadata(): Record<string, any> {
    return { ...this.context.metadata };
  }

  // Transaction state management
  private transactionState: 'pending' | 'running' | 'completed' | 'failed' | 'compensating' = 'pending';

  getState(): string {
    return this.transactionState;
  }

  setState(state: 'pending' | 'running' | 'completed' | 'failed' | 'compensating'): void {
    this.transactionState = state;
    this.logger.debug(`Transaction state changed to: ${state}`);
  }

  isRunning(): boolean {
    return this.transactionState === 'running';
  }

  isCompleted(): boolean {
    return this.transactionState === 'completed';
  }

  isFailed(): boolean {
    return this.transactionState === 'failed';
  }

  isCompensating(): boolean {
    return this.transactionState === 'compensating';
  }

  // Rollback support
  private rollbackSteps: string[] = [];

  addRollbackStep(stepName: string): void {
    this.rollbackSteps.push(stepName);
  }

  getRollbackSteps(): string[] {
    return [...this.rollbackSteps];
  }

  clearRollbackSteps(): void {
    this.rollbackSteps = [];
  }

  // Performance tracking
  private stepTimings: Map<string, number> = new Map();

  recordStepTiming(stepName: string, duration: number): void {
    this.stepTimings.set(stepName, duration);
  }

  getStepTimings(): Map<string, number> {
    return new Map(this.stepTimings);
  }

  getAverageStepTime(): number {
    if (this.stepTimings.size === 0) {
      return 0;
    }
    
    const totalTime = Array.from(this.stepTimings.values()).reduce((sum, time) => sum + time, 0);
    return totalTime / this.stepTimings.size;
  }
}
