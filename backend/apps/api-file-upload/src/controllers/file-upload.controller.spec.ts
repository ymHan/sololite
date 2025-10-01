import { Test, TestingModule } from '@nestjs/testing';
import { FileUploadController } from './file-upload.controller';
import { FileUploadService } from '../services/file-upload.service';
import { FileMetadataService } from '../services/file-metadata.service';

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid-123'),
}));

describe('FileUploadController', () => {
  let controller: FileUploadController;
  let fileUploadService: FileUploadService;
  let fileMetadataService: FileMetadataService;

  const mockFileUploadService = {
    uploadFile: jest.fn(),
    getFile: jest.fn(),
    getFiles: jest.fn(),
    updateFile: jest.fn(),
    deleteFile: jest.fn(),
    downloadFile: jest.fn(),
    getFileStatistics: jest.fn(),
  };

  const mockFileMetadataService = {
    getFileMetadata: jest.fn(),
    updateFileMetadata: jest.fn(),
    deleteFileMetadata: jest.fn(),
    getFileAccessLogs: jest.fn(),
  };

  const mockRequest = {
    headers: {
      'x-user-id': 'user123',
      'x-user-name': 'Test User',
    },
    ip: '127.0.0.1',
    get: jest.fn((header: string) => {
      if (header === 'user-agent') return 'test-agent';
      return null;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FileUploadController],
      providers: [
        {
          provide: FileUploadService,
          useValue: mockFileUploadService,
        },
        {
          provide: FileMetadataService,
          useValue: mockFileMetadataService,
        },
      ],
    }).compile();

    controller = module.get<FileUploadController>(FileUploadController);
    fileUploadService = module.get<FileUploadService>(FileUploadService);
    fileMetadataService = module.get<FileMetadataService>(FileMetadataService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('uploadFile', () => {
    it('파일을 업로드해야 함', async () => {
      const mockFile = {
        originalname: 'test.pdf',
        mimetype: 'application/pdf',
        size: 1024,
        path: '/tmp/test.pdf',
      };

      const uploadData = {
        description: 'Test file',
        tags: ['test'],
      };

      const mockResponse = {
        success: true,
        message: 'File uploaded successfully',
        data: {
          id: 'file123',
          originalName: 'test.pdf',
          size: 1024,
          url: '/files/file123',
        },
      };

      mockFileUploadService.uploadFile.mockResolvedValue(mockResponse);

      const result = await controller.uploadFile(mockFile, uploadData, mockRequest as any);

      expect(result).toEqual(mockResponse);
      expect(fileUploadService.uploadFile).toHaveBeenCalledWith(
        mockFile,
        uploadData,
        expect.objectContaining({
          userId: 'user123',
          ipAddress: expect.any(String),
        })
      );
    });

    it('파일이 없으면 에러를 던져야 함', async () => {
      await expect(
        controller.uploadFile(null, {}, mockRequest as any)
      ).rejects.toThrow('파일이 제공되지 않았습니다.');
    });
  });

  describe('getFile', () => {
    it('파일 정보를 조회해야 함', async () => {
      const fileId = 'file123';
      const mockResponse = {
        success: true,
        data: {
          id: fileId,
          originalName: 'test.pdf',
          size: 1024,
        },
      };

      mockFileUploadService.getFile.mockResolvedValue(mockResponse);

      const result = await controller.getFile(fileId, mockRequest as any);

      expect(result).toEqual(mockResponse);
      expect(fileUploadService.getFile).toHaveBeenCalledWith(
        fileId,
        expect.any(Object)
      );
    });
  });

  describe('getFiles', () => {
    it('파일 목록을 조회해야 함', async () => {
      const query = {
        page: 1,
        limit: 10,
      };

      const mockResponse = {
        success: true,
        data: {
          files: [
            { id: 'file1', originalName: 'test1.pdf' },
            { id: 'file2', originalName: 'test2.pdf' },
          ],
          total: 2,
        },
      };

      mockFileUploadService.getFiles.mockResolvedValue(mockResponse);

      const result = await controller.getFiles(query as any, mockRequest as any);

      expect(result).toEqual(mockResponse);
      expect(fileUploadService.getFiles).toHaveBeenCalled();
    });
  });

  describe('updateFile', () => {
    it('파일 정보를 수정해야 함', async () => {
      const fileId = 'file123';
      const updateData = {
        description: 'Updated description',
        tags: ['updated'],
      };

      const mockResponse = {
        success: true,
        data: {
          id: fileId,
          description: 'Updated description',
        },
      };

      mockFileUploadService.updateFile.mockResolvedValue(mockResponse);

      const result = await controller.updateFile(fileId, updateData, mockRequest as any);

      expect(result).toEqual(mockResponse);
      expect(fileUploadService.updateFile).toHaveBeenCalledWith(
        fileId,
        updateData,
        expect.any(Object)
      );
    });
  });

  describe('deleteFile', () => {
    it('파일을 삭제해야 함', async () => {
      const fileId = 'file123';

      mockFileUploadService.deleteFile.mockResolvedValue(undefined);

      await controller.deleteFile(fileId, mockRequest as any);

      expect(fileUploadService.deleteFile).toHaveBeenCalledWith(
        fileId,
        expect.any(Object)
      );
    });
  });

  describe('downloadFile', () => {
    it('파일을 다운로드해야 함', async () => {
      const fileId = 'file123';

      const mockFileData = {
        filePath: './uploads/test.pdf',
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
      };

      mockFileUploadService.downloadFile.mockResolvedValue(mockFileData);

      const mockResponse = {
        download: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
        sendFile: jest.fn(),
        setHeader: jest.fn(),
      };

      // 파일이 존재한다고 가정하기 위해 fs 모킹
      const mockStream = {
        pipe: jest.fn(),
        on: jest.fn(),
      };
      jest.spyOn(require('fs'), 'existsSync').mockReturnValue(true);
      jest.spyOn(require('fs'), 'createReadStream').mockReturnValue(mockStream as any);

      await controller.downloadFile(fileId, mockResponse as any, mockRequest as any);

      expect(fileUploadService.downloadFile).toHaveBeenCalledWith(
        fileId,
        expect.any(Object)
      );
    });
  });
});

