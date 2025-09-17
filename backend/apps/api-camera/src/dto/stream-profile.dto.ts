import { IsString, IsOptional, IsNumber, IsBoolean, IsEnum, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';
import { OffsetPageRequestDto } from '@libs/common/dto';

export enum StreamRole {
  MAIN = 'main',
  SUB1 = 'sub1',
  SUB2 = 'sub2',
  SUB3 = 'sub3',
}

export class CreateStreamProfileDto {
  @IsUUID()
  device_id!: string;

  @IsEnum(StreamRole)
  role!: StreamRole;

  @IsString()
  codec!: string;

  @IsString()
  resolution!: string;

  @IsNumber()
  fps!: number;

  @IsOptional()
  @IsNumber()
  frameRate?: number;

  @IsOptional()
  @IsNumber()
  bitrate?: number;

  @IsOptional()
  @IsNumber()
  bitrate_kbps?: number;

  @IsOptional()
  @IsNumber()
  gop?: number;

  @IsOptional()
  @IsString()
  profile_name?: string;

  @IsOptional()
  @IsNumber()
  rotation_deg?: number;

  @IsOptional()
  roi_regions?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  dnr_3d?: boolean;

  @IsOptional()
  @IsString()
  wdr_mode?: string;

  @IsOptional()
  @IsBoolean()
  ssa_enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  smart_codec?: boolean;

  @IsOptional()
  @IsBoolean()
  ai_codec?: boolean;

  @IsOptional()
  extra?: Record<string, any>;
}

export class UpdateStreamProfileDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsEnum(StreamRole)
  role?: StreamRole;

  @IsOptional()
  @IsString()
  codec?: string;

  @IsOptional()
  @IsString()
  resolution?: string;

  @IsOptional()
  @IsNumber()
  fps?: number;

  @IsOptional()
  @IsNumber()
  frameRate?: number;

  @IsOptional()
  @IsNumber()
  bitrate?: number;

  @IsOptional()
  @IsNumber()
  bitrate_kbps?: number;

  @IsOptional()
  @IsNumber()
  gop?: number;

  @IsOptional()
  @IsString()
  profile_name?: string;

  @IsOptional()
  @IsNumber()
  rotation_deg?: number;

  @IsOptional()
  roi_regions?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  dnr_3d?: boolean;

  @IsOptional()
  @IsString()
  wdr_mode?: string;

  @IsOptional()
  @IsBoolean()
  ssa_enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  smart_codec?: boolean;

  @IsOptional()
  @IsBoolean()
  ai_codec?: boolean;

  @IsOptional()
  extra?: Record<string, any>;
}

export class GetStreamProfileDto {
  @IsString()
  id!: string;
}

export class DeleteStreamProfileDto {
  @IsString()
  id!: string;
}

export class ListStreamProfilesDto extends OffsetPageRequestDto {
  @IsUUID()
  device_id!: string;
}
