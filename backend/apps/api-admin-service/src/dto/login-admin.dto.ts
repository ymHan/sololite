import { IsEmail, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginAdminDto {
  @ApiProperty({ description: '관리자 이메일' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: '비밀번호' })
  @IsString()
  password: string;

  @ApiPropertyOptional({ description: 'MFA 코드' })
  @IsOptional()
  @IsString()
  mfaCode?: string;
}
