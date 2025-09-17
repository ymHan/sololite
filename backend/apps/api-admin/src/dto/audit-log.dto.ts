import { IsString, IsOptional, IsDateString, IsObject } from 'class-validator';

export class CreateAuditLogDto {
  @IsOptional()
  @IsString()
  actorAdminId?: string;

  @IsString()
  action: string;

  @IsString()
  resourceType: string;

  @IsOptional()
  @IsString()
  resourceId?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsObject()
  oldValue?: any;

  @IsOptional()
  @IsObject()
  newValue?: any;

  @IsOptional()
  @IsObject()
  metadata?: any;
}

export class ListAuditLogsDto {
  page: number = 1;
  pageSize: number = 20;

  @IsOptional()
  @IsString()
  actorAdminId?: string;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsString()
  resourceType?: string;

  @IsOptional()
  @IsString()
  resourceId?: string;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;
}
