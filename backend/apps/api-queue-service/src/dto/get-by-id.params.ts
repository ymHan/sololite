// apps/api-queue-service/src/queue/dto/get-by-id.params.ts
import { IsUUID } from 'class-validator';

export class GetByIdParams {
  @IsUUID()
  id!: string;
}
