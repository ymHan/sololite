// Gateway Admin Controller용 DTO 정의
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAdminUserRequest {
  @ApiProperty({ description: '사용자명', example: 'admin01' })
  username: string;

  @ApiProperty({ description: '이메일', example: 'admin@example.com' })
  email: string;

  @ApiProperty({ description: '비밀번호', example: 'password123' })
  password: string;

  @ApiProperty({ description: '이름', example: '홍' })
  first_name: string;

  @ApiProperty({ description: '성', example: '길동' })
  last_name: string;

  @ApiProperty({ description: '역할', example: 'admin' })
  role: string;

  @ApiPropertyOptional({ description: '권한', example: '["read", "write"]' })
  permissions?: string;

  @ApiProperty({ description: '생성자 ID', example: 'system' })
  created_by: string;
}

export class UpdateAdminUserRequest {
  @ApiPropertyOptional({ description: '사용자명', example: 'admin01' })
  username?: string;

  @ApiPropertyOptional({ description: '이메일', example: 'admin@example.com' })
  email?: string;

  @ApiPropertyOptional({ description: '이름', example: '홍' })
  first_name?: string;

  @ApiPropertyOptional({ description: '성', example: '길동' })
  last_name?: string;

  @ApiPropertyOptional({ description: '역할', example: 'admin' })
  role?: string;

  @ApiPropertyOptional({ description: '권한', example: '["read", "write"]' })
  permissions?: string;

  @ApiPropertyOptional({ description: '활성 상태', example: true })
  is_active?: boolean;
}

export class CreateSystemConfigRequest {
  @ApiProperty({ description: '설정 키', example: 'max_upload_size' })
  config_key: string;

  @ApiProperty({ description: '카테고리', example: 'system' })
  category: string;

  @ApiProperty({ description: '설정 값', example: '10485760' })
  config_value: string;

  @ApiPropertyOptional({ description: '설명', example: '최대 업로드 크기 (바이트)' })
  description?: string;

  @ApiPropertyOptional({ description: '값 타입', example: 'number' })
  value_type?: string;

  @ApiPropertyOptional({ description: '암호화 여부', example: false })
  is_encrypted?: boolean;
}

export class UpdateSystemConfigRequest {
  @ApiPropertyOptional({ description: '설정 값', example: '10485760' })
  config_value?: string;

  @ApiPropertyOptional({ description: '설명', example: '최대 업로드 크기 (바이트)' })
  description?: string;

  @ApiPropertyOptional({ description: '활성 상태', example: true })
  is_active?: boolean;
}
