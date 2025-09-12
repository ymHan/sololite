import { IsUUID, IsString, IsDateString, IsBoolean, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReservationStatus } from '@libs/entities/bullmq-service';

export class CreateReservationDto {
  @ApiProperty({ description: '파트너 ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  partnerId: string;

  @ApiProperty({ description: '채널 키', example: 'channel-001' })
  @IsString()
  channelKey: string;

  @ApiProperty({ description: '녹화 시작 시간', example: '2024-01-01T10:00:00Z' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ description: '녹화 종료 시간', example: '2024-01-01T11:00:00Z' })
  @IsDateString()
  endTime: string;

  @ApiPropertyOptional({ description: '오버레이 필요 여부', default: false })
  @IsBoolean()
  @IsOptional()
  overlayRequired?: boolean = false;

  @ApiPropertyOptional({ description: '생성자 ID' })
  @IsUUID()
  @IsOptional()
  createdBy?: string;

  @ApiPropertyOptional({ description: '생성자 타입', example: 'user' })
  @IsString()
  @IsOptional()
  createdByType?: string;
}

export class UpdateReservationDto {
  @ApiPropertyOptional({ description: '예약 상태' })
  @IsEnum(ReservationStatus)
  @IsOptional()
  status?: ReservationStatus;

  @ApiPropertyOptional({ description: '취소 사유' })
  @IsString()
  @IsOptional()
  cancelReason?: string;

  @ApiPropertyOptional({ description: '수정자 ID' })
  @IsUUID()
  @IsOptional()
  updatedBy?: string;
}

export class CreateChannelDto {
  @ApiProperty({ description: '파트너 ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  partnerId: string;

  @ApiProperty({ description: '채널 키', example: 'channel-001' })
  @IsString()
  channelKey: string;

  @ApiProperty({ description: '채널 이름', example: '경기장 1번 카메라' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: '활성화 여부', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;
}
