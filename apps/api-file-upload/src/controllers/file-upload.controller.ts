import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseInterceptors,
  UploadedFile,
  Res,
  Req,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { Response, Request } from 'express';
import { extractRequestInfo } from '@libs/shared';
import { FileUploadService } from '../services/file-upload.service';
import { FileMetadataService } from '../services/file-metadata.service';
import {
  UploadFileDto,
  FileUploadResponseDto,
  GetFilesDto,
  GetFilesResponseDto,
  UpdateFileDto,
  FileAccessLogDto,
} from '../dto/file-upload.dto';
import * as fs from 'fs';

@ApiTags('File Upload')
@Controller('files')
export class FileUploadController {
  constructor(
    private readonly fileUploadService: FileUploadService,
    private readonly fileMetadataService: FileMetadataService,
  ) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: '파일 업로드' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, description: '파일 업로드 성공', type: FileUploadResponseDto })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async uploadFile(
    @UploadedFile() file: any,
    @Body() uploadData: UploadFileDto,
    @Req() req: Request,
  ): Promise<FileUploadResponseDto> {
    if (!file) {
      throw new Error('파일이 제공되지 않았습니다.');
    }

    const requestInfo = extractRequestInfo(req);
    const userInfo = {
      userId: req.headers['x-user-id'] as string,
      userName: req.headers['x-user-name'] as string,
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
      deviceFingerprint: requestInfo.deviceFingerprint,
      isMobile: requestInfo.isMobile,
    };

    return this.fileUploadService.uploadFile(file, uploadData, userInfo);
  }

  @Get(':id')
  @ApiOperation({ summary: '파일 정보 조회' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiResponse({ status: 200, description: '파일 정보 조회 성공', type: FileUploadResponseDto })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async getFile(
    @Param('id') id: string,
    @Req() req: Request,
  ): Promise<FileUploadResponseDto> {
    const userInfo = {
      userId: req.headers['x-user-id'] as string,
      userName: req.headers['x-user-name'] as string,
      ipAddress: extractRequestInfo(req).ipAddress,
      userAgent: extractRequestInfo(req).userAgent,
    };

    return this.fileUploadService.getFile(id, userInfo);
  }

  @Get()
  @ApiOperation({ summary: '파일 목록 조회' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수' })
  @ApiQuery({ name: 'fileType', required: false, description: '파일 타입 필터' })
  @ApiQuery({ name: 'status', required: false, description: '파일 상태 필터' })
  @ApiQuery({ name: 'uploadedBy', required: false, description: '업로드한 사용자 ID' })
  @ApiQuery({ name: 'search', required: false, description: '검색 키워드' })
  @ApiQuery({ name: 'sortBy', required: false, description: '정렬 필드' })
  @ApiQuery({ name: 'sortOrder', required: false, description: '정렬 방향' })
  @ApiResponse({ status: 200, description: '파일 목록 조회 성공', type: GetFilesResponseDto })
  async getFiles(
    @Query() query: GetFilesDto,
    @Req() req: Request,
  ): Promise<GetFilesResponseDto> {
    const userInfo = {
      userId: req.headers['x-user-id'] as string,
      userName: req.headers['x-user-name'] as string,
      ipAddress: extractRequestInfo(req).ipAddress,
      userAgent: extractRequestInfo(req).userAgent,
    };

    return this.fileUploadService.getFiles(query, userInfo);
  }

  @Put(':id')
  @ApiOperation({ summary: '파일 정보 수정' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiResponse({ status: 200, description: '파일 정보 수정 성공', type: FileUploadResponseDto })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async updateFile(
    @Param('id') id: string,
    @Body() updateData: UpdateFileDto,
    @Req() req: Request,
  ): Promise<FileUploadResponseDto> {
    const userInfo = {
      userId: req.headers['x-user-id'] as string,
      userName: req.headers['x-user-name'] as string,
      ipAddress: extractRequestInfo(req).ipAddress,
      userAgent: extractRequestInfo(req).userAgent,
    };

    return this.fileUploadService.updateFile(id, updateData, userInfo);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '파일 삭제' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiResponse({ status: 204, description: '파일 삭제 성공' })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async deleteFile(
    @Param('id') id: string,
    @Req() req: Request,
  ): Promise<void> {
    const userInfo = {
      userId: req.headers['x-user-id'] as string,
      userName: req.headers['x-user-name'] as string,
      ipAddress: extractRequestInfo(req).ipAddress,
      userAgent: extractRequestInfo(req).userAgent,
    };

    return this.fileUploadService.deleteFile(id, userInfo);
  }

  @Get(':id/download')
  @ApiOperation({ summary: '파일 다운로드' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiResponse({ status: 200, description: '파일 다운로드 성공' })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async downloadFile(
    @Param('id') id: string,
    @Res() res: Response,
    @Req() req: Request,
  ): Promise<void> {
    const userInfo = {
      userId: req.headers['x-user-id'] as string,
      userName: req.headers['x-user-name'] as string,
      ipAddress: extractRequestInfo(req).ipAddress,
      userAgent: extractRequestInfo(req).userAgent,
    };

    const fileInfo = await this.fileUploadService.downloadFile(id, userInfo);

    if (!fs.existsSync(fileInfo.filePath)) {
      res.status(404).json({ message: '파일을 찾을 수 없습니다.' });
      return;
    }

    res.setHeader('Content-Type', fileInfo.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileInfo.fileName)}"`);
    
    const fileStream = fs.createReadStream(fileInfo.filePath);
    fileStream.pipe(res);
  }

  @Get(':id/access-logs')
  @ApiOperation({ summary: '파일 접근 로그 조회' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수' })
  @ApiResponse({ status: 200, description: '접근 로그 조회 성공' })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async getFileAccessLogs(
    @Param('id') id: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<{
    logs: FileAccessLogDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.fileMetadataService.getFileAccessLogs(id, page, limit);
  }

  @Get('stats/overview')
  @ApiOperation({ summary: '파일 통계 조회' })
  @ApiResponse({ status: 200, description: '파일 통계 조회 성공' })
  async getFileStatistics(): Promise<{
    totalFiles: number;
    totalSize: number;
    filesByType: Record<string, number>;
    filesByStatus: Record<string, number>;
    recentUploads: number;
  }> {
    return this.fileMetadataService.getFileStatistics();
  }

  @Get('stats/user/:userId')
  @ApiOperation({ summary: '사용자별 파일 통계 조회' })
  @ApiParam({ name: 'userId', description: '사용자 ID' })
  @ApiResponse({ status: 200, description: '사용자별 파일 통계 조회 성공' })
  async getUserFileStats(
    @Param('userId') userId: string,
  ): Promise<{
    totalFiles: number;
    totalSize: number;
    filesByType: Record<string, number>;
    recentUploads: number;
  }> {
    return this.fileMetadataService.getUserFileStats(userId);
  }

  @Get('popular')
  @ApiOperation({ summary: '인기 파일 목록 조회' })
  @ApiQuery({ name: 'limit', required: false, description: '조회할 파일 수' })
  @ApiResponse({ status: 200, description: '인기 파일 목록 조회 성공' })
  async getPopularFiles(
    @Query('limit') limit: number = 10,
  ): Promise<FileUploadResponseDto[]> {
    const files = await this.fileMetadataService.getPopularFiles(limit);
    return files.map(file => ({
      id: file.id,
      originalName: file.originalName,
      storedName: file.storedName,
      extension: file.extension,
      mimeType: file.mimeType,
      size: file.size,
      fileType: file.fileType as any,
      fileUrl: file.fileUrl,
      hash: file.hash,
      status: file.status as any,
      createdAt: file.createdAt,
    }));
  }

  @Get('recent')
  @ApiOperation({ summary: '최근 업로드 파일 목록 조회' })
  @ApiQuery({ name: 'limit', required: false, description: '조회할 파일 수' })
  @ApiResponse({ status: 200, description: '최근 업로드 파일 목록 조회 성공' })
  async getRecentFiles(
    @Query('limit') limit: number = 10,
  ): Promise<FileUploadResponseDto[]> {
    const files = await this.fileMetadataService.getRecentFiles(limit);
    return files.map(file => ({
      id: file.id,
      originalName: file.originalName,
      storedName: file.storedName,
      extension: file.extension,
      mimeType: file.mimeType,
      size: file.size,
      fileType: file.fileType as any,
      fileUrl: file.fileUrl,
      hash: file.hash,
      status: file.status as any,
      createdAt: file.createdAt,
    }));
  }
}
