import { IsString, IsNotEmpty, IsOptional, IsEnum, IsNumber, IsDateString } from 'class-validator';
import { ReservationStatus, JobType } from '@libs/entities/bullmq-service';

// Re-export enums from entities for convenience
export { ReservationStatus, JobType };

export class CreateJobDto {
  @IsString()
  @IsNotEmpty()
  queueName: string;

  @IsString()
  @IsNotEmpty()
  jobName: string;

  @IsOptional()
  jobData?: Record<string, any>;
}

export class CreateChannelDto {
  @IsString()
  @IsNotEmpty()
  partnerId: string;

  @IsString()
  @IsNotEmpty()
  channelKey: string;

  @IsString()
  @IsNotEmpty()
  name: string;
}

export class CreateReservationDto {
  @IsString()
  @IsNotEmpty()
  partnerId: string;

  @IsString()
  @IsNotEmpty()
  channelKey: string;

  @IsDateString()
  @IsNotEmpty()
  startTime: string;

  @IsDateString()
  @IsNotEmpty()
  endTime: string;

  @IsOptional()
  overlayRequired?: boolean;

  @IsOptional()
  createdBy?: string;

  @IsOptional()
  createdByType?: string;
}

export class UpdateReservationStatusDto {
  @IsEnum(ReservationStatus)
  @IsNotEmpty()
  status: ReservationStatus;

  @IsOptional()
  @IsString()
  updatedBy?: string;
}

export class CancelReservationDto {
  @IsOptional()
  @IsString()
  cancelledBy?: string;
}

export class UpdateQueueSettingsDto {
  @IsOptional()
  @IsNumber()
  maxConcurrency?: number;

  @IsOptional()
  @IsNumber()
  delayMs?: number;

  @IsOptional()
  @IsNumber()
  attempts?: number;
}
