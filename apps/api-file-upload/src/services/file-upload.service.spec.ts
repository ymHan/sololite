import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { FileUploadService } from './file-upload.service';
import { FileMetadata, FileAccessLog } from '@libs/entities/file-upload-service';
import { FileType, FileStatus } from '../dto/file-upload.dto';

// Mock modules
jest.mock('fs');
jest.mock('path');
jest.mock('crypto');
jest.mock('uuid');

describe('FileUploadService', () => {
  let service: FileUploadService;
  let fileMetadataWriteRepository: Repository<FileMetadata>;
  let fileMetadataReadRepository: Repository<FileMetadata>;
  let fileAccessLogWriteRepository: Repository<FileAccessLog>;

  const mockFileMetadataWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  };

  const mockFileMetadataReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
  };

  const mockFileAccessLogWriteRepository = {
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileUploadService,
        {
          provide: getRepositoryToken(FileMetadata, 'write'),
          useValue: mockFileMetadataWriteRepository,
        },
        {
          provide: getRepositoryToken(FileMetadata, 'read'),
          useValue: mockFileMetadataReadRepository,
        },
        {
          provide: getRepositoryToken(FileAccessLog, 'write'),
          useValue: mockFileAccessLogWriteRepository,
        },
      ],
    }).compile();

    service = module.get<FileUploadService>(FileUploadService);
    fileMetadataWriteRepository = module.get<Repository<FileMetadata>>(getRepositoryToken(FileMetadata, 'write'));
    fileMetadataReadRepository = module.get<Repository<FileMetadata>>(getRepositoryToken(FileMetadata, 'read'));
    fileAccessLogWriteRepository = module.get<Repository<FileAccessLog>>(getRepositoryToken(FileAccessLog, 'write'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('uploadFile', () => {
    it('should upload a file successfully', async () => {
      const mockFile = {
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: 1024,
        buffer: Buffer.from('test content'),
      } as any;

      const mockUploadData = {
        uploadedBy: 'user-123',
        partnerId: 'partner-456',
      };

      const mockSavedFile = {
        id: 'file-123',
        originalName: 'test.txt',
        storedName: 'generated-filename.txt',
        extension: '.txt',
        mimeType: 'text/plain',
        size: 1024,
        fileType: FileType.DOCUMENT,
        fileUrl: '/uploads/generated-filename.txt',
        hash: 'mock-hash',
        status: FileStatus.COMPLETED,
        createdAt: new Date(),
      };

      // Mock file system operations
      const mockFs = require('fs');
      mockFs.mkdirSync = jest.fn().mockReturnValue(undefined);
      mockFs.writeFileSync = jest.fn().mockReturnValue(undefined);

      const mockCrypto = require('crypto');
      mockCrypto.createHash = jest.fn().mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('mock-hash'),
      });

      const mockUuid = require('uuid');
      mockUuid.v4 = jest.fn().mockReturnValue('generated-uuid');

      mockFileMetadataWriteRepository.save.mockResolvedValue(mockSavedFile);

      const result = await service.uploadFile(mockFile, mockUploadData, { userId: 'user-123', ipAddress: '192.168.1.1' });

      expect(result).toEqual(mockSavedFile);
      expect(mockFileMetadataWriteRepository.save).toHaveBeenCalled();
    });
  });

  describe('getFile', () => {
    it('should return file metadata', async () => {
      const mockFileId = 'file-123';
      const mockUserInfo = {
        userId: 'user-123',
        ipAddress: '192.168.1.1',
        userAgent: 'test-agent',
      };

      const mockFile = {
        id: mockFileId,
        originalName: 'test.txt',
        storedName: 'generated-filename.txt',
        extension: '.txt',
        mimeType: 'text/plain',
        size: 1024,
        fileType: FileType.DOCUMENT,
        fileUrl: '/uploads/generated-filename.txt',
        hash: 'mock-hash',
        status: FileStatus.COMPLETED,
        createdAt: new Date(),
      };

      mockFileMetadataReadRepository.findOne.mockResolvedValue(mockFile);

      const result = await service.getFile(mockFileId, mockUserInfo);

      expect(result).toEqual(mockFile);
      expect(mockFileMetadataReadRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockFileId },
      });
    });

    it('should throw NotFoundException when file not found', async () => {
      const mockFileId = 'non-existent';
      const mockUserInfo = {
        userId: 'user-123',
        ipAddress: '192.168.1.1',
      };

      mockFileMetadataReadRepository.findOne.mockResolvedValue(null);

      await expect(service.getFile(mockFileId, mockUserInfo)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getFiles', () => {
    it('should return paginated files list', async () => {
      const mockUserId = 'user-123';
      const mockPartnerId = 'partner-456';
      const mockQuery = {
        page: 1,
        limit: 10,
        type: FileType.IMAGE,
        status: FileStatus.COMPLETED,
      };

      const mockFiles = [
        {
          id: 'file-1',
          originalName: 'test1.jpg',
          mimeType: 'image/jpeg',
          size: 1024,
          status: FileStatus.COMPLETED,
        },
        {
          id: 'file-2',
          originalName: 'test2.jpg',
          mimeType: 'image/jpeg',
          size: 2048,
          status: FileStatus.COMPLETED,
        },
      ];

      mockFileMetadataReadRepository.find.mockResolvedValue(mockFiles);
      mockFileMetadataReadRepository.count.mockResolvedValue(2);

      const result = await service.getFiles(mockQuery, { userId: mockUserId, ipAddress: '192.168.1.1' });

      expect(result).toBeDefined();
      expect(mockFileMetadataReadRepository.find).toHaveBeenCalled();
    });
  });

  describe('updateFile', () => {
    it('should update file metadata', async () => {
      const mockFileId = 'file-123';
      const mockUserId = 'user-123';
      const mockUpdateData = {
        description: 'Updated Description',
        tags: ['tag1', 'tag2'],
      };

      const mockExistingFile = {
        id: mockFileId,
        uploadedBy: mockUserId,
        status: FileStatus.COMPLETED,
      };

      const mockUpdatedFile = {
        ...mockExistingFile,
        ...mockUpdateData,
      };

      mockFileMetadataReadRepository.findOne.mockResolvedValue(mockExistingFile);
      mockFileMetadataWriteRepository.save.mockResolvedValue(mockUpdatedFile);

      const result = await service.updateFile(mockFileId, mockUpdateData, { userId: mockUserId, ipAddress: '192.168.1.1' });

      expect(result).toEqual(mockUpdatedFile);
      expect(mockFileMetadataWriteRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when file not found', async () => {
      const mockFileId = 'non-existent';
      const mockUserId = 'user-123';
      const mockUpdateData = { description: 'Updated Description' };

      mockFileMetadataReadRepository.findOne.mockResolvedValue(null);

      await expect(service.updateFile(mockFileId, mockUpdateData, { userId: mockUserId, ipAddress: '192.168.1.1' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteFile', () => {
    it('should delete file successfully', async () => {
      const mockFileId = 'file-123';
      const mockUserId = 'user-123';

      const mockFile = {
        id: mockFileId,
        storedName: 'test-file.txt',
        uploadedBy: mockUserId,
        status: FileStatus.COMPLETED,
      };

      mockFileMetadataReadRepository.findOne.mockResolvedValue(mockFile);
      
      const mockFs = require('fs');
      mockFs.unlinkSync = jest.fn().mockReturnValue(undefined);
      
      mockFileMetadataWriteRepository.delete.mockResolvedValue({ affected: 1 });

      await service.deleteFile(mockFileId, { userId: mockUserId, ipAddress: '192.168.1.1' });

      expect(mockFileMetadataWriteRepository.delete).toHaveBeenCalledWith(mockFileId);
    });

    it('should throw NotFoundException when file not found', async () => {
      const mockFileId = 'non-existent';
      const mockUserId = 'user-123';

      mockFileMetadataReadRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteFile(mockFileId, { userId: mockUserId, ipAddress: '192.168.1.1' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('downloadFile', () => {
    it('should return file download info', async () => {
      const mockFileId = 'file-123';
      const mockUserInfo = {
        userId: 'user-123',
        ipAddress: '192.168.1.1',
        userAgent: 'test-agent',
      };

      const mockFile = {
        id: mockFileId,
        storedName: 'test-file.txt',
        originalName: 'Original Name.txt',
        mimeType: 'text/plain',
        size: 1024,
        uploadedBy: 'user-123',
        status: FileStatus.COMPLETED,
      };

      mockFileMetadataReadRepository.findOne.mockResolvedValue(mockFile);
      
      const mockFs = require('fs');
      mockFs.existsSync = jest.fn().mockReturnValue(true);
      
      const mockPath = require('path');
      mockPath.join = jest.fn().mockReturnValue('/uploads/test-file.txt');

      const result = await service.downloadFile(mockFileId, mockUserInfo);

      expect(result.filePath).toBe('/uploads/test-file.txt');
      expect(mockFileAccessLogWriteRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when file not found', async () => {
      const mockFileId = 'non-existent';
      const mockUserInfo = {
        userId: 'user-123',
        ipAddress: '192.168.1.1',
      };

      mockFileMetadataReadRepository.findOne.mockResolvedValue(null);

      await expect(service.downloadFile(mockFileId, mockUserInfo)).rejects.toThrow(NotFoundException);
    });
  });
});