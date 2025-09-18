import { IsString, IsOptional, IsNumber, IsArray, IsEnum, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';
import { OffsetPageRequestDto } from '@libs/common/dto';

export enum CameraStatus {
  PROVISIONED = 'provisioned',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  DECOMMISSIONED = 'decommissioned',
}

export class CreateDeviceDto {
  @IsUUID()
  partner_id!: string;

  @IsUUID()
  model_id!: string;

  @IsString()
  camera_key!: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(CameraStatus)
  status?: CameraStatus;

  @IsOptional()
  @IsString()
  credential_username?: string;

  @IsOptional()
  @IsString()
  location_label?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsNumber()
  install_height_m?: number;

  @IsOptional()
  @IsNumber()
  orientation_deg?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  meta?: Record<string, any>;
}

export class UpdateDeviceDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsUUID()
  model_id?: string;

  @IsOptional()
  @IsString()
  camera_key?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(CameraStatus)
  status?: CameraStatus;

  @IsOptional()
  @IsString()
  credential_username?: string;

  @IsOptional()
  @IsString()
  location_label?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsNumber()
  install_height_m?: number;

  @IsOptional()
  @IsNumber()
  orientation_deg?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  meta?: Record<string, any>;

  @IsOptional()
  @IsUUID()
  firmware_id?: string;

  @IsOptional()
  @IsString()
  firmware_version?: string;
}

export class GetDeviceDto {
  @IsString()
  id!: string;
}

export class DeleteDeviceDto {
  @IsString()
  id!: string;
}

export class ListDevicesDto extends OffsetPageRequestDto {
  @IsOptional()
  @IsUUID()
  partner_id?: string;

  @IsOptional()
  @IsEnum(CameraStatus)
  status?: CameraStatus;
}
