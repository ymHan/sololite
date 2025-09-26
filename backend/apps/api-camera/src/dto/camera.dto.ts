import { IsString, IsOptional, IsEnum, IsInt, Min, Max, IsIP, IsUrl } from 'class-validator';

export enum CameraStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  ERROR = 'ERROR',
  OFFLINE = 'OFFLINE',
}

export enum CameraType {
  IP = 'IP',
  ANALOG = 'ANALOG',
  WIRELESS = 'WIRELESS',
  PTZ = 'PTZ',
}

export class CreateCameraDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsIP()
  ipAddress?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  port?: number;

  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsEnum(CameraType)
  type?: CameraType;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUrl()
  rtspUrl?: string;
}

export class UpdateCameraDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsIP()
  ipAddress?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  port?: number;

  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsEnum(CameraType)
  type?: CameraType;

  @IsOptional()
  @IsEnum(CameraStatus)
  status?: CameraStatus;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUrl()
  rtspUrl?: string;
}

export class ListCamerasDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(CameraStatus)
  status?: CameraStatus;

  @IsOptional()
  @IsEnum(CameraType)
  type?: CameraType;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class CameraRegistryDto {
  @IsString()
  camera_id: string;

  @IsString()
  camera_pwd: string;

  @IsIP()
  camera_ip: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  camera_port: number;
}

export class CameraRegistryResponseDto {
  success: boolean;
  message: string;
  data: {
    camera_id: string;
    camera_ip: string;
    camera_port: number;
    serial_number: string;
    model?: string;
    manufacturer?: string;
    firmware_version?: string;
  } | null;
}

export class CameraPtzControlDto {
  @IsString()
  camera_id: string;

  @IsString()
  camera_pwd: string;

  @IsIP()
  camera_ip: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  camera_port: number;

  @IsString()
  action: string; // start, stop

  @IsString()
  code: string; // ZoomTele, ZoomWide, TiltUp, TiltDown, PanLeft, PanRight, etc.

  @IsOptional()
  @IsInt()
  @Min(1)
  channel?: number = 1;

  @IsOptional()
  @IsInt()
  arg1?: number = 0;

  @IsOptional()
  @IsInt()
  arg2?: number = 0;

  @IsOptional()
  @IsInt()
  arg3?: number = 0;
}

export class CameraPtzResponseDto {
  success: boolean;
  message: string;
  data: {
    action: string;
    code: string;
    status: string;
    camera_ip: string;
    camera_port: number;
  } | null;
}
