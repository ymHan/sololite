import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, IsUUID, IsEnum, IsNumber, Min, Max } from 'class-validator';

export enum FileType {
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  ARCHIVE = 'archive',
  AUDIO = 'audio',
  OTHER = 'other',
}

export enum FileStatus {
  UPLOADING = 'uploading',
  COMPLETED = 'completed',
  FAILED = 'failed',
  DELETED = 'deleted',
}

export class UploadFileDto {
  @ApiPropertyOptional({ description: '파일 설명' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '파일 태그', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ description: '업로드한 사용자 ID' })
  @IsOptional()
  @IsUUID()
  uploadedBy?: string;

  @ApiPropertyOptional({ description: '파일 만료일 (ISO 8601 형식)' })
  @IsOptional()
  @IsString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: '추가 메타데이터' })
  @IsOptional()
  metadata?: Record<string, any>;
}

export class FileUploadResponseDto {
  @ApiProperty({ description: '파일 ID' })
  id: string;

  @ApiProperty({ description: '원본 파일명' })
  originalName: string;

  @ApiProperty({ description: '저장된 파일명' })
  storedName: string;

  @ApiProperty({ description: '파일 확장자' })
  extension: string;

  @ApiProperty({ description: 'MIME 타입' })
  mimeType: string;

  @ApiProperty({ description: '파일 크기 (바이트)' })
  size: number;

  @ApiProperty({ description: '파일 타입', enum: FileType })
  fileType: FileType;

  @ApiProperty({ description: '파일 URL' })
  fileUrl: string;

  @ApiProperty({ description: '파일 해시' })
  hash: string;

  @ApiProperty({ description: '파일 상태', enum: FileStatus })
  status: FileStatus;

  @ApiProperty({ description: '생성 시간' })
  createdAt: Date;
}

export class GetFilesDto {
  @ApiPropertyOptional({ description: '페이지 번호', default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '페이지당 항목 수', default: 10 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({ description: '파일 타입 필터', enum: FileType })
  @IsOptional()
  @IsEnum(FileType)
  fileType?: FileType;

  @ApiPropertyOptional({ description: '파일 상태 필터', enum: FileStatus })
  @IsOptional()
  @IsEnum(FileStatus)
  status?: FileStatus;

  @ApiPropertyOptional({ description: '업로드한 사용자 ID' })
  @IsOptional()
  @IsUUID()
  uploadedBy?: string;

  @ApiPropertyOptional({ description: '검색 키워드 (파일명, 설명, 태그)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: '정렬 필드', default: 'createdAt' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ description: '정렬 방향', default: 'DESC' })
  @IsOptional()
  @IsString()
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}

export class GetFilesResponseDto {
  @ApiProperty({ description: '파일 목록', type: [FileUploadResponseDto] })
  files: FileUploadResponseDto[];

  @ApiProperty({ description: '전체 항목 수' })
  total: number;

  @ApiProperty({ description: '현재 페이지' })
  page: number;

  @ApiProperty({ description: '페이지당 항목 수' })
  limit: number;

  @ApiProperty({ description: '전체 페이지 수' })
  totalPages: number;
}

export class UpdateFileDto {
  @ApiPropertyOptional({ description: '파일 설명' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '파일 태그', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ description: '파일 만료일 (ISO 8601 형식)' })
  @IsOptional()
  @IsString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: '추가 메타데이터' })
  @IsOptional()
  metadata?: Record<string, any>;
}

export class FileAccessLogDto {
  @ApiProperty({ description: '로그 ID' })
  id: string;

  @ApiProperty({ description: '파일 ID' })
  fileId: string;

  @ApiProperty({ description: '사용자 ID' })
  userId: string;

  @ApiProperty({ description: '사용자명' })
  userName: string;

  @ApiProperty({ description: '접근 액션' })
  action: string;

  @ApiProperty({ description: 'IP 주소' })
  ipAddress: string;

  @ApiProperty({ description: 'User Agent' })
  userAgent: string;

  @ApiProperty({ description: '응답 상태 코드' })
  statusCode: number;

  @ApiProperty({ description: '응답 시간 (밀리초)' })
  responseTime: number;

  @ApiProperty({ description: '생성 시간' })
  createdAt: Date;
}
