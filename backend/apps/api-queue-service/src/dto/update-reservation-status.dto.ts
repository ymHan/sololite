// apps/api-queue-service/src/dto/update-reservation-status.dto.ts
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ReservationStatus } from '@entities/queue-service/index';

export class UpdateReservationStatusDto {
  @IsEnum(ReservationStatus)
  status!: ReservationStatus;

  @IsOptional()
  @IsString()
  updatedBy?: string;
}
