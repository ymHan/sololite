import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshDto } from './dto/refresh.dto';
import { LogoutDto } from './dto/logout.dto';

@Injectable()
export class AuthService {
  constructor(private readonly configService: ConfigService) {}

  async login(loginDto: LoginDto) {
    // TODO: 실제 로그인 로직 구현
    const { email, password } = loginDto;

    if (!email || !password) {
      throw new BadRequestException('이메일과 비밀번호를 입력해주세요.');
    }

    // 임시 응답 (실제로는 데이터베이스 검증 및 JWT 토큰 생성)
    return {
      message: '로그인 성공',
      accessToken: 'temp_access_token',
      refreshToken: 'temp_refresh_token',
      user: {
        id: 'temp_user_id',
        email: email,
        name: '임시 사용자',
      },
    };
  }

  async register(registerDto: RegisterDto) {
    // TODO: 실제 회원가입 로직 구현
    const { email, password, name } = registerDto;

    if (!email || !password || !name) {
      throw new BadRequestException('이메일, 비밀번호, 이름을 모두 입력해주세요.');
    }

    // 임시 응답 (실제로는 데이터베이스 저장 및 사용자 생성)
    return {
      message: '회원가입 성공',
      user: {
        id: 'temp_user_id',
        email: email,
        name: name,
      },
    };
  }

  async refresh(refreshDto: RefreshDto) {
    // TODO: 실제 토큰 갱신 로직 구현
    const { refreshToken } = refreshDto;

    if (!refreshToken) {
      throw new BadRequestException('리프레시 토큰을 입력해주세요.');
    }

    // 임시 응답 (실제로는 토큰 검증 및 새 토큰 발급)
    return {
      message: '토큰 갱신 성공',
      accessToken: 'new_temp_access_token',
      refreshToken: 'new_temp_refresh_token',
    };
  }

  async logout(logoutDto: LogoutDto) {
    // TODO: 실제 로그아웃 로직 구현
    const { accessToken } = logoutDto;

    if (!accessToken) {
      throw new BadRequestException('액세스 토큰을 입력해주세요.');
    }

    // 임시 응답 (실제로는 토큰 무효화)
    return {
      message: '로그아웃 성공',
    };
  }
}
