import { IsString, IsOptional, IsNumber, IsBoolean, IsEnum, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';
import { OffsetPageRequestDto } from '@libs/common/dto';

export enum PublishProtocol {
  RTMP = 'rtmp',
  RTSP = 'rtsp',
  SRT = 'srt',
  RIST = 'rist',
}

export class CreatePublishTargetDto {
  @IsUUID()
  device_id!: string;

  @IsEnum(PublishProtocol)
  protocol!: PublishProtocol;

  @IsString()
  name!: string;

  @IsString()
  host!: string;

  @IsOptional()
  @IsNumber()
  port?: number;

  @IsOptional()
  @IsString()
  app?: string;

  @IsOptional()
  @IsString()
  stream_key?: string;

  @IsOptional()
  @IsString()
  username_ref?: string;

  @IsOptional()
  @IsString()
  querystring?: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsNumber()
  priority?: number;

  @IsOptional()
  extra?: Record<string, any>;
}

export class UpdatePublishTargetDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsEnum(PublishProtocol)
  protocol?: PublishProtocol;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  host?: string;

  @IsOptional()
  @IsNumber()
  port?: number;

  @IsOptional()
  @IsString()
  app?: string;

  @IsOptional()
  @IsString()
  stream_key?: string;

  @IsOptional()
  @IsString()
  username_ref?: string;

  @IsOptional()
  @IsString()
  querystring?: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsNumber()
  priority?: number;

  @IsOptional()
  extra?: Record<string, any>;
}

export class GetPublishTargetDto {
  @IsString()
  id!: string;
}

export class DeletePublishTargetDto {
  @IsString()
  id!: string;
}

export class ListPublishTargetsDto extends OffsetPageRequestDto {
  @IsUUID()
  device_id!: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
