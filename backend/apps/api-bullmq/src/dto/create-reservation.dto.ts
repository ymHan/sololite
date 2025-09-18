import { IsString, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateReservationDto {
  @ApiProperty({ description: '파트너 ID' })
  @IsString()
  partnerId: string;

  @ApiProperty({ description: '채널 키' })
  @IsString()
  channelKey: string;

  @ApiProperty({ description: '시작 시간' })
  @IsString()
  startTime: string;

  @ApiProperty({ description: '종료 시간' })
  @IsString()
  endTime: string;

  @ApiProperty({ description: '오버레이 필요 여부', required: false })
  @IsOptional()
  overlayRequired?: boolean;

  @ApiProperty({ description: '생성자', required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({ description: '생성자 타입', required: false })
  @IsOptional()
  @IsString()
  createdByType?: string;
}

export class UpdateReservationDto {
  @ApiProperty({ description: '예약 ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: '큐 이름', required: false })
  @IsOptional()
  @IsString()
  queueName?: string;

  @ApiProperty({ description: '작업 ID', required: false })
  @IsOptional()
  @IsString()
  jobId?: string;

  @ApiProperty({ description: '우선순위', required: false })
  @IsOptional()
  @IsNumber()
  priority?: number;
}

export class CreateChannelDto {
  @ApiProperty({ description: '채널 ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: '채널 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: '큐 이름' })
  @IsString()
  queueName: string;
}
