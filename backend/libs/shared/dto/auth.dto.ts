import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, IsOptional, IsEnum } from 'class-validator';

/**
 * 사용자 등록 요청 DTO
 */
export class RegisterRequestDto {
  @ApiProperty({ 
    description: '이메일 주소',
    example: 'user@example.com' 
  })
  @IsEmail({}, { message: '올바른 이메일 형식이 아닙니다.' })
  email: string;

  @ApiProperty({ 
    description: '비밀번호 (최소 8자)',
    example: 'password123',
    minLength: 8 
  })
  @IsString()
  @MinLength(8, { message: '비밀번호는 최소 8자 이상이어야 합니다.' })
  password: string;

  @ApiPropertyOptional({ 
    description: '사용자 이름',
    example: '홍길동' 
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ 
    description: '전화번호',
    example: '010-1234-5678' 
  })
  @IsOptional()
  @IsString()
  phone?: string;
}

/**
 * 로그인 요청 DTO
 */
export class LoginRequestDto {
  @ApiProperty({ 
    description: '이메일 주소',
    example: 'user@example.com' 
  })
  @IsEmail({}, { message: '올바른 이메일 형식이 아닙니다.' })
  email: string;

  @ApiProperty({ 
    description: '비밀번호',
    example: 'password123' 
  })
  @IsString()
  password: string;
}

/**
 * JWT 토큰 응답 DTO
 */
export class TokenResponseDto {
  @ApiProperty({ 
    description: '액세스 토큰',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' 
  })
  accessToken: string;

  @ApiProperty({ 
    description: '리프레시 토큰',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' 
  })
  refreshToken: string;

  @ApiProperty({ 
    description: '토큰 타입',
    example: 'Bearer' 
  })
  tokenType: string;

  @ApiProperty({ 
    description: '토큰 만료 시간 (초)',
    example: 3600 
  })
  expiresIn: number;

  @ApiProperty({ 
    description: '토큰 발급 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  issuedAt: string;
}

/**
 * 사용자 정보 DTO
 */
export class UserInfoDto {
  @ApiProperty({ 
    description: '사용자 ID',
    example: 'uuid-string' 
  })
  id: string;

  @ApiProperty({ 
    description: '이메일 주소',
    example: 'user@example.com' 
  })
  email: string;

  @ApiPropertyOptional({ 
    description: '사용자 이름',
    example: '홍길동' 
  })
  name?: string;

  @ApiPropertyOptional({ 
    description: '전화번호',
    example: '010-1234-5678' 
  })
  phone?: string;

  @ApiProperty({ 
    description: '계정 상태',
    example: 'active',
    enum: ['active', 'inactive', 'pending', 'suspended'] 
  })
  status: string;

  @ApiProperty({ 
    description: '계정 생성 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  createdAt: string;

  @ApiProperty({ 
    description: '마지막 로그인 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  lastLoginAt?: string;
}

/**
 * 로그인 응답 DTO
 */
export class LoginResponseDto {
  @ApiProperty({ 
    description: '요청 성공 여부',
    example: true 
  })
  success: boolean;

  @ApiProperty({ 
    description: '응답 메시지',
    example: '로그인이 성공했습니다.' 
  })
  message: string;

  @ApiProperty({ 
    description: '토큰 정보',
    type: TokenResponseDto 
  })
  tokens: TokenResponseDto;

  @ApiProperty({ 
    description: '사용자 정보',
    type: UserInfoDto 
  })
  user: UserInfoDto;

  @ApiProperty({ 
    description: '응답 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  timestamp: string;
}

/**
 * 토큰 갱신 요청 DTO
 */
export class RefreshTokenRequestDto {
  @ApiProperty({ 
    description: '리프레시 토큰',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' 
  })
  @IsString()
  refreshToken: string;
}

/**
 * 비밀번호 변경 요청 DTO
 */
export class ChangePasswordRequestDto {
  @ApiProperty({ 
    description: '현재 비밀번호',
    example: 'currentPassword123' 
  })
  @IsString()
  currentPassword: string;

  @ApiProperty({ 
    description: '새 비밀번호 (최소 8자)',
    example: 'newPassword123',
    minLength: 8 
  })
  @IsString()
  @MinLength(8, { message: '비밀번호는 최소 8자 이상이어야 합니다.' })
  newPassword: string;
}

/**
 * API 키 생성 요청 DTO
 */
export class CreateApiKeyRequestDto {
  @ApiProperty({ 
    description: 'API 키 이름',
    example: 'My API Key' 
  })
  @IsString()
  name: string;

  @ApiPropertyOptional({ 
    description: 'API 키 설명',
    example: '개발용 API 키' 
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ 
    description: '만료 날짜',
    example: '2024-12-31',
    format: 'date' 
  })
  @IsOptional()
  @IsString()
  expiresAt?: string;

  @ApiPropertyOptional({ 
    description: '권한 목록',
    example: ['read', 'write'],
    type: [String] 
  })
  @IsOptional()
  @IsString({ each: true })
  permissions?: string[];
}

/**
 * API 키 정보 DTO
 */
export class ApiKeyInfoDto {
  @ApiProperty({ 
    description: 'API 키 ID',
    example: 'uuid-string' 
  })
  id: string;

  @ApiProperty({ 
    description: 'API 키 이름',
    example: 'My API Key' 
  })
  name: string;

  @ApiPropertyOptional({ 
    description: 'API 키 설명',
    example: '개발용 API 키' 
  })
  description?: string;

  @ApiProperty({ 
    description: 'API 키 (마스킹됨)',
    example: 'sk-****...****' 
  })
  key: string;

  @ApiProperty({ 
    description: '상태',
    example: 'active',
    enum: ['active', 'inactive', 'expired'] 
  })
  status: string;

  @ApiProperty({ 
    description: '생성 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  createdAt: string;

  @ApiPropertyOptional({ 
    description: '만료 시간',
    example: '2024-12-31T23:59:59.000Z' 
  })
  expiresAt?: string;

  @ApiPropertyOptional({ 
    description: '마지막 사용 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  lastUsedAt?: string;
}
