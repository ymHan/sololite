import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsUUID, IsArray, IsDateString } from 'class-validator';

export class CreatePartnerDto {
  @ApiProperty({ example: '(주)호각' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'hogak@hogak.co.kr', required: false })
  @IsOptional()
  @IsString()
  contact_email?: string;

  @ApiProperty({ example: 'integrator', required: false })
  @IsOptional()
  @IsString()
  type?: string;
}

export class UpdatePartnerDto {
  @ApiProperty({ example: 'uuid-of-partner' })
  @IsUUID()
  id: string;

  @ApiProperty({ example: 'New Partner Name', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'newmail@acme.com', required: false })
  @IsOptional()
  @IsString()
  contact_email?: string;

  @ApiProperty({ example: 'inactive', required: false })
  @IsOptional()
  @IsString()
  status?: string;
}

export class IssueApiKeyDto {
  @ApiProperty({ example: 'uuid-of-partner' })
  @IsUUID()
  partner_id: string;

  @ApiProperty({ example: ['192.168.0.1'], required: false })
  @IsOptional()
  @IsArray()
  allowed_ips?: string[];

  @ApiProperty({ example: ['example.com'], required: false })
  @IsOptional()
  @IsArray()
  allowed_domains?: string[];

  @ApiProperty({ example: 'Key for internal usage', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Web Console', required: false })
  @IsOptional()
  @IsString()
  issued_from?: string;

  @ApiProperty({ example: '2025-12-31T23:59:59Z', required: false })
  @IsOptional()
  @IsDateString()
  expired_at?: string;
}
