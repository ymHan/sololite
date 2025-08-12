// apps/api-queue-service/src/queue/dto/create-reservation.dto.ts
import { IsUUID, IsString, IsISO8601, IsBoolean, IsOptional } from 'class-validator';

export class CreateReservationDto {
  @IsUUID()
  partnerId!: string;

  @IsString()
  channelKey!: string;

  // 입력은 UTC ISO8601 문자열로 받고, 서비스에서 Date로 변환
  @IsISO8601()
  startTime!: string;

  @IsISO8601()
  endTime!: string;

  @IsBoolean()
  @IsOptional()
  overlayRequired?: boolean = false;

  @IsUUID()
  @IsOptional()
  createdBy?: string;

  @IsString()
  @IsOptional()
  createdByType?: 'api' | 'admin' | 'system';
}
