import { Injectable, Logger, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FileMetadata, FileAccessLog } from '@libs/entities/file-upload-service';
import { FileUploadResponseDto, GetFilesDto, GetFilesResponseDto, UpdateFileDto, FileType, FileStatus } from '../dto/file-upload.dto';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class FileUploadService {
  private readonly logger = new Logger(FileUploadService.name);
  private readonly uploadDir = './uploads';

  constructor(
    @InjectRepository(FileMetadata, 'write')
    private readonly fileMetadataWriteRepository: Repository<FileMetadata>,
    @InjectRepository(FileMetadata, 'read')
    private readonly fileMetadataReadRepository: Repository<FileMetadata>,
    @InjectRepository(FileAccessLog, 'write')
    private readonly fileAccessLogWriteRepository: Repository<FileAccessLog>,
  ) {
    // 업로드 디렉토리 생성
    this.ensureUploadDirectory();
  }

  private ensureUploadDirectory(): void {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  private getFileType(mimeType: string): FileType {
    if (mimeType.startsWith('image/')) return FileType.IMAGE;
    if (mimeType.startsWith('video/')) return FileType.VIDEO;
    if (mimeType.startsWith('audio/')) return FileType.AUDIO;
    if (mimeType.includes('pdf') || mimeType.includes('document') || mimeType.includes('text')) return FileType.DOCUMENT;
    if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('archive')) return FileType.ARCHIVE;
    return FileType.OTHER;
  }

  private generateFileHash(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('md5');
      const stream = fs.createReadStream(filePath);
      
      stream.on('data', (data) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  async uploadFile(
    file: any,
    uploadData: {
      description?: string;
      tags?: string[];
      uploadedBy?: string;
      expiresAt?: string;
      metadata?: Record<string, any>;
    },
    userInfo: { userId?: string; userName?: string; ipAddress: string; userAgent?: string }
  ): Promise<FileUploadResponseDto> {
    try {
      const fileId = uuidv4();
      const storedName = `${fileId}${path.extname(file.originalname)}`;
      const filePath = path.join(this.uploadDir, storedName);
      const fileUrl = `/api/files/${storedName}`;

      // 파일 해시 생성
      const hash = await this.generateFileHash(file.path);

      // 파일 메타데이터 저장
      const fileMetadata = this.fileMetadataWriteRepository.create({
        id: fileId,
        originalName: file.originalname,
        storedName,
        extension: path.extname(file.originalname).toLowerCase(),
        mimeType: file.mimetype,
        size: file.size,
        fileType: this.getFileType(file.mimetype),
        filePath,
        fileUrl,
        hash,
        uploadedBy: uploadData.uploadedBy || userInfo.userId,
        status: FileStatus.COMPLETED,
        description: uploadData.description,
        tags: uploadData.tags || [],
        metadata: uploadData.metadata,
        expiresAt: uploadData.expiresAt ? new Date(uploadData.expiresAt) : undefined,
      } as any);

      const savedFile = await this.fileMetadataWriteRepository.save(fileMetadata) as any as FileMetadata;

      // 접근 로그 기록
      await this.logFileAccess({
        fileId: savedFile.id,
        userId: userInfo.userId,
        userName: userInfo.userName,
        action: 'upload',
        ipAddress: userInfo.ipAddress,
        userAgent: userInfo.userAgent,
        statusCode: 200,
        responseTime: 0,
      });

      this.logger.log(`File uploaded successfully: ${savedFile.id} - ${savedFile.originalName}`);

      return {
        id: savedFile.id,
        originalName: savedFile.originalName,
        storedName: savedFile.storedName,
        extension: savedFile.extension,
        mimeType: savedFile.mimeType,
        size: savedFile.size,
        fileType: savedFile.fileType as FileType,
        fileUrl: savedFile.fileUrl,
        hash: savedFile.hash,
        status: savedFile.status as FileStatus,
        createdAt: savedFile.createdAt,
      };
    } catch (error) {
      this.logger.error(`File upload failed: ${error.message}`, error.stack);
      throw new InternalServerErrorException('파일 업로드에 실패했습니다.');
    }
  }

  async getFile(id: string, userInfo: { userId?: string; userName?: string; ipAddress: string; userAgent?: string }): Promise<FileUploadResponseDto> {
    const file = await this.fileMetadataReadRepository.findOne({
      where: { id, status: FileStatus.COMPLETED },
    });

    if (!file) {
      throw new NotFoundException('파일을 찾을 수 없습니다.');
    }

    // 접근 로그 기록
    await this.logFileAccess({
      fileId: file.id,
      userId: userInfo.userId,
      userName: userInfo.userName,
      action: 'view',
      ipAddress: userInfo.ipAddress,
      userAgent: userInfo.userAgent,
      statusCode: 200,
      responseTime: 0,
    });

    return {
      id: file.id,
      originalName: file.originalName,
      storedName: file.storedName,
      extension: file.extension,
      mimeType: file.mimeType,
      size: file.size,
      fileType: file.fileType as FileType,
      fileUrl: file.fileUrl,
      hash: file.hash,
      status: file.status as FileStatus,
      createdAt: file.createdAt,
    };
  }

  async getFiles(query: GetFilesDto, userInfo: { userId?: string; userName?: string; ipAddress: string; userAgent?: string }): Promise<GetFilesResponseDto> {
    const { page = 1, limit = 10, fileType, status, uploadedBy, search, sortBy = 'createdAt', sortOrder = 'DESC' } = query;
    
    const queryBuilder = this.fileMetadataReadRepository.createQueryBuilder('file');

    // 필터 조건 추가
    if (fileType) {
      queryBuilder.andWhere('file.fileType = :fileType', { fileType });
    }
    if (status) {
      queryBuilder.andWhere('file.status = :status', { status });
    }
    if (uploadedBy) {
      queryBuilder.andWhere('file.uploadedBy = :uploadedBy', { uploadedBy });
    }
    if (search) {
      queryBuilder.andWhere(
        '(file.originalName ILIKE :search OR file.description ILIKE :search OR :search = ANY(file.tags))',
        { search: `%${search}%` }
      );
    }

    // 정렬
    queryBuilder.orderBy(`file.${sortBy}`, sortOrder);

    // 페이지네이션
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    const [files, total] = await queryBuilder.getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      files: files.map(file => ({
        id: file.id,
        originalName: file.originalName,
        storedName: file.storedName,
        extension: file.extension,
        mimeType: file.mimeType,
        size: file.size,
        fileType: file.fileType as FileType,
        fileUrl: file.fileUrl,
        hash: file.hash,
        status: file.status as FileStatus,
        createdAt: file.createdAt,
      })),
      total,
      page,
      limit,
      totalPages,
    };
  }

  async updateFile(id: string, updateData: UpdateFileDto, userInfo: { userId?: string; userName?: string; ipAddress: string; userAgent?: string }): Promise<FileUploadResponseDto> {
    const file = await this.fileMetadataReadRepository.findOne({
      where: { id, status: FileStatus.COMPLETED },
    });

    if (!file) {
      throw new NotFoundException('파일을 찾을 수 없습니다.');
    }

    // 파일 업데이트
    Object.assign(file, updateData);
    if (updateData.expiresAt) {
      file.expiresAt = new Date(updateData.expiresAt);
    }

    const updatedFile = await this.fileMetadataWriteRepository.save(file);

    // 접근 로그 기록
    await this.logFileAccess({
      fileId: updatedFile.id,
      userId: userInfo.userId,
      userName: userInfo.userName,
      action: 'update',
      ipAddress: userInfo.ipAddress,
      userAgent: userInfo.userAgent,
      statusCode: 200,
      responseTime: 0,
    });

    return {
      id: updatedFile.id,
      originalName: updatedFile.originalName,
      storedName: updatedFile.storedName,
      extension: updatedFile.extension,
      mimeType: updatedFile.mimeType,
      size: updatedFile.size,
      fileType: updatedFile.fileType as FileType,
      fileUrl: updatedFile.fileUrl,
      hash: updatedFile.hash,
      status: updatedFile.status as FileStatus,
      createdAt: updatedFile.createdAt,
    };
  }

  async deleteFile(id: string, userInfo: { userId?: string; userName?: string; ipAddress: string; userAgent?: string }): Promise<void> {
    const file = await this.fileMetadataReadRepository.findOne({
      where: { id },
    });

    if (!file) {
      throw new NotFoundException('파일을 찾을 수 없습니다.');
    }

    try {
      // 물리적 파일 삭제
      if (fs.existsSync(file.filePath)) {
        fs.unlinkSync(file.filePath);
      }

      // 데이터베이스에서 삭제 (soft delete)
      file.status = FileStatus.DELETED;
      await this.fileMetadataWriteRepository.save(file);

      // 접근 로그 기록
      await this.logFileAccess({
        fileId: file.id,
        userId: userInfo.userId,
        userName: userInfo.userName,
        action: 'delete',
        ipAddress: userInfo.ipAddress,
        userAgent: userInfo.userAgent,
        statusCode: 200,
        responseTime: 0,
      });

      this.logger.log(`File deleted successfully: ${file.id} - ${file.originalName}`);
    } catch (error) {
      this.logger.error(`File deletion failed: ${error.message}`, error.stack);
      throw new InternalServerErrorException('파일 삭제에 실패했습니다.');
    }
  }

  async downloadFile(id: string, userInfo: { userId?: string; userName?: string; ipAddress: string; userAgent?: string }): Promise<{ filePath: string; fileName: string; mimeType: string }> {
    const file = await this.fileMetadataReadRepository.findOne({
      where: { id, status: FileStatus.COMPLETED },
    });

    if (!file) {
      throw new NotFoundException('파일을 찾을 수 없습니다.');
    }

    if (!fs.existsSync(file.filePath)) {
      throw new NotFoundException('파일이 존재하지 않습니다.');
    }

    // 다운로드 횟수 증가
    file.downloadCount += 1;
    file.lastAccessedAt = new Date();
    await this.fileMetadataWriteRepository.save(file);

    // 접근 로그 기록
    await this.logFileAccess({
      fileId: file.id,
      userId: userInfo.userId,
      userName: userInfo.userName,
      action: 'download',
      ipAddress: userInfo.ipAddress,
      userAgent: userInfo.userAgent,
      statusCode: 200,
      responseTime: 0,
    });

    return {
      filePath: file.filePath,
      fileName: file.originalName,
      mimeType: file.mimeType,
    };
  }

  private async logFileAccess(logData: {
    fileId: string;
    userId?: string;
    userName?: string;
    action: string;
    ipAddress: string;
    userAgent?: string;
    statusCode?: number;
    responseTime?: number;
    errorMessage?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    try {
      const accessLog = this.fileAccessLogWriteRepository.create(logData);
      await this.fileAccessLogWriteRepository.save(accessLog);
    } catch (error) {
      this.logger.error(`Failed to log file access: ${error.message}`, error.stack);
    }
  }
}
