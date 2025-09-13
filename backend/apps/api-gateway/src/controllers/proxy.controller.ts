import { 
  Controller, 
  All, 
  Req, 
  Res, 
  Next, 
  HttpException, 
  HttpStatus,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { 
  ApiKeyGuard,
  LoggingInterceptor,
  ResponseUtil
} from '@libs/common';
import { ProxyService } from '../services/proxy.service';

/**
 * Proxy Controller
 * 
 * @description
 * - 모든 API 요청을 백엔드 서비스로 프록시
 * - 라우팅 규칙에 따른 요청 분배
 * - 인증 및 로깅 처리
 */
@ApiTags('Proxy')
@Controller()
@UseGuards(ApiKeyGuard)
@UseInterceptors(LoggingInterceptor)
export class ProxyController {
  constructor(private readonly proxyService: ProxyService) {}

  /**
   * 모든 요청을 백엔드 서비스로 프록시
   */
  @All('api/*')
  @ApiOperation({ summary: 'API 요청 프록시' })
  @ApiResponse({ status: 200, description: '프록시 요청 성공' })
  @ApiResponse({ status: 404, description: '서비스를 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async proxyRequest(
    @Req() req: Request,
    @Res() res: Response,
    @Next() next: NextFunction,
  ) {
    try {
      await this.proxyService.proxyRequest(req, res);
    } catch (error) {
      if (error instanceof HttpException) {
        res.status(error.getStatus()).json(error.getResponse());
      } else {
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: '프록시 요청 처리 중 오류가 발생했습니다.',
          error: error.message,
        });
      }
    }
  }
}
