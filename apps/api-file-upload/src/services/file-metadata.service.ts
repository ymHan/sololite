import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FileMetadata, FileAccessLog } from '@libs/entities/file-upload-service';

@Injectable()
export class FileMetadataService {
  private readonly logger = new Logger(FileMetadataService.name);

  constructor(
    @InjectRepository(FileMetadata, 'read')
    private readonly fileMetadataReadRepository: Repository<FileMetadata>,
    @InjectRepository(FileAccessLog, 'read')
    private readonly fileAccessLogReadRepository: Repository<FileAccessLog>,
  ) {}

  async getFileStatistics(): Promise<{
    totalFiles: number;
    totalSize: number;
    filesByType: Record<string, number>;
    filesByStatus: Record<string, number>;
    recentUploads: number;
  }> {
    try {
      // 전체 파일 수
      const totalFiles = await this.fileMetadataReadRepository.count();

      // 전체 파일 크기
      const sizeResult = await this.fileMetadataReadRepository
        .createQueryBuilder('file')
        .select('SUM(file.size)', 'totalSize')
        .getRawOne();
      const totalSize = parseInt(sizeResult.totalSize) || 0;

      // 파일 타입별 통계
      const filesByTypeResult = await this.fileMetadataReadRepository
        .createQueryBuilder('file')
        .select('file.fileType', 'fileType')
        .addSelect('COUNT(*)', 'count')
        .groupBy('file.fileType')
        .getRawMany();

      const filesByType = filesByTypeResult.reduce((acc, item) => {
        acc[item.fileType] = parseInt(item.count);
        return acc;
      }, {});

      // 파일 상태별 통계
      const filesByStatusResult = await this.fileMetadataReadRepository
        .createQueryBuilder('file')
        .select('file.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('file.status')
        .getRawMany();

      const filesByStatus = filesByStatusResult.reduce((acc, item) => {
        acc[item.status] = parseInt(item.count);
        return acc;
      }, {});

      // 최근 24시간 업로드 수
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);
      const recentUploads = await this.fileMetadataReadRepository.count({
        where: {
          createdAt: {
            $gte: oneDayAgo,
          } as any,
        },
      });

      return {
        totalFiles,
        totalSize,
        filesByType,
        filesByStatus,
        recentUploads,
      };
    } catch (error) {
      this.logger.error(`Failed to get file statistics: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getFileAccessLogs(
    fileId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{
    logs: FileAccessLog[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const queryBuilder = this.fileAccessLogReadRepository
        .createQueryBuilder('log')
        .where('log.fileId = :fileId', { fileId })
        .orderBy('log.createdAt', 'DESC');

      const offset = (page - 1) * limit;
      queryBuilder.skip(offset).take(limit);

      const [logs, total] = await queryBuilder.getManyAndCount();
      const totalPages = Math.ceil(total / limit);

      return {
        logs,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      this.logger.error(`Failed to get file access logs: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getUserFileStats(userId: string): Promise<{
    totalFiles: number;
    totalSize: number;
    filesByType: Record<string, number>;
    recentUploads: number;
  }> {
    try {
      // 사용자별 전체 파일 수
      const totalFiles = await this.fileMetadataReadRepository.count({
        where: { uploadedBy: userId },
      });

      // 사용자별 전체 파일 크기
      const sizeResult = await this.fileMetadataReadRepository
        .createQueryBuilder('file')
        .select('SUM(file.size)', 'totalSize')
        .where('file.uploadedBy = :userId', { userId })
        .getRawOne();
      const totalSize = parseInt(sizeResult.totalSize) || 0;

      // 사용자별 파일 타입별 통계
      const filesByTypeResult = await this.fileMetadataReadRepository
        .createQueryBuilder('file')
        .select('file.fileType', 'fileType')
        .addSelect('COUNT(*)', 'count')
        .where('file.uploadedBy = :userId', { userId })
        .groupBy('file.fileType')
        .getRawMany();

      const filesByType = filesByTypeResult.reduce((acc, item) => {
        acc[item.fileType] = parseInt(item.count);
        return acc;
      }, {});

      // 사용자별 최근 7일 업로드 수
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      const recentUploads = await this.fileMetadataReadRepository.count({
        where: {
          uploadedBy: userId,
          createdAt: {
            $gte: oneWeekAgo,
          } as any,
        },
      });

      return {
        totalFiles,
        totalSize,
        filesByType,
        recentUploads,
      };
    } catch (error) {
      this.logger.error(`Failed to get user file stats: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getPopularFiles(limit: number = 10): Promise<FileMetadata[]> {
    try {
      return await this.fileMetadataReadRepository
        .createQueryBuilder('file')
        .where('file.status = :status', { status: 'completed' })
        .orderBy('file.downloadCount', 'DESC')
        .addOrderBy('file.createdAt', 'DESC')
        .limit(limit)
        .getMany();
    } catch (error) {
      this.logger.error(`Failed to get popular files: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getRecentFiles(limit: number = 10): Promise<FileMetadata[]> {
    try {
      return await this.fileMetadataReadRepository
        .createQueryBuilder('file')
        .where('file.status = :status', { status: 'completed' })
        .orderBy('file.createdAt', 'DESC')
        .limit(limit)
        .getMany();
    } catch (error) {
      this.logger.error(`Failed to get recent files: ${error.message}`, error.stack);
      throw error;
    }
  }
}
