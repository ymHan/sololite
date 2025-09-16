import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { PartnerAuditLog } from '@libs/entities/partner-service';
import { normOffset } from '@libs/common/utils/pagination';
import { GetPartnerAuditLogsDto, CreateAuditLogDto } from '../dto/partner-audit-log.dto';

/**
 * Partner Audit Log Service
 *
 * @description
 * - 파트너 감사 로그 관리 서비스
 * - 파트너 관련 모든 작업의 감사 로그 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 서비스 구조
 */
@Injectable()
export class PartnerAuditLogService {
  constructor(
    @InjectRepository(PartnerAuditLog)
    private readonly partnerAuditLogRepository: Repository<PartnerAuditLog>,
  ) {}

  /**
   * 감사 로그 생성
   * @param createAuditLogDto - 감사 로그 생성 DTO
   * @returns 생성된 감사 로그 정보
   */
  async create(createAuditLogDto: CreateAuditLogDto): Promise<PartnerAuditLog> {
    const auditLog = this.partnerAuditLogRepository.create(createAuditLogDto);
    return this.partnerAuditLogRepository.save(auditLog);
  }

  /**
   * 파트너 감사 로그 조회
   * @param getPartnerAuditLogsDto - 파트너 감사 로그 조회 DTO
   * @returns 감사 로그 목록 및 페이지네이션 정보
   */
  async getAuditLogs(getPartnerAuditLogsDto: GetPartnerAuditLogsDto): Promise<{
    data: PartnerAuditLog[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { partner_id, page, limit, action, from_date, to_date } = getPartnerAuditLogsDto;

    // 검색 조건 구성
    const where: any = { partner_id };

    if (action) {
      where.action = action;
    }

    if (from_date && to_date) {
      where.created_at = Between(new Date(from_date), new Date(to_date));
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
    const [data, total] = await this.partnerAuditLogRepository.findAndCount({
      where,
      order: { created_at: 'DESC' },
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
   * 특정 감사 로그 조회
   * @param id - 감사 로그 ID
   * @returns 감사 로그 정보
   */
  async findById(id: string): Promise<PartnerAuditLog> {
    const auditLog = await this.partnerAuditLogRepository.findOne({
      where: { id },
    });

    if (!auditLog) {
      throw new NotFoundException(`ID '${id}'에 해당하는 감사 로그를 찾을 수 없습니다.`);
    }

    return auditLog;
  }

  /**
   * 파트너별 감사 로그 통계 조회
   * @param partnerId - 파트너 ID
   * @param days - 조회할 일 수 (기본값: 30)
   * @returns 감사 로그 통계
   */
  async getAuditLogStatistics(
    partnerId: string,
    days: number = 30,
  ): Promise<{
    total: number;
    byAction: Record<string, number>;
    byActor: Record<string, number>;
    recentActivity: Date | null;
    mostActiveUser: string | null;
  }> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const auditLogs = await this.partnerAuditLogRepository.find({
      where: {
        partner_id: partnerId,
        created_at: Between(startDate, endDate),
      },
      order: { created_at: 'DESC' },
    });

    const byAction: Record<string, number> = {};
    const byActor: Record<string, number> = {};
    let mostActiveUser: string | null = null;
    let maxActivity = 0;

    auditLogs.forEach((log) => {
      // 액션별 통계
      byAction[log.action] = (byAction[log.action] || 0) + 1;

      // 사용자별 통계
      if (log.actor_id) {
        byActor[log.actor_id] = (byActor[log.actor_id] || 0) + 1;

        if (byActor[log.actor_id] > maxActivity) {
          maxActivity = byActor[log.actor_id];
          mostActiveUser = log.actor_id;
        }
      }
    });

    return {
      total: auditLogs.length,
      byAction,
      byActor,
      recentActivity: auditLogs.length > 0 ? auditLogs[0].created_at : null,
      mostActiveUser,
    };
  }

  /**
   * 감사 로그 요약 조회
   * @param partnerId - 파트너 ID
   * @param days - 조회할 일 수 (기본값: 7)
   * @returns 감사 로그 요약
   */
  async getAuditLogSummary(
    partnerId: string,
    days: number = 7,
  ): Promise<{
    total_count: number;
    action_stats: Record<string, number>;
    last_activity: Date | null;
    most_active_user: string | null;
  }> {
    const statistics = await this.getAuditLogStatistics(partnerId, days);

    return {
      total_count: statistics.total,
      action_stats: statistics.byAction,
      last_activity: statistics.recentActivity,
      most_active_user: statistics.mostActiveUser,
    };
  }

  /**
   * 특정 액션의 감사 로그 조회
   * @param partnerId - 파트너 ID
   * @param action - 액션명
   * @param page - 페이지 번호 (기본값: 1)
   * @param pageSize - 페이지당 항목 수 (기본값: 10)
   * @returns 감사 로그 목록
   */
  async getAuditLogsByAction(
    partnerId: string,
    action: string,
    page: number = 1,
    pageSize: number = 10,
  ): Promise<PartnerAuditLog[]> {
    const { skip, take } = normOffset({ page, pageSize });

    return this.partnerAuditLogRepository.find({
      where: { partner_id: partnerId, action },
      order: { created_at: 'DESC' },
      skip,
      take,
    });
  }

  /**
   * 특정 사용자의 감사 로그 조회
   * @param partnerId - 파트너 ID
   * @param actorId - 사용자 ID
   * @param page - 페이지 번호 (기본값: 1)
   * @param pageSize - 페이지당 항목 수 (기본값: 10)
   * @returns 감사 로그 목록
   */
  async getAuditLogsByActor(
    partnerId: string,
    actorId: string,
    page: number = 1,
    pageSize: number = 10,
  ): Promise<PartnerAuditLog[]> {
    const { skip, take } = normOffset({ page, pageSize });

    return this.partnerAuditLogRepository.find({
      where: { partner_id: partnerId, actor_id: actorId },
      order: { created_at: 'DESC' },
      skip,
      take,
    });
  }

  /**
   * 특정 기간의 감사 로그 조회
   * @param partnerId - 파트너 ID
   * @param startDate - 시작 날짜
   * @param endDate - 종료 날짜
   * @returns 감사 로그 목록
   */
  async getAuditLogsByDateRange(
    partnerId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<PartnerAuditLog[]> {
    return this.partnerAuditLogRepository.find({
      where: {
        partner_id: partnerId,
        created_at: Between(startDate, endDate),
      },
      order: { created_at: 'DESC' },
    });
  }

  /**
   * 감사 로그 검색
   * @param partnerId - 파트너 ID
   * @param searchTerm - 검색어
   * @param page - 페이지 번호 (기본값: 1)
   * @param pageSize - 페이지당 항목 수 (기본값: 20)
   * @returns 감사 로그 목록
   */
  async searchAuditLogs(
    partnerId: string,
    searchTerm: string,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<PartnerAuditLog[]> {
    const { skip, take } = normOffset({ page, pageSize });

    return this.partnerAuditLogRepository
      .createQueryBuilder('auditLog')
      .where('auditLog.partner_id = :partnerId', { partnerId })
      .andWhere(
        '(auditLog.action ILIKE :searchTerm OR auditLog.old_values::text ILIKE :searchTerm OR auditLog.new_values::text ILIKE :searchTerm)',
        { searchTerm: `%${searchTerm}%` },
      )
      .orderBy('auditLog.created_at', 'DESC')
      .skip(skip)
      .take(take)
      .getMany();
  }

  /**
   * 감사 로그 백업
   * @param partnerId - 파트너 ID
   * @param days - 백업할 일 수
   * @returns 백업된 감사 로그 목록
   */
  async backupAuditLogs(partnerId: string, days: number = 90): Promise<PartnerAuditLog[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    return this.partnerAuditLogRepository.find({
      where: {
        partner_id: partnerId,
        created_at: Between(startDate, endDate),
      },
      order: { created_at: 'ASC' },
    });
  }

  /**
   * 오래된 감사 로그 정리
   * @param partnerId - 파트너 ID
   * @param retentionDays - 보관 기간 (일)
   * @returns 삭제된 로그 수
   */
  async cleanupOldAuditLogs(partnerId: string, retentionDays: number = 365): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const result = await this.partnerAuditLogRepository
      .createQueryBuilder()
      .delete()
      .where('partner_id = :partnerId', { partnerId })
      .andWhere('created_at < :cutoffDate', { cutoffDate })
      .execute();

    return result.affected || 0;
  }

  /**
   * 감사 로그 내보내기
   * @param partnerId - 파트너 ID
   * @param format - 내보내기 형식 ('json' | 'csv')
   * @param days - 내보낼 일 수
   * @returns 내보내기 데이터
   */
  async exportAuditLogs(
    partnerId: string,
    format: 'json' | 'csv' = 'json',
    days: number = 30,
  ): Promise<any> {
    const auditLogs = await this.backupAuditLogs(partnerId, days);

    if (format === 'json') {
      return auditLogs;
    } else if (format === 'csv') {
      // CSV 형식으로 변환
      const csvData = auditLogs.map((log) => ({
        id: log.id,
        partner_id: log.partner_id,
        action: log.action,
        actor_id: log.actor_id,
        old_values: JSON.stringify(log.old_values),
        new_values: JSON.stringify(log.new_values),
        ip_address: log.ip_address,
        user_agent: log.user_agent,
        created_at: log.created_at.toISOString(),
      }));

      return csvData;
    }

    return auditLogs;
  }

  /**
   * 실시간 감사 로그 모니터링
   * @param partnerId - 파트너 ID
   * @param callback - 콜백 함수
   * @returns 구독 해제 함수
   */
  async monitorAuditLogs(
    partnerId: string,
    callback: (auditLog: PartnerAuditLog) => void,
  ): Promise<() => void> {
    // 실제 구현에서는 WebSocket이나 Server-Sent Events를 사용할 수 있음
    // 여기서는 간단한 폴링 방식으로 구현
    let lastCheck = new Date();

    const interval = setInterval(async () => {
      try {
        const newLogs = await this.partnerAuditLogRepository.find({
          where: {
            partner_id: partnerId,
            created_at: Between(lastCheck, new Date()),
          },
          order: { created_at: 'ASC' },
        });

        newLogs.forEach(callback);
        lastCheck = new Date();
      } catch (error) {
        console.error('감사 로그 모니터링 오류:', error);
      }
    }, 1000); // 1초마다 체크

    return () => clearInterval(interval);
  }
}
