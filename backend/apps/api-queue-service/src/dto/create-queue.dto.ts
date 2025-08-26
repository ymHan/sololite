import { IsString, IsOptional, IsEnum, IsNumber, Min, Max, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QueuePriority } from '../entities';

export class CreateQueueDto {
  @ApiProperty({ description: '큐 작업명' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: '큐 작업 설명' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '우선순위', enum: QueuePriority, default: QueuePriority.NORMAL })
  @IsOptional()
  @IsEnum(QueuePriority)
  priority?: QueuePriority;

  @ApiPropertyOptional({ description: '작업 데이터 (JSON)' })
  @IsOptional()
  @IsObject()
  payload?: any;

  @ApiPropertyOptional({ description: '최대 재시도 횟수', minimum: 0, maximum: 10, default: 3 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  maxRetries?: number;

  @ApiPropertyOptional({ description: '생성자 ID' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}
