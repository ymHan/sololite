import { IsEmail, IsString, IsOptional, IsBoolean, MinLength, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAdminDto {
  @ApiProperty({ description: '관리자 이메일 (로그인용)' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: '관리자 표시명' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  displayName: string;

  @ApiProperty({ description: '비밀번호' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ description: 'MFA 시크릿' })
  @IsOptional()
  @IsString()
  mfaSecret?: string;

  @ApiPropertyOptional({ description: '슈퍼 관리자 여부', default: false })
  @IsOptional()
  @IsBoolean()
  isSuperAdmin?: boolean;
}
