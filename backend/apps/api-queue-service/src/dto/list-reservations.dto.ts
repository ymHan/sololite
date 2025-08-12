// apps/api-queue-service/src/queue/dto/list-reservations.dto.ts
import { IsOptional, IsUUID, IsInt, Min, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ReservationStatus } from '@entities/queue-service';

export class ListReservationsDto {
  @IsUUID()
  @IsOptional()
  partnerId?: string;

  @IsEnum(ReservationStatus)
  @IsOptional()
  status?: ReservationStatus;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 50;
}
