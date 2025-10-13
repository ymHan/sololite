import { Injectable, Logger } from '@nestjs/common';
import Long from 'long';
import { GrpcMethod } from '@nestjs/microservices';
import { FileUploadService } from '../services/file-upload.service';
import { FileMetadataService } from '../services/file-metadata.service';
import {
  UploadFileRequest,
  UploadFileResponse,
  GetFileRequest,
  GetFileResponse,
  GetFilesRequest,
  GetFilesResponse,
  UpdateFileRequest,
  UpdateFileResponse,
  DeleteFileRequest,
  DeleteFileResponse,
  GetDownloadUrlRequest,
  GetDownloadUrlResponse,
  GetFileStatisticsRequest,
  GetFileStatisticsResponse,
  GetFileAccessLogsRequest,
  GetFileAccessLogsResponse,
  FileMetadata,
  FileAccessLog,
  FileType,
  FileStatus,
} from '@libs/proto/file-upload-service';

@Injectable()
export class FileUploadGrpcService {
  private readonly logger = new Logger(FileUploadGrpcService.name);

  constructor(
    private readonly fileUploadService: FileUploadService,
    private readonly fileMetadataService: FileMetadataService,
  ) {}

  @GrpcMethod('FileUploadService', 'UploadFile')
  async uploadFile(request: UploadFileRequest): Promise<UploadFileResponse> {
    try {
      this.logger.log(`Uploading file: ${request.originalName}`);

      // gRPC 요청을 HTTP 요청 형태로 변환
      const uploadData = {
        description: request.description,
        tags: request.tags,
        uploadedBy: request.uploadedBy,
        expiresAt: request.expiresAt,
        metadata: request.metadata,
      };

      const userInfo = {
        userId: request.uploadedBy,
        userName: 'gRPC User',
        ipAddress: '127.0.0.1',
        userAgent: 'gRPC Client',
      };

      // 임시 파일 생성
      const tempFile = {
        originalname: request.originalName,
        mimetype: request.mimeType,
        size: request.size,
        path: '', // 실제 구현에서는 임시 파일 경로 설정
      } as any;

      const result = await this.fileUploadService.uploadFile(tempFile, uploadData, userInfo);

      return {
        success: true,
        message: '파일 업로드가 완료되었습니다.',
        file: this.mapToGrpcFileMetadata(result),
      };
    } catch (error) {
      this.logger.error(`File upload failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '파일 업로드에 실패했습니다.',
        file: undefined,
      };
    }
  }

  @GrpcMethod('FileUploadService', 'GetFile')
  async getFile(request: GetFileRequest): Promise<GetFileResponse> {
    try {
      const userInfo = {
        userId: 'gRPC User',
        userName: 'gRPC User',
        ipAddress: '127.0.0.1',
        userAgent: 'gRPC Client',
      };

      const result = await this.fileUploadService.getFile(request.fileId, userInfo);

      return {
        success: true,
        message: '파일 정보를 조회했습니다.',
        file: this.mapToGrpcFileMetadata(result),
      };
    } catch (error) {
      this.logger.error(`Get file failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '파일 조회에 실패했습니다.',
        file: undefined,
      };
    }
  }

  @GrpcMethod('FileUploadService', 'GetFiles')
  async getFiles(request: GetFilesRequest): Promise<GetFilesResponse> {
    try {
      const query = {
        page: request.page || 1,
        limit: request.limit || 10,
        fileType: request.fileType ? this.mapGrpcFileType(request.fileType) as any : undefined,
        status: request.status ? this.mapGrpcFileStatus(request.status) as any : undefined,
        uploadedBy: request.uploadedBy,
        search: request.search,
        sortBy: request.sortBy || 'createdAt',
        sortOrder: (request.sortOrder as 'ASC' | 'DESC') || 'DESC',
      };

      const userInfo = {
        userId: 'gRPC User',
        userName: 'gRPC User',
        ipAddress: '127.0.0.1',
        userAgent: 'gRPC Client',
      };

      const result = await this.fileUploadService.getFiles(query, userInfo);

      return {
        success: true,
        message: '파일 목록을 조회했습니다.',
        files: result.files.map(file => this.mapToGrpcFileMetadata(file)),
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      };
    } catch (error) {
      this.logger.error(`Get files failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '파일 목록 조회에 실패했습니다.',
        files: [],
        total: 0,
        page: 0,
        limit: 0,
        totalPages: 0,
      };
    }
  }

  @GrpcMethod('FileUploadService', 'UpdateFile')
  async updateFile(request: UpdateFileRequest): Promise<UpdateFileResponse> {
    try {
      const updateData = {
        description: request.description,
        tags: request.tags,
        expiresAt: request.expiresAt,
        metadata: request.metadata,
      };

      const userInfo = {
        userId: 'gRPC User',
        userName: 'gRPC User',
        ipAddress: '127.0.0.1',
        userAgent: 'gRPC Client',
      };

      const result = await this.fileUploadService.updateFile(request.fileId, updateData, userInfo);

      return {
        success: true,
        message: '파일 정보를 수정했습니다.',
        file: this.mapToGrpcFileMetadata(result),
      };
    } catch (error) {
      this.logger.error(`Update file failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '파일 수정에 실패했습니다.',
        file: undefined,
      };
    }
  }

  @GrpcMethod('FileUploadService', 'DeleteFile')
  async deleteFile(request: DeleteFileRequest): Promise<DeleteFileResponse> {
    try {
      const userInfo = {
        userId: 'gRPC User',
        userName: 'gRPC User',
        ipAddress: '127.0.0.1',
        userAgent: 'gRPC Client',
      };

      await this.fileUploadService.deleteFile(request.fileId, userInfo);

      return {
        success: true,
        message: '파일을 삭제했습니다.',
      };
    } catch (error) {
      this.logger.error(`Delete file failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '파일 삭제에 실패했습니다.',
      };
    }
  }

  @GrpcMethod('FileUploadService', 'GetDownloadUrl')
  async getDownloadUrl(request: GetDownloadUrlRequest): Promise<GetDownloadUrlResponse> {
    try {
      // 실제 구현에서는 서명된 URL 생성 로직 구현
      const downloadUrl = `/api/files/${request.fileId}/download`;
      const expiresAt = new Date(Date.now() + (request.expiresIn || 3600) * 1000).toISOString();

      return {
        success: true,
        message: '다운로드 URL을 생성했습니다.',
        downloadUrl: downloadUrl,
        expiresAt: expiresAt,
      };
    } catch (error) {
      this.logger.error(`Get download URL failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '다운로드 URL 생성에 실패했습니다.',
        downloadUrl: '',
        expiresAt: '',
      };
    }
  }

  @GrpcMethod('FileUploadService', 'GetFileStatistics')
  async getFileStatistics(request: GetFileStatisticsRequest): Promise<GetFileStatisticsResponse> {
    try {
      let stats;
      if (request.userId) {
        stats = await this.fileMetadataService.getUserFileStats(request.userId);
        return {
          success: true,
          message: '사용자별 파일 통계를 조회했습니다.',
          totalFiles: stats.totalFiles,
          totalSize: stats.totalSize,
          filesByType: stats.filesByType,
          filesByStatus: {},
          recentUploads: stats.recentUploads,
        };
      } else {
        stats = await this.fileMetadataService.getFileStatistics();
        return {
          success: true,
          message: '파일 통계를 조회했습니다.',
          totalFiles: stats.totalFiles,
          totalSize: stats.totalSize,
          filesByType: stats.filesByType,
          filesByStatus: stats.filesByStatus,
          recentUploads: stats.recentUploads,
        };
      }
    } catch (error) {
      this.logger.error(`Get file statistics failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '파일 통계 조회에 실패했습니다.',
        totalFiles: 0,
        totalSize: Long.fromNumber(0),
        filesByType: {},
        filesByStatus: {},
        recentUploads: 0,
      };
    }
  }

  @GrpcMethod('FileUploadService', 'GetFileAccessLogs')
  async getFileAccessLogs(request: GetFileAccessLogsRequest): Promise<GetFileAccessLogsResponse> {
    try {
      const result = await this.fileMetadataService.getFileAccessLogs(
        request.fileId,
        request.page || 1,
        request.limit || 10
      );

      return {
        success: true,
        message: '파일 접근 로그를 조회했습니다.',
        logs: result.logs.map(log => this.mapToGrpcFileAccessLog(log)),
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      };
    } catch (error) {
      this.logger.error(`Get file access logs failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '파일 접근 로그 조회에 실패했습니다.',
        logs: [],
        total: 0,
        page: 0,
        limit: 0,
        totalPages: 0,
      };
    }
  }

  private mapToGrpcFileMetadata(file: any): FileMetadata {
    return {
      id: file.id,
      originalName: file.originalName,
      storedName: file.storedName,
      extension: file.extension,
      mimeType: file.mimeType,
      size: file.size,
      fileType: this.mapFileType(file.fileType),
      filePath: file.filePath || '',
      fileUrl: file.fileUrl,
      hash: file.hash,
      uploadedBy: file.uploadedBy || '',
      status: this.mapFileStatus(file.status),
      description: file.description || '',
      tags: file.tags || [],
      metadata: file.metadata || {},
      expiresAt: file.expiresAt?.toISOString() || '',
      downloadCount: file.downloadCount || 0,
      lastAccessedAt: file.lastAccessedAt?.toISOString() || '',
      createdAt: file.createdAt?.toISOString() || '',
      updatedAt: file.updatedAt?.toISOString() || '',
    };
  }

  private mapToGrpcFileAccessLog(log: any): FileAccessLog {
    return {
      id: log.id,
      fileId: log.fileId,
      userId: log.userId || '',
      userName: log.userName || '',
      action: log.action,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent || '',
      requestHeaders: log.requestHeaders || {},
      statusCode: log.statusCode || 0,
      responseTime: log.responseTime || 0,
      errorMessage: log.errorMessage || '',
      metadata: log.metadata || {},
      createdAt: log.createdAt?.toISOString() || '',
    };
  }

  private mapFileType(fileType: string): FileType {
    switch (fileType) {
      case 'image': return FileType.FILE_TYPE_IMAGE;
      case 'video': return FileType.FILE_TYPE_VIDEO;
      case 'document': return FileType.FILE_TYPE_DOCUMENT;
      case 'archive': return FileType.FILE_TYPE_ARCHIVE;
      case 'audio': return FileType.FILE_TYPE_AUDIO;
      default: return FileType.FILE_TYPE_OTHER;
    }
  }

  private mapFileStatus(status: string): FileStatus {
    switch (status) {
      case 'uploading': return FileStatus.FILE_STATUS_UPLOADING;
      case 'completed': return FileStatus.FILE_STATUS_COMPLETED;
      case 'failed': return FileStatus.FILE_STATUS_FAILED;
      case 'deleted': return FileStatus.FILE_STATUS_DELETED;
      default: return FileStatus.FILE_STATUS_UNSPECIFIED;
    }
  }

  private mapGrpcFileType(fileType: FileType): string {
    switch (fileType) {
      case FileType.FILE_TYPE_IMAGE: return 'image';
      case FileType.FILE_TYPE_VIDEO: return 'video';
      case FileType.FILE_TYPE_DOCUMENT: return 'document';
      case FileType.FILE_TYPE_ARCHIVE: return 'archive';
      case FileType.FILE_TYPE_AUDIO: return 'audio';
      default: return 'other';
    }
  }

  private mapGrpcFileStatus(status: FileStatus): string {
    switch (status) {
      case FileStatus.FILE_STATUS_UPLOADING: return 'uploading';
      case FileStatus.FILE_STATUS_COMPLETED: return 'completed';
      case FileStatus.FILE_STATUS_FAILED: return 'failed';
      case FileStatus.FILE_STATUS_DELETED: return 'deleted';
      default: return 'uploading';
    }
  }
}
