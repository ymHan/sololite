import { Injectable, Logger } from '@nestjs/common';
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
      this.logger.log(`Uploading file: ${request.original_name}`);

      // gRPC 요청을 HTTP 요청 형태로 변환
      const uploadData = {
        description: request.description,
        tags: request.tags,
        uploadedBy: request.uploaded_by,
        expiresAt: request.expires_at,
        metadata: request.metadata,
      };

      const userInfo = {
        userId: request.uploaded_by,
        userName: 'gRPC User',
        ipAddress: '127.0.0.1',
        userAgent: 'gRPC Client',
      };

      // 임시 파일 생성
      const tempFile = {
        originalname: request.original_name,
        mimetype: request.mime_type,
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
        file: null,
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

      const result = await this.fileUploadService.getFile(request.file_id, userInfo);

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
        file: null,
      };
    }
  }

  @GrpcMethod('FileUploadService', 'GetFiles')
  async getFiles(request: GetFilesRequest): Promise<GetFilesResponse> {
    try {
      const query = {
        page: request.page || 1,
        limit: request.limit || 10,
        fileType: request.file_type ? this.mapGrpcFileType(request.file_type) as any : undefined,
        status: request.status ? this.mapGrpcFileStatus(request.status) as any : undefined,
        uploadedBy: request.uploaded_by,
        search: request.search,
        sortBy: request.sort_by || 'createdAt',
        sortOrder: (request.sort_order as 'ASC' | 'DESC') || 'DESC',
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
        total_pages: result.totalPages,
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
        total_pages: 0,
      };
    }
  }

  @GrpcMethod('FileUploadService', 'UpdateFile')
  async updateFile(request: UpdateFileRequest): Promise<UpdateFileResponse> {
    try {
      const updateData = {
        description: request.description,
        tags: request.tags,
        expiresAt: request.expires_at,
        metadata: request.metadata,
      };

      const userInfo = {
        userId: 'gRPC User',
        userName: 'gRPC User',
        ipAddress: '127.0.0.1',
        userAgent: 'gRPC Client',
      };

      const result = await this.fileUploadService.updateFile(request.file_id, updateData, userInfo);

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
        file: null,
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

      await this.fileUploadService.deleteFile(request.file_id, userInfo);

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
      const downloadUrl = `/api/files/${request.file_id}/download`;
      const expiresAt = new Date(Date.now() + (request.expires_in || 3600) * 1000).toISOString();

      return {
        success: true,
        message: '다운로드 URL을 생성했습니다.',
        download_url: downloadUrl,
        expires_at: expiresAt,
      };
    } catch (error) {
      this.logger.error(`Get download URL failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '다운로드 URL 생성에 실패했습니다.',
        download_url: '',
        expires_at: '',
      };
    }
  }

  @GrpcMethod('FileUploadService', 'GetFileStatistics')
  async getFileStatistics(request: GetFileStatisticsRequest): Promise<GetFileStatisticsResponse> {
    try {
      let stats;
      if (request.user_id) {
        stats = await this.fileMetadataService.getUserFileStats(request.user_id);
        return {
          success: true,
          message: '사용자별 파일 통계를 조회했습니다.',
          total_files: stats.totalFiles,
          total_size: stats.totalSize,
          files_by_type: stats.filesByType,
          files_by_status: {},
          recent_uploads: stats.recentUploads,
        };
      } else {
        stats = await this.fileMetadataService.getFileStatistics();
        return {
          success: true,
          message: '파일 통계를 조회했습니다.',
          total_files: stats.totalFiles,
          total_size: stats.totalSize,
          files_by_type: stats.filesByType,
          files_by_status: stats.filesByStatus,
          recent_uploads: stats.recentUploads,
        };
      }
    } catch (error) {
      this.logger.error(`Get file statistics failed: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message || '파일 통계 조회에 실패했습니다.',
        total_files: 0,
        total_size: 0,
        files_by_type: {},
        files_by_status: {},
        recent_uploads: 0,
      };
    }
  }

  @GrpcMethod('FileUploadService', 'GetFileAccessLogs')
  async getFileAccessLogs(request: GetFileAccessLogsRequest): Promise<GetFileAccessLogsResponse> {
    try {
      const result = await this.fileMetadataService.getFileAccessLogs(
        request.file_id,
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
        total_pages: result.totalPages,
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
        total_pages: 0,
      };
    }
  }

  private mapToGrpcFileMetadata(file: any): FileMetadata {
    return {
      id: file.id,
      original_name: file.originalName,
      stored_name: file.storedName,
      extension: file.extension,
      mime_type: file.mimeType,
      size: file.size,
      file_type: this.mapFileType(file.fileType),
      file_path: file.filePath || '',
      file_url: file.fileUrl,
      hash: file.hash,
      uploaded_by: file.uploadedBy || '',
      status: this.mapFileStatus(file.status),
      description: file.description || '',
      tags: file.tags || [],
      metadata: file.metadata || {},
      expires_at: file.expiresAt?.toISOString() || '',
      download_count: file.downloadCount || 0,
      last_accessed_at: file.lastAccessedAt?.toISOString() || '',
      created_at: file.createdAt?.toISOString() || '',
      updated_at: file.updatedAt?.toISOString() || '',
    };
  }

  private mapToGrpcFileAccessLog(log: any): FileAccessLog {
    return {
      id: log.id,
      file_id: log.fileId,
      user_id: log.userId || '',
      user_name: log.userName || '',
      action: log.action,
      ip_address: log.ipAddress,
      user_agent: log.userAgent || '',
      request_headers: log.requestHeaders || {},
      status_code: log.statusCode || 0,
      response_time: log.responseTime || 0,
      error_message: log.errorMessage || '',
      metadata: log.metadata || {},
      created_at: log.createdAt?.toISOString() || '',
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
