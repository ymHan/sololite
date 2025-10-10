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
  Req,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { GatewayService } from '../services/gateway.service';
import { ServiceRegistryService } from '../services/service-registry.service';
import { UploadFileDto, GetFilesQueryDto, UpdateFileDto } from '../dto/file-upload.dto';

@Controller('api/v1/files')
export class FileUploadProxyController {
  constructor(
    private readonly gatewayService: GatewayService,

    private readonly serviceRegistry: ServiceRegistryService,
  ) {}

  @Post('upload')
  @ApiTags('File Upload - Upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: '파일 업로드',
    description: '단일 파일을 업로드합니다. 최대 파일 크기와 허용된 파일 형식이 제한됩니다.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: '업로드할 파일과 메타데이터',
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: '업로드할 파일 (필수)',
        },
        description: {
          type: 'string',
          description: '파일 설명 (선택)',
          example: '중요한 문서 파일입니다.',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: '파일 태그 (선택)',
          example: ['문서', '업무', '2025'],
        },
        uploadedBy: {
          type: 'string',
          format: 'uuid',
          description: '업로드한 사용자 ID (선택)',
          example: '550e8400-e29b-41d4-a716-446655440000',
        },
        expiresAt: {
          type: 'string',
          format: 'date-time',
          description: '파일 만료일 (선택, ISO 8601 형식)',
          example: '2025-12-31T23:59:59Z',
        },
        metadata: {
          type: 'object',
          description: '추가 메타데이터 (선택)',
          example: { category: 'reports', department: 'IT', confidential: true },
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: '파일 업로드 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: '파일이 성공적으로 업로드되었습니다.' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid-string' },
            filename: { type: 'string', example: 'document.pdf' },
            originalName: { type: 'string', example: 'document.pdf' },
            size: { type: 'number', example: 1024000 },
            mimeType: { type: 'string', example: 'application/pdf' },
            url: { type: 'string', example: '/files/uuid-string' },
            uploadedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 - 파일 누락, 크기 초과, 형식 오류',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '파일 크기가 허용된 크기를 초과합니다.' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: '서버 오류 - 파일 저장 실패',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '파일 저장 중 오류가 발생했습니다.' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async uploadFile(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @UploadedFile() file: any,
    @Body() uploadData: UploadFileDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        '/files/upload',
        'POST',
        { file, ...uploadData },
        { 'Content-Type': 'multipart/form-data' },
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '파일 업로드 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Get(':id')
  @ApiTags('File Upload - Management')
  @ApiOperation({ summary: '파일 정보 조회' })
  @ApiParam({ name: 'id', description: '파일 ID (UUID)' })
  @ApiResponse({
    status: 200,
    description: '파일 정보 조회 성공',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
        originalName: { type: 'string', example: 'document.pdf' },
        storedName: { type: 'string', example: 'abc123-document.pdf' },
        extension: { type: 'string', example: 'pdf' },
        mimeType: { type: 'string', example: 'application/pdf' },
        size: { type: 'number', example: 1024000 },
        fileType: {
          type: 'string',
          enum: ['image', 'video', 'document', 'archive', 'audio', 'other'],
          example: 'document',
        },
        fileUrl: { type: 'string', example: '/uploads/abc123-document.pdf' },
        hash: { type: 'string', example: 'sha256:abc123...' },
        status: {
          type: 'string',
          enum: ['uploading', 'completed', 'failed', 'deleted'],
          example: 'completed',
        },
        createdAt: { type: 'string', format: 'date-time', example: '2025-10-10T12:00:00Z' },
      },
    },
  })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async getFile(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}`,
        'GET',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '파일 조회 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Get()
  @ApiTags('File Upload - Management')
  @ApiOperation({
    summary: '파일 목록 조회',
    description: '페이지네이션, 필터링, 정렬을 지원하는 파일 목록을 조회합니다.',
  })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호 (기본값: 1)' })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: '페이지당 항목 수 (기본값: 10, 최대: 100)',
  })
  @ApiQuery({
    name: 'fileType',
    required: false,
    enum: ['image', 'video', 'document', 'archive', 'audio', 'other'],
    description: '파일 타입 필터',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['uploading', 'completed', 'failed', 'deleted'],
    description: '파일 상태 필터',
  })
  @ApiQuery({ name: 'uploadedBy', required: false, description: '업로드한 사용자 ID (UUID)' })
  @ApiQuery({
    name: 'search',
    required: false,
    description: '검색 키워드 (파일명, 설명, 태그 검색)',
  })
  @ApiQuery({ name: 'sortBy', required: false, description: '정렬 필드 (기본값: createdAt)' })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    enum: ['ASC', 'DESC'],
    description: '정렬 방향 (기본값: DESC)',
  })
  @ApiResponse({
    status: 200,
    description: '파일 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
              originalName: { type: 'string', example: 'document.pdf' },
              storedName: { type: 'string', example: 'abc123-document.pdf' },
              extension: { type: 'string', example: 'pdf' },
              mimeType: { type: 'string', example: 'application/pdf' },
              size: { type: 'number', example: 1024000 },
              fileType: { type: 'string', example: 'document' },
              fileUrl: { type: 'string', example: '/uploads/abc123-document.pdf' },
              hash: { type: 'string', example: 'sha256:abc123...' },
              status: { type: 'string', example: 'completed' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        total: { type: 'number', example: 100, description: '전체 항목 수' },
        page: { type: 'number', example: 1, description: '현재 페이지' },
        limit: { type: 'number', example: 10, description: '페이지당 항목 수' },
        totalPages: { type: 'number', example: 10, description: '전체 페이지 수' },
      },
    },
  })
  @ApiResponse({ status: 400, description: '잘못된 요청 파라미터' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async getFiles(@Query() query: GetFilesQueryDto, @Req() req: Request, @Res() res: Response) {
    try {
      const queryParams = new URLSearchParams();
      if (query.page) queryParams.append('page', query.page.toString());
      if (query.limit) queryParams.append('limit', query.limit.toString());
      if (query.fileType) queryParams.append('fileType', query.fileType);
      if (query.status) queryParams.append('status', query.status);
      if (query.uploadedBy) queryParams.append('uploadedBy', query.uploadedBy);
      if (query.search) queryParams.append('search', query.search);
      if (query.sortBy) queryParams.append('sortBy', query.sortBy);
      if (query.sortOrder) queryParams.append('sortOrder', query.sortOrder);

      const queryString = queryParams.toString();
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files?${queryString}`,
        'GET',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '파일 목록 조회 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Put(':id')
  @ApiTags('File Upload - Metadata')
  @ApiOperation({
    summary: '파일 메타데이터 수정',
    description:
      '파일의 메타데이터(설명, 태그, 만료일 등)를 수정합니다. 파일 내용은 수정되지 않습니다.',
  })
  @ApiParam({ name: 'id', description: '파일 ID (UUID)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        description: { type: 'string', example: '수정된 파일 설명' },
        tags: { type: 'array', items: { type: 'string' }, example: ['문서', '중요'] },
        expiresAt: { type: 'string', format: 'date-time', example: '2025-12-31T23:59:59Z' },
        metadata: { type: 'object', example: { category: 'reports', year: 2025 } },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: '파일 정보 수정 성공',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
        originalName: { type: 'string', example: 'document.pdf' },
        storedName: { type: 'string', example: 'abc123-document.pdf' },
        extension: { type: 'string', example: 'pdf' },
        mimeType: { type: 'string', example: 'application/pdf' },
        size: { type: 'number', example: 1024000 },
        fileType: { type: 'string', example: 'document' },
        fileUrl: { type: 'string', example: '/uploads/abc123-document.pdf' },
        hash: { type: 'string', example: 'sha256:abc123...' },
        status: { type: 'string', example: 'completed' },
        createdAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async updateFile(
    @Param('id') id: string,
    @Body() updateData: UpdateFileDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}`,
        'PUT',
        updateData,
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '파일 수정 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Delete(':id')
  @ApiTags('File Upload - Management')
  @ApiOperation({
    summary: '파일 삭제',
    description: '파일을 삭제합니다. 실제 파일과 메타데이터가 모두 삭제됩니다.',
  })
  @ApiParam({ name: 'id', description: '파일 ID (UUID)' })
  @ApiResponse({
    status: 200,
    description: '파일 삭제 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: '파일이 성공적으로 삭제되었습니다.' },
      },
    },
  })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async deleteFile(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}`,
        'DELETE',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '파일 삭제 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Get(':id/download')
  @ApiTags('File Upload - Download')
  @ApiOperation({
    summary: '파일 다운로드',
    description: '파일을 다운로드합니다. 응답은 파일 스트림으로 반환됩니다.',
  })
  @ApiParam({ name: 'id', description: '파일 ID (UUID)' })
  @ApiResponse({
    status: 200,
    description: '파일 다운로드 성공',
    content: {
      'application/octet-stream': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async downloadFile(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}/download`,
        'GET',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '파일 다운로드 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Get(':id/access-logs')
  @ApiTags('File Upload - Metadata')
  @ApiOperation({
    summary: '파일 접근 로그 조회',
    description: '파일의 접근 이력(조회, 다운로드 등)을 조회합니다.',
  })
  @ApiParam({ name: 'id', description: '파일 ID (UUID)' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호 (기본값: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수 (기본값: 10)' })
  @ApiResponse({
    status: 200,
    description: '접근 로그 조회 성공',
    schema: {
      type: 'object',
      properties: {
        logs: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', example: '123e4567-e89b-12d3-a456-426614174000' },
              fileId: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
              userId: { type: 'string', example: 'user-123' },
              userName: { type: 'string', example: '홍길동' },
              action: {
                type: 'string',
                example: 'download',
                enum: ['view', 'download', 'update', 'delete'],
              },
              ipAddress: { type: 'string', example: '192.168.1.1' },
              userAgent: { type: 'string', example: 'Mozilla/5.0...' },
              statusCode: { type: 'number', example: 200 },
              responseTime: { type: 'number', example: 150, description: '응답 시간 (밀리초)' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        total: { type: 'number', example: 50 },
        page: { type: 'number', example: 1 },
        limit: { type: 'number', example: 10 },
        totalPages: { type: 'number', example: 5 },
      },
    },
  })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async getFileAccessLogs(
    @Param('id') id: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}/access-logs?page=${page}&limit=${limit}`,
        'GET',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '파일 접근 로그 조회 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Get('stats/overview')
  @ApiTags('File Upload - Storage')
  @ApiOperation({
    summary: '전체 파일 통계 조회',
    description: '전체 파일의 통계 정보(총 개수, 크기, 타입별 분포 등)를 조회합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '파일 통계 조회 성공',
    schema: {
      type: 'object',
      properties: {
        totalFiles: { type: 'number', example: 1523, description: '전체 파일 수' },
        totalSize: { type: 'number', example: 15728640000, description: '전체 파일 크기 (바이트)' },
        filesByType: {
          type: 'object',
          example: {
            image: 450,
            video: 230,
            document: 520,
            archive: 180,
            audio: 93,
            other: 50,
          },
          description: '파일 타입별 개수',
        },
        filesByStatus: {
          type: 'object',
          example: {
            completed: 1400,
            uploading: 50,
            failed: 23,
            deleted: 50,
          },
          description: '파일 상태별 개수',
        },
        recentUploads: { type: 'number', example: 127, description: '최근 24시간 업로드 수' },
      },
    },
  })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async getFileStatistics(@Req() req: Request, @Res() res: Response) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        '/files/stats/overview',
        'GET',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '파일 통계 조회 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Get('stats/user/:userId')
  @ApiTags('File Upload - Storage')
  @ApiOperation({
    summary: '사용자별 파일 통계 조회',
    description: '특정 사용자가 업로드한 파일의 통계 정보를 조회합니다.',
  })
  @ApiParam({ name: 'userId', description: '사용자 ID (UUID)' })
  @ApiResponse({
    status: 200,
    description: '사용자별 파일 통계 조회 성공',
    schema: {
      type: 'object',
      properties: {
        totalFiles: { type: 'number', example: 45, description: '사용자의 전체 파일 수' },
        totalSize: {
          type: 'number',
          example: 524288000,
          description: '사용자의 전체 파일 크기 (바이트)',
        },
        filesByType: {
          type: 'object',
          example: {
            image: 15,
            video: 8,
            document: 18,
            other: 4,
          },
          description: '파일 타입별 개수',
        },
        recentUploads: { type: 'number', example: 3, description: '최근 24시간 업로드 수' },
      },
    },
  })
  @ApiResponse({ status: 404, description: '사용자를 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async getUserFileStats(
    @Param('userId') userId: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/stats/user/${userId}`,
        'GET',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '사용자별 파일 통계 조회 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Get('popular')
  @ApiTags('File Upload - Management')
  @ApiOperation({
    summary: '인기 파일 목록 조회',
    description: '다운로드 및 조회 횟수가 많은 인기 파일 목록을 조회합니다.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: '조회할 파일 수 (기본값: 10, 최대: 100)',
  })
  @ApiResponse({
    status: 200,
    description: '인기 파일 목록 조회 성공',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
          originalName: { type: 'string', example: 'popular-document.pdf' },
          storedName: { type: 'string', example: 'abc123-popular-document.pdf' },
          extension: { type: 'string', example: 'pdf' },
          mimeType: { type: 'string', example: 'application/pdf' },
          size: { type: 'number', example: 1024000 },
          fileType: { type: 'string', example: 'document' },
          fileUrl: { type: 'string', example: '/uploads/abc123-popular-document.pdf' },
          hash: { type: 'string', example: 'sha256:abc123...' },
          status: { type: 'string', example: 'completed' },
          createdAt: { type: 'string', format: 'date-time' },
          viewCount: { type: 'number', example: 1523, description: '조회 수' },
          downloadCount: { type: 'number', example: 842, description: '다운로드 수' },
        },
      },
    },
  })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async getPopularFiles(
    @Query('limit') limit: number = 10,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/popular?limit=${limit}`,
        'GET',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '인기 파일 목록 조회 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @Get('recent')
  @ApiTags('File Upload - Management')
  @ApiOperation({
    summary: '최근 업로드 파일 목록 조회',
    description: '최근에 업로드된 파일 목록을 조회합니다.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: '조회할 파일 수 (기본값: 10, 최대: 100)',
  })
  @ApiResponse({
    status: 200,
    description: '최근 업로드 파일 목록 조회 성공',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
          originalName: { type: 'string', example: 'recent-document.pdf' },
          storedName: { type: 'string', example: 'abc123-recent-document.pdf' },
          extension: { type: 'string', example: 'pdf' },
          mimeType: { type: 'string', example: 'application/pdf' },
          size: { type: 'number', example: 1024000 },
          fileType: { type: 'string', example: 'document' },
          fileUrl: { type: 'string', example: '/uploads/abc123-recent-document.pdf' },
          hash: { type: 'string', example: 'sha256:abc123...' },
          status: { type: 'string', example: 'completed' },
          createdAt: { type: 'string', format: 'date-time', example: '2025-10-10T15:30:00Z' },
        },
      },
    },
  })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async getRecentFiles(
    @Query('limit') limit: number = 10,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/recent?limit=${limit}`,
        'GET',
      );

      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '최근 업로드 파일 목록 조회 서비스에 연결할 수 없습니다.',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}
