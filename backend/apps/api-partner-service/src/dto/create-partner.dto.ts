import { IsString, IsOptional, IsBoolean, MinLength, MaxLength, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePartnerDto {
  @ApiProperty({ description: '파트너명 (기관/회사명)' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name: string;

  @ApiProperty({ description: '파트너 API Key (인증용, 고정 길이 64자)' })
  @IsString()
  @MaxLength(64)
  apiKey: string;

  @ApiPropertyOptional({ description: 'API Key 만료 시각' })
  @IsOptional()
  @IsDateString()
  apiKeyExpiresAt?: string;

  @ApiPropertyOptional({ description: '활성 여부', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: '생성자 ID' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

