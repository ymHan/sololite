import { IsString, IsOptional, IsNumber } from 'class-validator';
import { OffsetPageRequestDto } from '@libs/common/dto';

export class GetCameraAuditLogDto {
  @IsNumber()
  id!: number;
}

export class ListCameraAuditLogsDto extends OffsetPageRequestDto {
  @IsOptional()
  @IsString()
  actor_type?: string;

  @IsOptional()
  @IsString()
  actor_id?: string;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsString()
  target_type?: string;

  @IsOptional()
  @IsString()
  target_id?: string;
}
