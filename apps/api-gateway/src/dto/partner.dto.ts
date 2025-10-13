import { IsString, IsOptional, IsEmail, IsEnum } from 'class-validator';
import { PartnerType, PartnerStatus } from '@libs/entities/partner-service';

/**
 * 파트너 타입 및 상태 Enum
 * @see {@link PartnerType} Entity에서 정의된 enum 사용
 * @see {@link PartnerStatus} Entity에서 정의된 enum 사용
 */
export { PartnerType, PartnerStatus };

export class CreatePartnerDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(PartnerType)
  type: PartnerType;

  @IsOptional()
  @IsEmail()
  contact_email?: string;

  @IsOptional()
  @IsString()
  contact_phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  settings?: string;

  @IsString()
  created_by: string;
}

export class UpdatePartnerDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(PartnerStatus)
  status?: PartnerStatus;

  @IsOptional()
  @IsEmail()
  contact_email?: string;

  @IsOptional()
  @IsString()
  contact_phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  settings?: string;
}

export class ListPartnersQueryDto {
  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(PartnerStatus)
  status?: PartnerStatus;

  @IsOptional()
  @IsEnum(PartnerType)
  type?: PartnerType;
}

export class CreatePartnerSettingDto {
  @IsString()
  key: string;

  @IsString()
  value: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class CreatePartnerPermissionDto {
  @IsString()
  resource: string;

  @IsString()
  action: string;

  @IsOptional()
  @IsString()
  conditions?: string;
}

export class ValidatePartnerApiKeyDto {
  @IsString()
  api_key: string;
}
