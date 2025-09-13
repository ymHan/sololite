import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig, AxiosResponse } from 'axios';

/**
 * Proxy Service
 * 
 * @description
 * - 백엔드 서비스로의 요청 프록시 처리
 * - 라우팅 규칙에 따른 대상 서비스 결정
 * - 요청/응답 변환 및 에러 처리
 */
@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);
  private readonly serviceUrls = new Map<string, string>();

  constructor(
    private httpService: HttpService,
    private configService: ConfigService,
  ) {
    this.initializeServiceUrls();
  }

  /**
   * 요청을 적절한 백엔드 서비스로 프록시
   */
  async proxyRequest(req: Request, res: Response): Promise<void> {
    const startTime = Date.now();
    
    try {
      // 요청 경로에서 대상 서비스 결정
      const targetService = this.determineTargetService(req.path);
      
      if (!targetService) {
        throw new HttpException(
          `요청 경로에 해당하는 서비스를 찾을 수 없습니다: ${req.path}`,
          HttpStatus.NOT_FOUND,
        );
      }

      // 대상 서비스 URL 구성
      const targetUrl = this.buildTargetUrl(targetService, req.path);
      
      this.logger.debug(`Proxying request to ${targetService}: ${targetUrl}`);

      // 프록시 요청 구성
      const proxyConfig = this.buildProxyConfig(req);
      proxyConfig.url = targetUrl;

      // 백엔드 서비스로 요청 전송
      const response: AxiosResponse = await firstValueFrom(
        this.httpService.request(proxyConfig),
      );

      // 응답 처리
      this.handleProxyResponse(res, response);

      const responseTime = Date.now() - startTime;
      this.logger.log(
        `Proxy request completed: ${req.method} ${req.path} -> ${targetService} (${responseTime}ms)`,
      );

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      if (error.response) {
        // 백엔드 서비스에서 오류 응답
        this.logger.error(
          `Backend service error: ${req.method} ${req.path} (${responseTime}ms)`,
          error.response.data,
        );
        
        res.status(error.response.status).json(error.response.data);
      } else if (error.code === 'ECONNREFUSED') {
        // 백엔드 서비스 연결 실패
        this.logger.error(
          `Backend service unavailable: ${req.method} ${req.path} (${responseTime}ms)`,
        );
        
        res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          message: '백엔드 서비스를 사용할 수 없습니다.',
          error: 'Service Unavailable',
        });
      } else {
        // 기타 오류
        this.logger.error(
          `Proxy error: ${req.method} ${req.path} (${responseTime}ms)`,
          error.message,
        );
        
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: '프록시 요청 처리 중 오류가 발생했습니다.',
          error: error.message,
        });
      }
    }
  }

  /**
   * 요청 경로에서 대상 서비스 결정
   */
  private determineTargetService(path: string): string | null {
    // API 경로 매핑 규칙
    const routeMappings = {
      '/api/partner': 'api-partner',
      '/api/queue': 'api-bullmq',
    };

    for (const [route, service] of Object.entries(routeMappings)) {
      if (path.startsWith(route)) {
        return service;
      }
    }

    return null;
  }

  /**
   * 대상 서비스 URL 구성
   */
  private buildTargetUrl(serviceName: string, originalPath: string): string {
    const baseUrl = this.serviceUrls.get(serviceName);
    
    if (!baseUrl) {
      throw new HttpException(
        `서비스 ${serviceName}의 URL을 찾을 수 없습니다.`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    // API 경로에서 서비스별 접두사 제거
    const cleanPath = originalPath.replace(/^\/api\/[^\/]+/, '');
    
    return `${baseUrl}${cleanPath}`;
  }

  /**
   * 프록시 요청 설정 구성
   */
  private buildProxyConfig(req: Request): AxiosRequestConfig {
    return {
      method: req.method as any,
      headers: {
        ...req.headers,
        // 원본 요청 정보 추가
        'x-forwarded-for': req.ip,
        'x-forwarded-proto': req.protocol,
        'x-forwarded-host': req.get('host'),
        'x-original-uri': req.originalUrl,
      },
      data: req.body,
      params: req.query,
      timeout: 30000,
      maxRedirects: 0,
      validateStatus: () => true, // 모든 상태 코드 허용
    };
  }

  /**
   * 프록시 응답 처리
   */
  private handleProxyResponse(res: Response, proxyResponse: AxiosResponse): void {
    // 응답 헤더 복사
    Object.keys(proxyResponse.headers).forEach(key => {
      const value = proxyResponse.headers[key];
      if (value !== undefined) {
        res.set(key, value as string);
      }
    });

    // 응답 상태 코드 및 데이터 설정
    res.status(proxyResponse.status).json(proxyResponse.data);
  }

  /**
   * 서비스 URL 초기화
   */
  private initializeServiceUrls(): void {
    // 환경 변수에서 서비스 URL 읽기
    this.serviceUrls.set(
      'api-partner',
      this.configService.get('API_PARTNER_URL', 'http://localhost:3001'),
    );
    
    this.serviceUrls.set(
      'api-bullmq',
      this.configService.get('API_BULLMQ_URL', 'http://localhost:3002'),
    );

    this.logger.log('Service URLs initialized:', Object.fromEntries(this.serviceUrls));
  }

  /**
   * 서비스 URL 업데이트
   */
  updateServiceUrl(serviceName: string, url: string): void {
    this.serviceUrls.set(serviceName, url);
    this.logger.log(`Service URL updated: ${serviceName} -> ${url}`);
  }

  /**
   * 현재 등록된 서비스 URL 목록 조회
   */
  getServiceUrls(): Record<string, string> {
    return Object.fromEntries(this.serviceUrls);
  }
}
