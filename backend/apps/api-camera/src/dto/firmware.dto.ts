import { IsString, IsOptional, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';
import { OffsetPageRequestDto } from '@libs/common/dto';

export class CreateFirmwareDto {
  @IsUUID()
  device_id!: string;

  @IsString()
  version!: string;

  @IsOptional()
  @Type(() => Date)
  released_at?: Date;

  @IsOptional()
  @Type(() => Date)
  installed_at?: Date;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateFirmwareDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @Type(() => Date)
  released_at?: Date;

  @IsOptional()
  @Type(() => Date)
  installed_at?: Date;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class GetFirmwareDto {
  @IsString()
  id!: string;
}

export class DeleteFirmwareDto {
  @IsString()
  id!: string;
}

export class ListFirmwaresDto extends OffsetPageRequestDto {
  @IsUUID()
  device_id!: string;
}
