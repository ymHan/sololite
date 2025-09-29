import { IsString, IsNotEmpty, IsOptional, IsEmail } from 'class-validator';

/**
 * 사용자 관련 DTO 모음
 * 
 * 사용자 정보 관리를 위한 데이터 전송 객체들을 정의합니다.
 * class-validator를 사용하여 입력 유효성 검증을 수행합니다.
 */

/**
 * 사용자 생성 요청 DTO
 */
export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

/**
 * 사용자 정보 수정 요청 DTO
 */
export class UpdateUserDto {
  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  password?: string;
}
