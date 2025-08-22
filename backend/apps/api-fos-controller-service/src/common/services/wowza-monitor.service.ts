/**
 * Wowza 서버 모니터링 서비스
 * 
 * 이 서비스는 Wowza Media Server의 상태를 실시간으로 모니터링하고
 * 부하 상태를 정확하게 판단하는 역할을 담당합니다.
 * 
 * 주요 기능:
 * - Wowza REST API를 통한 서버 상태 수집
 * - 연결 수, 스트림 수, 대역폭 사용률 등 메트릭 수집
 * - 종합 부하 점수 계산
 * - 서버 비지 상태 판단
 * - 권장사항 생성
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WowzaMetrics, ServerStatus } from '../dto/media-distribution.dto';

/**
 * Wowza 서버 상태 정보 인터페이스
 * 
 * Wowza 서버의 현재 상태와 권장사항을 포함하는 구조체입니다.
 */
export interface WowzaServerStatus {
  /** 서버가 비지했는지 여부 */
  isBusy: boolean;
  /** 종합 부하 점수 (0-100, 높을수록 부하가 큼) */
  loadScore: number;
  /** 서버 상태 (healthy, unhealthy, busy, overloaded, offline) */
  status: ServerStatus;
  /** 상세 메트릭 정보 */
  metrics: WowzaMetrics;
  /** 상황별 권장사항 목록 */
  recommendations: string[];
}

@Injectable()
export class WowzaMonitorService {
  private readonly logger = new Logger(WowzaMonitorService.name);

  constructor(private configService: ConfigService) {}

  /**
   * Wowza 서버의 부하 상태를 종합적으로 판단
   * 
   * 이 메서드는 다음 단계를 거쳐 서버 상태를 분석합니다:
   * 1. 서버 연결 가능성 테스트
   * 2. Wowza API를 통한 상세 메트릭 수집
   * 3. 종합 부하 점수 계산
   * 4. 서버 상태 판단
   * 5. 비지 여부 판단
   * 6. 권장사항 생성
   * 
   * @param endpoint Wowza 서버 엔드포인트
   * @returns WowzaServerStatus 객체
   */
  async checkWowzaServerLoad(endpoint: string): Promise<WowzaServerStatus> {
    try {
      // 1단계: 기본 연결 테스트
      const isReachable = await this.checkServerReachability(endpoint);
      if (!isReachable) {
        return {
          isBusy: true,
          loadScore: 100,
          status: ServerStatus.OFFLINE,
          metrics: this.createEmptyMetrics(),
          recommendations: ['서버에 연결할 수 없습니다.'],
        };
      }

      // 2단계: 메트릭 수집 및 부하 점수 계산
      const metrics = await this.collectWowzaMetrics(endpoint);
      const loadScore = this.calculateLoadScore(metrics);
      const status = this.determineServerStatus(loadScore);
      const isBusy = this.isServerBusy(loadScore, metrics);
      const recommendations = this.generateRecommendations(metrics, loadScore);

      return { isBusy, loadScore, status, metrics, recommendations };
    } catch (error) {
      this.logger.error(`Wowza server load check failed: ${error.message}`);
      return {
        isBusy: true,
        loadScore: 100,
        status: ServerStatus.UNHEALTHY,
        metrics: this.createEmptyMetrics(),
        recommendations: ['서버 상태 확인 실패'],
      };
    }
  }

  /**
   * 서버 연결 가능성 테스트
   * 
   * Wowza 서버의 기본 연결 상태를 확인합니다.
   * /v2/servers/_defaultServer 엔드포인트로 GET 요청을 보내 응답을 확인합니다.
   * 
   * @param endpoint Wowza 서버 엔드포인트
   * @returns 연결 가능 여부
   */
  private async checkServerReachability(endpoint: string): Promise<boolean> {
    try {
      const url = new URL(endpoint);
      const healthUrl = `${url.protocol}//${url.host}:${url.port || 8086}/v2/servers/_defaultServer`;
      
      const response = await fetch(healthUrl, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(5000), // 5초 타임아웃
      });

      return response.ok;
    } catch (error) {
      return false;
    }
  }

  /**
   * Wowza API를 통해 상세 메트릭 수집
   * 
   * 여러 Wowza API 엔드포인트를 병렬로 호출하여 서버의 상세 정보를 수집합니다.
   * 
   * 수집하는 정보:
   * - 서버 기본 정보 (최대 스트림/연결 수)
   * - 현재 활성 연결 수
   * - 현재 활성 스트림 수
   * 
   * @param endpoint Wowza 서버 엔드포인트
   * @returns WowzaMetrics 객체
   */
  private async collectWowzaMetrics(endpoint: string): Promise<WowzaMetrics> {
    try {
      const url = new URL(endpoint);
      const baseUrl = `${url.protocol}//${url.host}:${url.port || 8086}/v2`;
      
      // 병렬로 여러 API 호출하여 성능 향상
      const [serverInfo, connections, streams] = await Promise.all([
        this.fetchWowzaAPI(`${baseUrl}/servers/_defaultServer`),                    // 서버 기본 정보
        this.fetchWowzaAPI(`${baseUrl}/servers/_defaultServer/instances/_defaultInstance/connections`), // 연결 정보
        this.fetchWowzaAPI(`${baseUrl}/servers/_defaultServer/instances/_defaultInstance/streams`),     // 스트림 정보
      ]);

      return {
        activeStreams: streams?.activeStreams || 0,        // 현재 활성 스트림 수
        maxStreams: serverInfo?.maxStreams || 1000,       // 최대 허용 스트림 수
        activeConnections: connections?.activeConnections || 0, // 현재 활성 연결 수
        maxConnections: serverInfo?.maxConnections || 1000,    // 최대 허용 연결 수
        bandwidthUsage: 0,                                // 대역폭 사용률 (향후 구현)
        diskIOUsage: 0,                                   // 디스크 I/O 사용률 (향후 구현)
        apiResponseTime: 0,                               // API 응답 시간 (나중에 설정)
        lastApiCheck: new Date().toISOString(),           // 마지막 체크 시간
      };
    } catch (error) {
      return this.createEmptyMetrics();
    }
  }

  private async fetchWowzaAPI(url: string): Promise<any> {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000),
      });

      return response.ok ? await response.json() : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * 종합 부하 점수 계산
   * 
   * 연결 수와 스트림 수를 가중 평균하여 0-100 사이의 부하 점수를 계산합니다.
   * 
   * 가중치:
   * - 연결 수: 60% (연결 수가 서버 부하에 더 큰 영향을 미침)
   * - 스트림 수: 40% (스트림 수는 상대적으로 적은 영향)
   * 
   * @param metrics Wowza 서버 메트릭
   * @returns 0-100 사이의 부하 점수
   */
  private calculateLoadScore(metrics: WowzaMetrics): number {
    const connectionScore = (metrics.activeConnections / metrics.maxConnections) * 100;
    const streamScore = (metrics.activeStreams / metrics.maxStreams) * 100;
    
    return Math.round((connectionScore * 0.6) + (streamScore * 0.4));
  }

  /**
   * 서버 상태 판단
   * 
   * 부하 점수에 따라 서버의 상태를 결정합니다.
   * 
   * 상태 분류 기준:
   * - 0-49: HEALTHY (정상)
   * - 50-74: UNHEALTHY (비정상)
   * - 75-89: BUSY (바쁨)
   * - 90-100: OVERLOADED (과부하)
   * 
   * @param loadScore 계산된 부하 점수 (0-100)
   * @returns ServerStatus 열거형 값
   */
  private determineServerStatus(loadScore: number): ServerStatus {
    if (loadScore >= 90) return ServerStatus.OVERLOADED;  // 과부하 상태
    if (loadScore >= 75) return ServerStatus.BUSY;        // 바쁜 상태
    if (loadScore >= 50) return ServerStatus.UNHEALTHY;   // 비정상 상태
    return ServerStatus.HEALTHY;                           // 정상 상태
  }

  /**
   * 서버가 비지했는지 판단
   * 
   * 여러 기준을 종합하여 서버가 비지한 상태인지 판단합니다.
   * 
   * 비지 판단 기준:
   * - 부하 점수가 75% 이상
   * - 연결 수가 최대 허용 연결의 90% 이상
   * - 스트림 수가 최대 허용 스트림의 90% 이상
   * 
   * @param loadScore 계산된 부하 점수
   * @param metrics Wowza 서버 메트릭
   * @returns 서버가 비지했는지 여부
   */
  private isServerBusy(loadScore: number, metrics: WowzaMetrics): boolean {
    if (loadScore >= 75) return true;                                    // 부하 점수 기준
    if (metrics.activeConnections / metrics.maxConnections >= 0.9) return true;  // 연결 수 기준
    if (metrics.activeStreams / metrics.maxStreams >= 0.9) return true;          // 스트림 수 기준
    return false;
  }

  /**
   * 권장사항 생성
   * 
   * 서버의 현재 상태에 따라 적절한 권장사항을 생성합니다.
   * 
   * 권장사항 생성 기준:
   * - 부하 점수 90% 이상: 과부하 상태로 새 스트림 할당 중단 권장
   * - 부하 점수 75% 이상: 부하 높음으로 새 스트림 할당 제한 권장
   * - 연결 수 90% 이상: 연결 한계 도달로 다른 서버 사용 권장
   * - 모든 조건 만족 시: 서버 상태 양호 메시지
   * 
   * @param metrics Wowza 서버 메트릭
   * @param loadScore 계산된 부하 점수
   * @returns 권장사항 문자열 배열
   */
  private generateRecommendations(metrics: WowzaMetrics, loadScore: number): string[] {
    const recommendations: string[] = [];

    // 부하 점수 기반 권장사항
    if (loadScore >= 90) {
      recommendations.push('서버 과부하 상태. 새 스트림 할당 중단 필요');
    } else if (loadScore >= 75) {
      recommendations.push('서버 부하 높음. 새 스트림 할당 제한 필요');
    }

    // 연결 수 기반 권장사항
    if (metrics.activeConnections / metrics.maxConnections >= 0.9) {
      recommendations.push('연결 수 한계 도달. 다른 서버 사용 권장');
    }

    // 기본 권장사항
    if (recommendations.length === 0) {
      recommendations.push('서버 상태 양호');
    }

    return recommendations;
  }

  /**
   * 빈 메트릭 생성
   * 
   * 서버 상태 확인에 실패했을 때 사용하는 기본 메트릭을 생성합니다.
   * 모든 값은 안전한 기본값으로 설정됩니다.
   * 
   * @returns 기본값이 설정된 WowzaMetrics 객체
   */
  private createEmptyMetrics(): WowzaMetrics {
    return {
      activeStreams: 0,                    // 현재 활성 스트림 수: 0
      maxStreams: 1000,                    // 최대 허용 스트림 수: 1000
      activeConnections: 0,                // 현재 활성 연결 수: 0
      maxConnections: 1000,                // 최대 허용 연결 수: 1000
      bandwidthUsage: 0,                   // 대역폭 사용률: 0%
      diskIOUsage: 0,                      // 디스크 I/O 사용률: 0%
      apiResponseTime: 0,                  // API 응답 시간: 0ms
      lastApiCheck: new Date().toISOString(), // 현재 시간
    };
  }
}
