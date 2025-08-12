// apps/api-queue-service/src/dto/get-reservations-query.dto.ts
import { IsOptional, IsString } from 'class-validator';

export class GetReservationsQueryDto {
  @IsOptional()
  @IsString()
  partnerId?: string;
}
