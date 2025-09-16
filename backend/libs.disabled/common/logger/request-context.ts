// libs/common/logger/request-context.ts
import { AsyncLocalStorage } from 'async_hooks';

type Ctx = { correlationId: string | undefined };
export const als = new AsyncLocalStorage<Ctx>();

export function withRequestContext<T>(correlationId: string | undefined, fn: () => T) {
  return als.run({ correlationId }, fn);
}

export function getCorrelationId(): string | undefined {
  return als.getStore()?.correlationId;
}
