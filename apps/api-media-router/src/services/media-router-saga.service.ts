import { Injectable, Logger } from '@nestjs/common';
import { SagaOrchestrator } from '@libs/saga';
import { SagaStep } from '@libs/saga';
import { MediaRouterService } from './media-router.service';
import { StreamService } from './stream.service';

export interface CreateRouteStepData {
  routeId: string;
  cameraId: string;
  routeData: Record<string, unknown>;
}

export interface CreateStreamStepData {
  streamId: string;
  routeId: string;
  streamData: Record<string, unknown>;
}

@Injectable()
export class MediaRouterSagaService {
  private readonly logger = new Logger(MediaRouterSagaService.name);

  constructor(
    private readonly mediaRouterService: MediaRouterService,
    private readonly streamService: StreamService,
    private readonly sagaOrchestrator: SagaOrchestrator,
  ) {}

  async createRouteWithStream(routeData: Record<string, unknown>, streamData: Record<string, unknown>): Promise<Record<string, unknown>> {
    const sagaId = `create-route-stream-${Date.now()}`;

    const steps: SagaStep[] = [
      {
        name: 'Create Media Route',
        execute: async (data: CreateRouteStepData) => {
          this.logger.log(`Creating route: ${data.routeId}`);
          // 실제 라우트 생성 로직
          const route = await this.mediaRouterService.createRoute(data.routeData as any);
          return { routeId: data.routeId, route, success: true };
        },
        compensate: async (data: CreateRouteStepData) => {
          this.logger.log(`Compensating route creation: ${data.routeId}`);
          // 라우트 생성 롤백 로직
          try {
            await this.mediaRouterService.deleteRoute(data.routeId);
          } catch (error) {
            this.logger.error(`Failed to compensate route creation: ${error.message}`);
          }
        },
      },
      {
        name: 'Create Media Stream',
        execute: async (data: CreateStreamStepData) => {
          this.logger.log(`Creating stream: ${data.streamId}`);
          // 실제 스트림 생성 로직
          const stream = await this.streamService.createStream({
            ...data.streamData,
            routeId: data.routeId,
          } as any);
          return { streamId: data.streamId, stream, success: true };
        },
        compensate: async (data: CreateStreamStepData) => {
          this.logger.log(`Compensating stream creation: ${data.streamId}`);
          // 스트림 생성 롤백 로직
          try {
            await this.streamService.deleteStream(data.streamId);
          } catch (error) {
            this.logger.error(`Failed to compensate stream creation: ${error.message}`);
          }
        },
      },
      {
        name: 'Activate Route',
        execute: async (data: CreateRouteStepData) => {
          this.logger.log(`Activating route: ${data.routeId}`);
          // 실제 라우트 활성화 로직
          const route = await this.mediaRouterService.activateRoute(data.routeId);
          return { routeId: data.routeId, route, success: true };
        },
        compensate: async (data: CreateRouteStepData) => {
          this.logger.log(`Compensating route activation: ${data.routeId}`);
          // 라우트 활성화 롤백 로직
          try {
            await this.mediaRouterService.deactivateRoute(data.routeId);
          } catch (error) {
            this.logger.error(`Failed to compensate route activation: ${error.message}`);
          }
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
      return result as unknown as Record<string, unknown>;
    } catch (error) {
      this.logger.error(`Saga ${sagaId} failed:`, error);
      throw error;
    }
  }

  async deleteRouteWithStream(routeId: string, streamId: string): Promise<Record<string, unknown>> {
    const sagaId = `delete-route-stream-${Date.now()}`;

    const steps: SagaStep[] = [
      {
        name: 'Deactivate Route',
        execute: async (data: { routeId: string }) => {
          this.logger.log(`Deactivating route: ${data.routeId}`);
          // 실제 라우트 비활성화 로직
          const route = await this.mediaRouterService.deactivateRoute(data.routeId);
          return { routeId: data.routeId, route, success: true };
        },
        compensate: async (data: { routeId: string }) => {
          this.logger.log(`Compensating route deactivation: ${data.routeId}`);
          // 라우트 비활성화 롤백 로직
          try {
            await this.mediaRouterService.activateRoute(data.routeId);
          } catch (error) {
            this.logger.error(`Failed to compensate route deactivation: ${error.message}`);
          }
        },
      },
      {
        name: 'Delete Stream',
        execute: async (data: { streamId: string }) => {
          this.logger.log(`Deleting stream: ${data.streamId}`);
          // 실제 스트림 삭제 로직
          await this.streamService.deleteStream(data.streamId);
          return { streamId: data.streamId, success: true };
        },
        compensate: async (data: { streamId: string }) => {
          this.logger.log(`Compensating stream deletion: ${data.streamId}`);
          // 스트림 삭제 롤백 로직
          try {
            // 스트림을 다시 생성하는 것은 복잡하므로 로그만 남김
            this.logger.warn(
              `Stream ${data.streamId} deletion cannot be compensated - manual intervention required`,
            );
          } catch (error) {
            this.logger.error(`Failed to compensate stream deletion: ${error.message}`);
          }
        },
      },
      {
        name: 'Delete Route',
        execute: async (data: { routeId: string }) => {
          this.logger.log(`Deleting route: ${data.routeId}`);
          // 실제 라우트 삭제 로직
          await this.mediaRouterService.deleteRoute(data.routeId);
          return { routeId: data.routeId, success: true };
        },
        compensate: async (data: { routeId: string }) => {
          this.logger.log(`Compensating route deletion: ${data.routeId}`);
          // 라우트 삭제 롤백 로직
          try {
            // 라우트를 다시 생성하는 것은 복잡하므로 로그만 남김
            this.logger.warn(
              `Route ${data.routeId} deletion cannot be compensated - manual intervention required`,
            );
          } catch (error) {
            this.logger.error(`Failed to compensate route deletion: ${error.message}`);
          }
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
      return result as unknown as Record<string, unknown>;
    } catch (error) {
      this.logger.error(`Saga ${sagaId} failed:`, error);
      throw error;
    }
  }
}
