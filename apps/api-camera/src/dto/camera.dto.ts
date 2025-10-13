import { IsString, IsOptional, IsEnum, IsInt, Min, Max, IsIP, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CameraStatus } from '@libs/entities/camera-service';

/**
 * 카메라 상태 Enum
 * @see {@link CameraStatus} Entity에서 정의된 enum 사용
 */
export { CameraStatus };

/**
 * 카메라 타입 Enum
 * @note Entity에 정의되지 않은 enum (DTO 전용)
 */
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
  @ApiProperty({ description: '카메라 ID', example: 'admin' })
  @IsString()
  camera_id: string;

  @ApiProperty({ description: '카메라 비밀번호', example: 'password123' })
  @IsString()
  camera_pwd: string;

  @ApiProperty({ description: '카메라 IP 주소', example: '192.168.1.100' })
  @IsIP()
  camera_ip: string;

  @ApiProperty({ description: '카메라 포트 번호', example: 80, minimum: 1, maximum: 65535 })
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
  @ApiProperty({ description: '카메라 ID', example: 'admin' })
  @IsString()
  camera_id: string;

  @ApiProperty({ description: '카메라 비밀번호', example: 'password123' })
  @IsString()
  camera_pwd: string;

  @ApiProperty({ description: '카메라 IP 주소', example: '192.168.1.100' })
  @IsIP()
  camera_ip: string;

  @ApiProperty({ description: '카메라 포트 번호', example: 80, minimum: 1, maximum: 65535 })
  @IsInt()
  @Min(1)
  @Max(65535)
  camera_port: number;

  @ApiProperty({ description: 'PTZ 동작', example: 'start', enum: ['start', 'stop'] })
  @IsString()
  action: string; // start, stop

  @ApiProperty({
    description: 'PTZ 제어 코드',
    example: 'ZoomTele',
    enum: ['ZoomTele', 'ZoomWide', 'TiltUp', 'TiltDown', 'PanLeft', 'PanRight'],
  })
  @IsString()
  code: string; // ZoomTele, ZoomWide, TiltUp, TiltDown, PanLeft, PanRight, etc.

  @ApiPropertyOptional({ description: '채널 번호', example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  channel?: number = 1;

  @ApiPropertyOptional({ description: 'PTZ 인자 1', example: 0, default: 0 })
  @IsOptional()
  @IsInt()
  arg1?: number = 0;

  @ApiPropertyOptional({ description: 'PTZ 인자 2', example: 0, default: 0 })
  @IsOptional()
  @IsInt()
  arg2?: number = 0;

  @ApiPropertyOptional({ description: 'PTZ 인자 3', example: 0, default: 0 })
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
