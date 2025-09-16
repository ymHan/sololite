import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, IsNull } from 'typeorm';
import { PartnerUsage } from '@libs/entities/partner-service';
import { normOffset } from '@libs/common/utils/pagination';
import {
  IncrementPartnerUsageDto,
  GetPartnerUsageDto,
  DecrementPartnerUsageDto,
  ListPartnerUsageDto,
} from '../dto/partner-usage.dto';
import { PartnerAuditLogService } from './partner-audit-log.service';

/**
 * Partner Usage Service
 *
 * @description
 * - 파트너 사용량 관리 서비스
 * - 파트너별 사용량 추적 및 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 서비스 구조
 */
@Injectable()
export class PartnerUsageService {
  constructor(
    @InjectRepository(PartnerUsage)
    private readonly partnerUsageRepository: Repository<PartnerUsage>,
    private readonly auditLogService: PartnerAuditLogService,
  ) {}

  /**
   * 파트너 사용량 증가
   * @param incrementPartnerUsageDto - 파트너 사용량 증가 DTO
   * @returns 업데이트된 사용량 정보
   */
  async incrementUsage(incrementPartnerUsageDto: IncrementPartnerUsageDto): Promise<PartnerUsage> {
    const { partner_id, video_count, storage_gb, api_calls_count } = incrementPartnerUsageDto;

    const currentMonth = new Date();
    currentMonth.setDate(1); // 월의 첫째 날로 설정
    currentMonth.setHours(0, 0, 0, 0);

    // 현재 월의 사용량 조회
    let usage = await this.partnerUsageRepository.findOne({
      where: { partner_id, month: currentMonth },
    });

    if (usage) {
      // 기존 사용량 업데이트
      const oldValues = {
        video_count: usage.video_count,
        storage_gb: usage.storage_gb,
        api_calls_count: usage.api_calls_count,
      };

      usage.incrementAll(video_count, storage_gb, api_calls_count);
      const updatedUsage = await this.partnerUsageRepository.save(usage);

      // 감사 로그 기록
      await this.auditLogService.create({
        partner_id,
        action: 'usage_incremented',
        old_values: oldValues,
        new_values: {
          video_count: updatedUsage.video_count,
          storage_gb: updatedUsage.storage_gb,
          api_calls_count: updatedUsage.api_calls_count,
        },
      });

      return updatedUsage;
    } else {
      // 새 사용량 생성
      const newUsage = this.partnerUsageRepository.create({
        partner_id,
        month: currentMonth,
        video_count: video_count || 0,
        storage_gb: storage_gb || 0,
        api_calls_count: api_calls_count || 0,
      });

      const savedUsage = await this.partnerUsageRepository.save(newUsage);

      // 감사 로그 기록
      await this.auditLogService.create({
        partner_id,
        action: 'usage_created',
        new_values: {
          video_count: savedUsage.video_count,
          storage_gb: savedUsage.storage_gb,
          api_calls_count: savedUsage.api_calls_count,
        },
      });

      return savedUsage;
    }
  }

  /**
   * 파트너 사용량 감소
   * @param decrementPartnerUsageDto - 파트너 사용량 감소 DTO
   * @returns 업데이트된 사용량 정보
   */
  async decrementUsage(decrementPartnerUsageDto: DecrementPartnerUsageDto): Promise<PartnerUsage> {
    const { partner_id, video_count, storage_gb, api_calls_count } = decrementPartnerUsageDto;

    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);

    const usage = await this.partnerUsageRepository.findOne({
      where: { partner_id, month: currentMonth },
    });

    if (!usage) {
      throw new NotFoundException('현재 월의 사용량 데이터를 찾을 수 없습니다.');
    }

    const oldValues = {
      video_count: usage.video_count,
      storage_gb: usage.storage_gb,
      api_calls_count: usage.api_calls_count,
    };

    usage.decrementAll(video_count, storage_gb, api_calls_count);
    const updatedUsage = await this.partnerUsageRepository.save(usage);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id,
      action: 'usage_decremented',
      old_values: oldValues,
      new_values: {
        video_count: updatedUsage.video_count,
        storage_gb: updatedUsage.storage_gb,
        api_calls_count: updatedUsage.api_calls_count,
      },
    });

    return updatedUsage;
  }

  /**
   * 파트너 사용량 조회
   * @param getPartnerUsageDto - 파트너 사용량 조회 DTO
   * @returns 사용량 정보
   */
  async getUsage(getPartnerUsageDto: GetPartnerUsageDto): Promise<PartnerUsage> {
    const { partner_id, month } = getPartnerUsageDto;

    const targetMonth = month ? new Date(month) : new Date();
    targetMonth.setDate(1);
    targetMonth.setHours(0, 0, 0, 0);

    const usage = await this.partnerUsageRepository.findOne({
      where: { partner_id, month: targetMonth },
    });

    if (!usage) {
      // 사용량이 없으면 0으로 초기화된 데이터 반환
      return this.partnerUsageRepository.create({
        partner_id,
        month: targetMonth,
        video_count: 0,
        storage_gb: 0,
        api_calls_count: 0,
      });
    }

    return usage;
  }

  /**
   * 파트너 사용량 목록 조회
   * @param listPartnerUsageDto - 파트너 사용량 목록 조회 DTO
   * @returns 사용량 목록 및 페이지네이션 정보
   */
  async listUsage(listPartnerUsageDto: ListPartnerUsageDto): Promise<{
    data: PartnerUsage[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { partner_id, page, limit, from_month, to_month } = listPartnerUsageDto;

    // 검색 조건 구성
    const where: any = { partner_id };

    if (from_month && to_month) {
      const fromDate = new Date(from_month);
      const toDate = new Date(to_month);
      fromDate.setDate(1);
      toDate.setDate(1);
      where.month = Between(fromDate, toDate);
    }

    // 페이지네이션 계산 (libs 공통 유틸 사용)
    const {
      page: normalizedPage,
      pageSize,
      skip,
      take,
    } = normOffset({
      page,
      pageSize: limit,
    });

    // 데이터 조회
    const [data, total] = await this.partnerUsageRepository.findAndCount({
      where,
      order: { month: 'DESC' },
      skip,
      take,
    });

    return {
      data,
      total,
      page: normalizedPage,
      limit: pageSize,
    };
  }

  /**
   * 사용량 통계 조회
   * @param partnerId - 파트너 ID
   * @param months - 조회할 월 수 (기본값: 12)
   * @returns 사용량 통계
   */
  async getUsageStatistics(
    partnerId: string,
    months: number = 12,
  ): Promise<{
    total: {
      video_count: number;
      storage_gb: number;
      api_calls_count: number;
    };
    monthly: PartnerUsage[];
    trends: {
      video_count: number;
      storage_gb: number;
      api_calls_count: number;
    };
  }> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - months);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const usages = await this.partnerUsageRepository.find({
      where: {
        partner_id: partnerId,
        month: Between(startDate, endDate),
      },
      order: { month: 'ASC' },
    });

    // 총합 계산
    const total = usages.reduce(
      (acc, usage) => ({
        video_count: acc.video_count + usage.video_count,
        storage_gb: acc.storage_gb + usage.storage_gb,
        api_calls_count: acc.api_calls_count + usage.api_calls_count,
      }),
      { video_count: 0, storage_gb: 0, api_calls_count: 0 },
    );

    // 트렌드 계산 (최근 3개월 평균)
    const recentUsages = usages.slice(-3);
    const trends =
      recentUsages.length > 0
        ? recentUsages.reduce(
            (acc, usage) => ({
              video_count: acc.video_count + usage.video_count,
              storage_gb: acc.storage_gb + usage.storage_gb,
              api_calls_count: acc.api_calls_count + usage.api_calls_count,
            }),
            { video_count: 0, storage_gb: 0, api_calls_count: 0 },
          )
        : { video_count: 0, storage_gb: 0, api_calls_count: 0 };

    return {
      total,
      monthly: usages,
      trends: {
        video_count: Math.round(trends.video_count / recentUsages.length),
        storage_gb: Math.round((trends.storage_gb / recentUsages.length) * 100) / 100,
        api_calls_count: Math.round(trends.api_calls_count / recentUsages.length),
      },
    };
  }

  /**
   * 사용량 한도 확인
   * @param partnerId - 파트너 ID
   * @param limits - 한도 설정
   * @returns 한도 초과 여부
   */
  async checkUsageLimits(
    partnerId: string,
    limits: { video_count: number; storage_gb: number; api_calls_count: number },
  ): Promise<{
    exceeded: boolean;
    details: {
      video_count: { current: number; limit: number; exceeded: boolean };
      storage_gb: { current: number; limit: number; exceeded: boolean };
      api_calls_count: { current: number; limit: number; exceeded: boolean };
    };
  }> {
    const currentUsage = await this.getUsage({ partner_id: partnerId });

    const details = {
      video_count: {
        current: currentUsage.video_count,
        limit: limits.video_count,
        exceeded: currentUsage.video_count > limits.video_count,
      },
      storage_gb: {
        current: currentUsage.storage_gb,
        limit: limits.storage_gb,
        exceeded: currentUsage.storage_gb > limits.storage_gb,
      },
      api_calls_count: {
        current: currentUsage.api_calls_count,
        limit: limits.api_calls_count,
        exceeded: currentUsage.api_calls_count > limits.api_calls_count,
      },
    };

    const exceeded = Object.values(details).some((detail) => detail.exceeded);

    return { exceeded, details };
  }

  /**
   * 사용량 리셋
   * @param partnerId - 파트너 ID
   * @param month - 리셋할 월 (기본값: 현재 월)
   * @returns 리셋된 사용량 정보
   */
  async resetUsage(partnerId: string, month?: Date): Promise<PartnerUsage> {
    const targetMonth = month || new Date();
    targetMonth.setDate(1);
    targetMonth.setHours(0, 0, 0, 0);

    const usage = await this.partnerUsageRepository.findOne({
      where: { partner_id: partnerId, month: targetMonth },
    });

    if (usage) {
      const oldValues = {
        video_count: usage.video_count,
        storage_gb: usage.storage_gb,
        api_calls_count: usage.api_calls_count,
      };

      usage.reset();
      const resetUsage = await this.partnerUsageRepository.save(usage);

      // 감사 로그 기록
      await this.auditLogService.create({
        partner_id: partnerId,
        action: 'usage_reset',
        old_values: oldValues,
        new_values: {
          video_count: 0,
          storage_gb: 0,
          api_calls_count: 0,
        },
      });

      return resetUsage;
    } else {
      // 사용량이 없으면 0으로 초기화된 데이터 생성
      const newUsage = this.partnerUsageRepository.create({
        partner_id: partnerId,
        month: targetMonth,
        video_count: 0,
        storage_gb: 0,
        api_calls_count: 0,
      });

      return this.partnerUsageRepository.save(newUsage);
    }
  }

  /**
   * 사용량 백업
   * @param partnerId - 파트너 ID
   * @param months - 백업할 월 수
   * @returns 백업된 사용량 데이터
   */
  async backupUsage(partnerId: string, months: number = 12): Promise<PartnerUsage[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - months);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    return this.partnerUsageRepository.find({
      where: {
        partner_id: partnerId,
        month: Between(startDate, endDate),
      },
      order: { month: 'ASC' },
    });
  }

  /**
   * 월별 사용량 집계
   * @param partnerId - 파트너 ID
   * @param year - 연도
   * @returns 월별 집계 데이터
   */
  async getMonthlyAggregation(partnerId: string, year: number): Promise<PartnerUsage[]> {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31);

    return this.partnerUsageRepository.find({
      where: {
        partner_id: partnerId,
        month: Between(startDate, endDate),
      },
      order: { month: 'ASC' },
    });
  }

  /**
   * 사용량 예측
   * @param partnerId - 파트너 ID
   * @param months - 예측할 월 수
   * @returns 예측된 사용량
   */
  async predictUsage(
    partnerId: string,
    months: number = 3,
  ): Promise<{
    predicted: {
      video_count: number;
      storage_gb: number;
      api_calls_count: number;
    };
    confidence: number;
  }> {
    const statistics = await this.getUsageStatistics(partnerId, 6);

    // 최근 3개월 평균을 기반으로 예측
    const recentUsages = statistics.monthly.slice(-3);

    if (recentUsages.length === 0) {
      return {
        predicted: { video_count: 0, storage_gb: 0, api_calls_count: 0 },
        confidence: 0,
      };
    }

    const avgUsage = recentUsages.reduce(
      (acc, usage) => ({
        video_count: acc.video_count + usage.video_count,
        storage_gb: acc.storage_gb + usage.storage_gb,
        api_calls_count: acc.api_calls_count + usage.api_calls_count,
      }),
      { video_count: 0, storage_gb: 0, api_calls_count: 0 },
    );

    const predicted = {
      video_count: Math.round((avgUsage.video_count / recentUsages.length) * months),
      storage_gb: Math.round((avgUsage.storage_gb / recentUsages.length) * months * 100) / 100,
      api_calls_count: Math.round((avgUsage.api_calls_count / recentUsages.length) * months),
    };

    // 신뢰도 계산 (데이터가 많을수록 높음)
    const confidence = Math.min(recentUsages.length / 3, 1);

    return { predicted, confidence };
  }
}
