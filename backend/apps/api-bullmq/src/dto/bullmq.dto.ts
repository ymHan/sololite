import { IsString, IsNotEmpty, IsOptional, IsEnum, IsNumber, IsDateString } from 'class-validator';

export enum JobType {
  PROCESS_VIDEO = 'PROCESS_VIDEO',
  GENERATE_THUMBNAIL = 'GENERATE_THUMBNAIL',
  TRANSCODE_VIDEO = 'TRANSCODE_VIDEO',
  UPLOAD_TO_CDN = 'UPLOAD_TO_CDN',
}

export enum ReservationStatus {
  WAITING = 'WAITING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
}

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
