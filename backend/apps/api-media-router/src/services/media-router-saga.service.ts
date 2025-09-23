import { Injectable, Logger } from '@nestjs/common';
import { SagaOrchestrator } from '@libs/saga';
import { SagaStep } from '@libs/saga';

export interface CreateRouteStepData {
  routeId: string;
  cameraId: string;
  routeData: any;
}

export interface CreateStreamStepData {
  streamId: string;
  routeId: string;
  streamData: any;
}

@Injectable()
export class MediaRouterSagaService {
  private readonly logger = new Logger(MediaRouterSagaService.name);

  constructor(private readonly sagaOrchestrator: SagaOrchestrator) {}

  async createRouteWithStream(routeData: any, streamData: any): Promise<any> {
    const sagaId = `create-route-stream-${Date.now()}`;
    
    const steps: SagaStep[] = [
      {
        name: 'Create Media Route',
        execute: async (data: CreateRouteStepData) => {
          this.logger.log(`Creating route: ${data.routeId}`);
          // TODO: 실제 라우트 생성 로직
          return { routeId: data.routeId, success: true };
        },
        compensate: async (data: CreateRouteStepData) => {
          this.logger.log(`Compensating route creation: ${data.routeId}`);
          // TODO: 라우트 생성 롤백 로직
        },
      },
      {
        name: 'Create Media Stream',
        execute: async (data: CreateStreamStepData) => {
          this.logger.log(`Creating stream: ${data.streamId}`);
          // TODO: 실제 스트림 생성 로직
          return { streamId: data.streamId, success: true };
        },
        compensate: async (data: CreateStreamStepData) => {
          this.logger.log(`Compensating stream creation: ${data.streamId}`);
          // TODO: 스트림 생성 롤백 로직
        },
      },
      {
        name: 'Activate Route',
        execute: async (data: CreateRouteStepData) => {
          this.logger.log(`Activating route: ${data.routeId}`);
          // TODO: 실제 라우트 활성화 로직
          return { routeId: data.routeId, success: true };
        },
        compensate: async (data: CreateRouteStepData) => {
          this.logger.log(`Compensating route activation: ${data.routeId}`);
          // TODO: 라우트 활성화 롤백 로직
        },
      },
    ];

    try {
      const sagaDefinition = {
        sagaId,
        steps,
        timeout: 30000, // 30초 타임아웃
        retryable: true,
        maxRetries: 3,
      };
      
      const initialData = {
        routeId: `route-${Date.now()}`,
        cameraId: routeData.cameraId,
        routeData,
        streamId: `stream-${Date.now()}`,
        streamData,
      };
      
      const result = await this.sagaOrchestrator.executeSaga(sagaDefinition, initialData);
      this.logger.log(`Saga ${sagaId} completed successfully`);
      return result;
    } catch (error) {
      this.logger.error(`Saga ${sagaId} failed:`, error);
      throw error;
    }
  }

  async deleteRouteWithStream(routeId: string, streamId: string): Promise<any> {
    const sagaId = `delete-route-stream-${Date.now()}`;
    
    const steps: SagaStep[] = [
      {
        name: 'Deactivate Route',
        execute: async (data: { routeId: string }) => {
          this.logger.log(`Deactivating route: ${data.routeId}`);
          // TODO: 실제 라우트 비활성화 로직
          return { routeId: data.routeId, success: true };
        },
        compensate: async (data: { routeId: string }) => {
          this.logger.log(`Compensating route deactivation: ${data.routeId}`);
          // TODO: 라우트 비활성화 롤백 로직
        },
      },
      {
        name: 'Delete Stream',
        execute: async (data: { streamId: string }) => {
          this.logger.log(`Deleting stream: ${data.streamId}`);
          // TODO: 실제 스트림 삭제 로직
          return { streamId: data.streamId, success: true };
        },
        compensate: async (data: { streamId: string }) => {
          this.logger.log(`Compensating stream deletion: ${data.streamId}`);
          // TODO: 스트림 삭제 롤백 로직
        },
      },
      {
        name: 'Delete Route',
        execute: async (data: { routeId: string }) => {
          this.logger.log(`Deleting route: ${data.routeId}`);
          // TODO: 실제 라우트 삭제 로직
          return { routeId: data.routeId, success: true };
        },
        compensate: async (data: { routeId: string }) => {
          this.logger.log(`Compensating route deletion: ${data.routeId}`);
          // TODO: 라우트 삭제 롤백 로직
        },
      },
    ];

    try {
      const sagaDefinition = {
        sagaId,
        steps,
        timeout: 30000, // 30초 타임아웃
        retryable: true,
        maxRetries: 3,
      };
      
      const initialData = { routeId, streamId };
      
      const result = await this.sagaOrchestrator.executeSaga(sagaDefinition, initialData);
      this.logger.log(`Saga ${sagaId} completed successfully`);
      return result;
    } catch (error) {
      this.logger.error(`Saga ${sagaId} failed:`, error);
      throw error;
    }
  }
}
