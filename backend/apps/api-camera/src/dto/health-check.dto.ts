import { IsString, IsOptional, IsNumber, IsBoolean, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';
import { OffsetPageRequestDto } from '@libs/common/dto';

export class CreateHealthCheckDto {
  @IsUUID()
  device_id!: string;

  @IsOptional()
  @Type(() => Date)
  checked_at?: Date;

  @IsOptional()
  @IsBoolean()
  reachable?: boolean;

  @IsOptional()
  @IsNumber()
  rtt_ms?: number;

  @IsOptional()
  @IsNumber()
  temperature_c?: number;

  @IsOptional()
  @IsString()
  sd_health?: string;

  @IsOptional()
  @IsString()
  last_alarm_code?: string;

  @IsOptional()
  extra?: Record<string, any>;
}

export class UpdateHealthCheckDto {
  @IsString()
  id!: string;

  @IsOptional()
  @Type(() => Date)
  checked_at?: Date;

  @IsOptional()
  @IsBoolean()
  reachable?: boolean;

  @IsOptional()
  @IsNumber()
  rtt_ms?: number;

  @IsOptional()
  @IsNumber()
  temperature_c?: number;

  @IsOptional()
  @IsString()
  sd_health?: string;

  @IsOptional()
  @IsString()
  last_alarm_code?: string;

  @IsOptional()
  extra?: Record<string, any>;
}

export class GetHealthCheckDto {
  @IsString()
  id!: string;
}

export class DeleteHealthCheckDto {
  @IsString()
  id!: string;
}

export class ListHealthChecksDto extends OffsetPageRequestDto {
  @IsUUID()
  device_id!: string;
}
