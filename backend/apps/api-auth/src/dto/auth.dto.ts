import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

/**
 * 인증 관련 DTO 모음
 * 
 * 사용자 인증과 관련된 데이터 전송 객체들을 정의합니다.
 * class-validator를 사용하여 입력 유효성 검증을 수행합니다.
 */

/**
 * 로그인 요청 DTO
 */
export class LoginDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}

/**
 * 회원가입 요청 DTO
 */
export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}

/**
 * 리프레시 토큰 요청 DTO
 */
export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

/**
 * 비밀번호 변경 요청 DTO
 */
export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  newPassword: string;
}
