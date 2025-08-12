// apps/api-queue-service/src/queue/dto/update-status.dto.ts
import { IsUUID, IsOptional, IsEnum } from 'class-validator';
import { ReservationStatus } from '@entities/queue-service'; // 경로 프로젝트 구조에 맞게

export class UpdateStatusDto {
  @IsUUID()
  id!: string;

  @IsEnum(ReservationStatus) // ✅ enum으로 검증
  status!: ReservationStatus; // ✅ enum 타입으로 선언

  @IsUUID()
  @IsOptional()
  updatedBy?: string;
}
