import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEmail, IsArray, IsDateString, IsUUID } from 'class-validator';

export class CreatePartnerDto {
  @ApiProperty({ description: '파트너명' })
  @IsString()
  name: string;

  @ApiProperty({ description: '파트너 이메일' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: '파트너 전화번호', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: '파트너 주소', required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ description: '파트너 설명', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '허용된 IP 주소들', required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedIps?: string[];
}

export class UpdatePartnerDto {
  @ApiProperty({ description: '파트너명', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ description: '파트너 이메일', required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ description: '파트너 전화번호', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: '파트너 주소', required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ description: '파트너 설명', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '허용된 IP 주소들', required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedIps?: string[];
}

export class IssueApiKeyDto {
  @ApiProperty({ description: '파트너 ID' })
  @IsString()
  partnerId: string;

  @ApiProperty({ description: 'API 키 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'API 키 설명', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '만료일', required: false })
  @IsOptional()
  @IsDateString()
  expiredAt?: string;

  @ApiProperty({ description: '허용된 IP 주소들', required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedIps?: string[];
}

// 응답 DTO들
export class PartnerResponseDto {
  @ApiProperty({ description: '파트너 ID' })
  @IsUUID()
  id: string;

  @ApiProperty({ description: '파트너명' })
  @IsString()
  name: string;

  @ApiProperty({ description: '파트너 이메일' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: '파트너 전화번호', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: '파트너 주소', required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ description: '파트너 설명', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '허용된 IP 주소들', required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedIps?: string[];

  @ApiProperty({ description: '생성일' })
  @IsDateString()
  createdAt: string;

  @ApiProperty({ description: '수정일' })
  @IsDateString()
  updatedAt: string;
}

export class ApiKeyResponseDto {
  @ApiProperty({ description: 'API 키 ID' })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'API 키 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'API 키 설명', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'API 키' })
  @IsString()
  apiKey: string;

  @ApiProperty({ description: '만료일', required: false })
  @IsOptional()
  @IsDateString()
  expiredAt?: string;

  @ApiProperty({ description: '허용된 IP 주소들', required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedIps?: string[];

  @ApiProperty({ description: '생성일' })
  @IsDateString()
  createdAt: string;
}
