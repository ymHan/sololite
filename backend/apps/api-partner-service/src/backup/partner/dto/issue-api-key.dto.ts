import { IsUUID, IsOptional, IsArray, IsString, IsDateString } from 'class-validator';

export class IssueApiKeyDto {
  @IsUUID()
  partner_id: string;

  @IsOptional()
  @IsArray()
  allowed_ips?: string[];

  @IsOptional()
  @IsArray()
  allowed_domains?: string[];

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  issued_from?: string;

  @IsOptional()
  @IsDateString()
  expired_at?: string;
}
