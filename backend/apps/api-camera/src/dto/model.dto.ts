import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsEnum,
} from 'class-validator';
import { OffsetPageRequestDto } from '@libs/common/dto';

export enum MountType {
  DOME = 'dome',
  BULLET = 'bullet',
  PTZ = 'ptz',
  BOX = 'box',
  TURRET = 'turret',
  OTHER = 'other',
}

export class CreateModelDto {
  @IsString()
  vendor!: string;

  @IsOptional()
  @IsString()
  family?: string;

  @IsString()
  model_code!: string;

  @IsEnum(MountType)
  mount!: MountType;

  @IsOptional()
  @IsNumber()
  sensor_inches?: number;

  @IsOptional()
  @IsString()
  max_resolution?: string;

  @IsOptional()
  @IsNumber()
  max_fps_main?: number;

  @IsOptional()
  @IsString()
  varifocal_range?: string;

  @IsOptional()
  @IsString()
  aperture_max?: string;

  @IsOptional()
  @IsNumber()
  ir_distance_m?: number;

  @IsOptional()
  @IsNumber()
  wdr_db?: number;

  @IsOptional()
  @IsString()
  audio_in_out?: string;

  @IsOptional()
  @IsString()
  alarm_in_out?: string;

  @IsOptional()
  @IsNumber()
  sd_max_gb?: number;

  @IsOptional()
  @IsString()
  protection_ip?: string;

  @IsOptional()
  @IsString()
  protection_ik?: string;

  @IsOptional()
  @IsBoolean()
  poe?: boolean;

  @IsOptional()
  @IsBoolean()
  power_12vdc?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  codec_support?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  onvif_profiles?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  protocols?: string[];

  @IsOptional()
  @IsString()
  operating_temp?: string;

  @IsOptional()
  @IsNumber()
  total_bw_mbps?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  extra?: Record<string, any>;
}

export class UpdateModelDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsString()
  vendor?: string;

  @IsOptional()
  @IsString()
  family?: string;

  @IsOptional()
  @IsString()
  model_code?: string;

  @IsOptional()
  @IsEnum(MountType)
  mount?: MountType;

  @IsOptional()
  @IsNumber()
  sensor_inches?: number;

  @IsOptional()
  @IsString()
  max_resolution?: string;

  @IsOptional()
  @IsNumber()
  max_fps_main?: number;

  @IsOptional()
  @IsString()
  varifocal_range?: string;

  @IsOptional()
  @IsString()
  aperture_max?: string;

  @IsOptional()
  @IsNumber()
  ir_distance_m?: number;

  @IsOptional()
  @IsNumber()
  wdr_db?: number;

  @IsOptional()
  @IsString()
  audio_in_out?: string;

  @IsOptional()
  @IsString()
  alarm_in_out?: string;

  @IsOptional()
  @IsNumber()
  sd_max_gb?: number;

  @IsOptional()
  @IsString()
  protection_ip?: string;

  @IsOptional()
  @IsString()
  protection_ik?: string;

  @IsOptional()
  @IsBoolean()
  poe?: boolean;

  @IsOptional()
  @IsBoolean()
  power_12vdc?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  codec_support?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  onvif_profiles?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  protocols?: string[];

  @IsOptional()
  @IsString()
  operating_temp?: string;

  @IsOptional()
  @IsNumber()
  total_bw_mbps?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  extra?: Record<string, any>;
}

export class GetModelDto {
  @IsString()
  id!: string;
}

export class DeleteModelDto {
  @IsString()
  id!: string;
}

export class ListModelsDto extends OffsetPageRequestDto {
  @IsOptional()
  @IsString()
  vendor?: string;

  @IsOptional()
  @IsString()
  model_code?: string;
}
