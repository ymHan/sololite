import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileMetadata, FileAccessLog } from '@libs/entities/file-upload-service';
import { FileUploadController } from '../controllers/file-upload.controller';
import { FileUploadService } from '../services/file-upload.service';
import { FileMetadataService } from '../services/file-metadata.service';
import { FileUploadGrpcService } from '../grpc/file-upload.grpc.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([FileMetadata, FileAccessLog], 'write'),
    TypeOrmModule.forFeature([FileMetadata, FileAccessLog], 'read'),
    MulterModule.register({
      dest: './uploads',
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB
      },
      fileFilter: (req, file, cb) => {
        // 허용된 파일 타입 체크
        const allowedMimes = [
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'video/mp4',
          'video/avi',
          'video/mov',
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'text/plain',
          'application/zip',
          'application/x-rar-compressed',
        ];
        
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('지원하지 않는 파일 형식입니다.'), false);
        }
      },
    }),
  ],
  controllers: [FileUploadController],
  providers: [FileUploadService, FileMetadataService, FileUploadGrpcService],
  exports: [FileUploadService, FileMetadataService, FileUploadGrpcService],
})
export class FileUploadModule {}
