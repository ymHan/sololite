import { IsString, IsOptional, IsObject } from 'class-validator';

export class CreateChannelDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  partnerId?: string;

  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}

export class UpdateChannelDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}

export class GetChannelsQueryDto {
  @IsOptional()
  @IsString()
  partnerId?: string;
}

export class CreateReservationDto {
  @IsString()
  channelId: string;

  @IsOptional()
  @IsString()
  scheduledTime?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class UpdateReservationDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  scheduledTime?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class GetReservationsQueryDto {
  @IsOptional()
  @IsString()
  channelId?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

export class AddJobDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsObject()
  data?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  options?: Record<string, unknown>;
}

export class GetJobsQueryDto {
  @IsOptional()
  @IsString()
  status?: string;
}

export class UpdateQueueSettingsDto {
  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}

export class UpdateJobMetadataDto {
  @IsObject()
  metadata: Record<string, unknown>;
}
