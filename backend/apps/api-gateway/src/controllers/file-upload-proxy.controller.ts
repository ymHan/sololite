import { Controller, Post, Get, Put, Delete, Param, Query, Body, UseInterceptors, UploadedFile, Req, Res } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes, ApiParam, ApiQuery } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { GatewayService } from '../services/gateway.service';
import { ServiceRegistryService } from '../services/service-registry.service';

@ApiTags('file-upload')
@Controller('api/v1/files')
export class FileUploadProxyController {
  constructor(
    private readonly gatewayService: GatewayService,
    private readonly serviceRegistry: ServiceRegistryService,
  ) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ 
    summary: '파일 업로드',
    description: '단일 파일을 업로드합니다. 최대 파일 크기와 허용된 파일 형식이 제한됩니다.'
  })
  @ApiConsumes('multipart/form-data')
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
            uploadedAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: '잘못된 요청 - 파일 누락, 크기 초과, 형식 오류',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '파일 크기가 허용된 크기를 초과합니다.' },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  @ApiResponse({ 
    status: 500, 
    description: '서버 오류 - 파일 저장 실패',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '파일 저장 중 오류가 발생했습니다.' },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async uploadFile(
    @UploadedFile() file: any,
    @Body() uploadData: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        '/files/upload',
        'POST',
        { file, ...uploadData },
        { 'Content-Type': 'multipart/form-data' }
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
  @ApiOperation({ summary: '파일 정보 조회 (프록시)' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiResponse({ status: 200, description: '파일 정보 조회 성공' })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async getFile(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}`,
        'GET'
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
  @ApiOperation({ summary: '파일 목록 조회 (프록시)' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지당 항목 수' })
  @ApiQuery({ name: 'fileType', required: false, description: '파일 타입 필터' })
  @ApiQuery({ name: 'status', required: false, description: '파일 상태 필터' })
  @ApiQuery({ name: 'uploadedBy', required: false, description: '업로드한 사용자 ID' })
  @ApiQuery({ name: 'search', required: false, description: '검색 키워드' })
  @ApiResponse({ status: 200, description: '파일 목록 조회 성공' })
  async getFiles(
    @Query() query: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const queryString = new URLSearchParams(query).toString();
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files?${queryString}`,
        'GET'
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
  @ApiOperation({ summary: '파일 정보 수정 (프록시)' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiResponse({ status: 200, description: '파일 정보 수정 성공' })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async updateFile(
    @Param('id') id: string,
    @Body() updateData: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}`,
        'PUT',
        updateData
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
  @ApiOperation({ summary: '파일 삭제 (프록시)' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiResponse({ status: 204, description: '파일 삭제 성공' })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async deleteFile(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}`,
        'DELETE'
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
  @ApiOperation({ summary: '파일 다운로드 (프록시)' })
  @ApiParam({ name: 'id', description: '파일 ID' })
  @ApiResponse({ status: 200, description: '파일 다운로드 성공' })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async downloadFile(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/${id}/download`,
        'GET'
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

  @Get('stats/overview')
  @ApiOperation({ summary: '파일 통계 조회 (프록시)' })
  @ApiResponse({ status: 200, description: '파일 통계 조회 성공' })
  async getFileStatistics(
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        '/files/stats/overview',
        'GET'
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

  @Get('popular')
  @ApiOperation({ summary: '인기 파일 목록 조회 (프록시)' })
  @ApiQuery({ name: 'limit', required: false, description: '조회할 파일 수' })
  @ApiResponse({ status: 200, description: '인기 파일 목록 조회 성공' })
  async getPopularFiles(
    @Query('limit') limit: number = 10,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/popular?limit=${limit}`,
        'GET'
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
  @ApiOperation({ summary: '최근 업로드 파일 목록 조회 (프록시)' })
  @ApiQuery({ name: 'limit', required: false, description: '조회할 파일 수' })
  @ApiResponse({ status: 200, description: '최근 업로드 파일 목록 조회 성공' })
  async getRecentFiles(
    @Query('limit') limit: number = 10,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const result = await this.gatewayService.proxyRequest(
        'api-file-upload',
        `/files/recent?limit=${limit}`,
        'GET'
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