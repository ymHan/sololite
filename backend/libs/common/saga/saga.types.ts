export type SagaStepStatus = 'pending' | 'compensated' | 'completed' | 'failed';

export interface SagaContext<T = unknown, TBag extends object = Record<string, unknown>> {
  sagaId: string; // SAGA 인스턴스 ID
  payload: T; // 입력 페이로드
  bag: TBag; // 스텝 간 공유 데이터
  requestId?: string; //멱등성 키
}

export interface SagaStep<T = unknown> {
  name: string;
  execute: (context: SagaContext<T>) => Promise<void>;
  compensate?: (context: SagaContext<T>) => Promise<void>;
  status?: SagaStepStatus;
  timeoutMs?: number;
}
