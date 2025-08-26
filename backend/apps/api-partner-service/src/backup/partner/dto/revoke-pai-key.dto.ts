import { IsUUID, IsOptional, IsString } from 'class-validator';

export class RevokePartnerDto {
  @IsUUID()
  api_key_id: string;

  @IsOptional()
  @IsString()
  acted_by?: string; // API Key를 폐기한 관리자 ID
}
