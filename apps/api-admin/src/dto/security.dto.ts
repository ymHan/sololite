import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsArray,
  IsInt,
  IsIP,
  MinLength,
  IsEnum,
  IsJSON,
} from 'class-validator';
import { AccessType as IpRuleType } from '@libs/entities/admin-service';

/**
 * IP 규칙 타입
 * @see {@link AccessType} Entity에서 정의된 enum 사용
 */
export { IpRuleType };

// =====================================================================
// Admin API Keys
// =====================================================================

/**
 * API 키 생성 DTO
 */
export class CreateApiKeyDto {
  @ApiProperty({
    description: 'API 키 이름',
    example: 'Production API Key',
  })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({
    description: '설명',
    example: 'Production 환경용 API 키',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '관리자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  adminId: string;

  @ApiProperty({
    description: '권한 범위',
    example: ['users:read', 'configs:write'],
    type: [String],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  scopes?: string[];

  @ApiProperty({
    description: 'IP 화이트리스트',
    example: ['192.168.1.1', '10.0.0.1'],
    type: [String],
    required: false,
  })
  @IsArray()
  @IsOptional()
  ipWhitelist?: string[];

  @ApiProperty({
    description: '만료 일수',
    example: 365,
    required: false,
  })
  @IsInt()
  @IsOptional()
  expiresInDays?: number;
}

/**
 * API 키 수정 DTO
 */
export class UpdateApiKeyDto {
  @ApiProperty({
    description: 'API 키 이름',
    required: false,
  })
  @IsString()
  @MinLength(1)
  @IsOptional()
  name?: string;

  @ApiProperty({
    description: '설명',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '권한 범위',
    type: [String],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  scopes?: string[];

  @ApiProperty({
    description: 'IP 화이트리스트',
    type: [String],
    required: false,
  })
  @IsArray()
  @IsOptional()
  ipWhitelist?: string[];

  @ApiProperty({
    description: '활성 여부',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// =====================================================================
// IP Access Control
// =====================================================================

/**
 * IP 접근 제어 생성 DTO
 */
export class CreateIpAccessControlDto {
  @ApiProperty({
    description: 'IP 주소 또는 CIDR',
    example: '192.168.1.0/24',
  })
  @IsString()
  ipAddress: string;

  @ApiProperty({
    description: '규칙 타입',
    enum: IpRuleType,
    example: IpRuleType.WHITELIST,
  })
  @IsEnum(IpRuleType)
  ruleType: IpRuleType;

  @ApiProperty({
    description: '설명',
    example: '본사 네트워크',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '활성 여부',
    example: true,
    required: false,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: '생성자 ID',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  createdBy?: string;
}

/**
 * IP 접근 제어 수정 DTO
 */
export class UpdateIpAccessControlDto {
  @ApiProperty({
    description: '설명',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '활성 여부',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// =====================================================================
// Security Policies
// =====================================================================

/**
 * 보안 정책 생성 DTO
 */
export class CreateSecurityPolicyDto {
  @ApiProperty({
    description: '정책 키',
    example: 'password_policy',
  })
  @IsString()
  @MinLength(1)
  policyKey: string;

  @ApiProperty({
    description: '정책 값 (JSON)',
    example: '{"minLength": 8, "requireUppercase": true}',
  })
  @IsString()
  policyValue: string;

  @ApiProperty({
    description: '설명',
    example: '비밀번호 정책',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '활성 여부',
    example: true,
    required: false,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: '수정자 ID',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  updatedBy?: string;
}

/**
 * 보안 정책 수정 DTO
 */
export class UpdateSecurityPolicyDto {
  @ApiProperty({
    description: '정책 값 (JSON)',
    required: false,
  })
  @IsString()
  @IsOptional()
  policyValue?: string;

  @ApiProperty({
    description: '설명',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '활성 여부',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: '수정자 ID',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  updatedBy?: string;
}
