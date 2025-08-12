// backend/libs/common/saga/saga.orchestrator.ts
import { Injectable, Logger } from '@nestjs/common';
import { SagaStep, SagaContext } from './saga.types';

@Injectable()
export class SagaOrchestrator {
  private readonly logger = new Logger(SagaOrchestrator.name);

  async execute<T = unknown>(steps: SagaStep<T>[], context: SagaContext<T>) {
    const executed: SagaStep<T>[] = [];
    // bag이 없으면 초기화
    if (!context.bag) context.bag = {};

    let failingStep: SagaStep<T> | undefined;

    try {
      for (const step of steps) {
        step.status = 'pending';
        this.logger.log(`[Saga:${context.sagaId}] Executing step: ${step.name}`);

        const runner = step.timeoutMs
          ? withTimeout(step.execute(context), step.timeoutMs)
          : step.execute(context);

        await runner;

        step.status = 'completed';
        executed.push(step);
        this.logger.log(`[Saga:${context.sagaId}] Step completed: ${step.name}`);
      }

      this.logger.log(`[Saga:${context.sagaId}] All steps completed successfully`);
    } catch (err: unknown) {
      failingStep = executed.length ? executed[executed.length - 1] : undefined;
      if (failingStep && failingStep.status !== 'completed') {
        failingStep.status = 'failed';
      }
      this.logger.error(
        `[Saga:${context.sagaId}] Failed at step: ${executed.at(-1)?.name ?? 'initial'} - ${err instanceof Error ? err.message : JSON.stringify(err)}`,
      );

      // 보상 트랜잭션 실행 (역순)
      for (const step of executed.reverse()) {
        if (step.compensate) {
          this.logger.warn(`[Saga:${context.sagaId}] Compensating step: ${step.name}`);
          try {
            await step.compensate(context);
            step.status = 'compensated';
          } catch (compErr) {
            this.logger.error(
              `[Saga:${context.sagaId}] Compensation failed for step: ${step.name} - ${compErr}`,
            );
          }
        }
      }

      throw err;
    }
  }
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Step timeout: ${ms}`)), ms);
    p.then((v) => {
      clearTimeout(t);
      resolve(v);
    }).catch((e) => {
      clearTimeout(t);
      reject(e);
    });
  });
}
