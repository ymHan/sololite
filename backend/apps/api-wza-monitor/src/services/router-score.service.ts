import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class RouterScoreService {
  private readonly logger = new Logger(RouterScoreService.name);

  constructor(private readonly _db: DataSource) {
    // TODO: 실제 구현에서 _db 사용
  }

  /**
   * 메트릭 수집 후 라우터 점수 재계산
   * BullMQ 작업 완료 후 호출됨
   */
  async recalculateRouterScores(): Promise<void> {
    try {
      this.logger.debug('Starting router score recalculation...');

      const queryRunner = this._db.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        // SQL의 정교한 라우터 점수 계산 공식 적용
        await queryRunner.query(`
          UPDATE wowza_metric_latest ml
          SET router_score = (
            CASE
              WHEN n.drain_mode OR NOT n.enabled THEN 1e9
              ELSE (COALESCE(ml.cpu_pct,0)*0.25
                  + COALESCE(ml.mem_pct,0)*0.20
                  + LEAST(COALESCE(ml.nic_out_mbps,0)/10.0, 30)*0.20
                  + COALESCE(ml.live_streams,0)*0.15
                  + (COALESCE(ml.http_sessions,0) + COALESCE(ml.rtmp_sessions,0))*0.15
                  + COALESCE(ml.disk_iowait_pct,0)*0.05)
                  + n.weight_bias
            END
          ),
          updated_at = now()
          FROM wowza_node n
          WHERE n.id = ml.node_id
        `);

        // 점수가 음수가 되지 않도록 보정
        await queryRunner.query(`
          UPDATE wowza_metric_latest 
          SET router_score = GREATEST(router_score, 0),
              updated_at = now()
          WHERE router_score < 0
        `);

        await queryRunner.commitTransaction();

        const updatedCount = await this._db.query(`
          SELECT COUNT(*) as count 
          FROM wowza_metric_latest ml
          JOIN wowza_node n ON ml.node_id = n.id
          WHERE n.enabled = true
        `);

        this.logger.debug(`Router scores recalculated for ${updatedCount[0].count} nodes`);
      } catch (error) {
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        await queryRunner.release();
      }
    } catch (error) {
      this.logger.error('Failed to recalculate router scores:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  /**
   * 특정 노드의 라우터 점수만 재계산
   */
  async recalculateNodeScore(nodeId: number): Promise<number> {
    try {
      const result = await this._db.query(
        `
        UPDATE wowza_metric_latest ml
        SET router_score = (
          CASE
            WHEN n.drain_mode OR NOT n.enabled THEN 1e9
            ELSE (COALESCE(ml.cpu_pct,0)*0.25
                + COALESCE(ml.mem_pct,0)*0.20
                + LEAST(COALESCE(ml.nic_out_mbps,0)/10.0, 30)*0.20
                + COALESCE(ml.live_streams,0)*0.15
                + (COALESCE(ml.http_sessions,0) + COALESCE(ml.rtmp_sessions,0))*0.15
                + COALESCE(ml.disk_iowait_pct,0)*0.05)
                + n.weight_bias
          END
        ),
        updated_at = now()
        FROM wowza_node n
        WHERE n.id = ml.node_id
          AND ml.node_id = $1
        RETURNING router_score
      `,
        [nodeId],
      );

      const score = result[0]?.router_score || 0;
      this.logger.debug(`Recalculated router score for node ${nodeId}: ${score}`);
      return score;
    } catch (error) {
      this.logger.error(`Failed to recalculate score for node ${nodeId}:`, error);
      throw error;
    }
  }

  /**
   * 주기적으로 라우터 점수 재계산 (1분마다)
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async scheduleRouterScoreRecalculation(): Promise<void> {
    try {
      await this.recalculateRouterScores();
      this.logger.debug('Router scores recalculated successfully');
    } catch (error) {
      this.logger.error('Failed to recalculate router scores:', error);
    }
  }

  /**
   * 주기적으로 라우터 점수 검증 (5분마다)
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async validateRouterScores(): Promise<void> {
    try {
      const invalidScores = await this._db.query(`
        SELECT ml.node_id, ml.router_score, n.name
        FROM wowza_metric_latest ml
        JOIN wowza_node n ON ml.node_id = n.id
        WHERE n.enabled = true
          AND (ml.router_score IS NULL OR ml.router_score < 0 OR ml.router_score > 1e9)
      `);

      if (invalidScores.length > 0) {
        this.logger.warn(
          `Found ${invalidScores.length} nodes with invalid router scores:`,
          invalidScores,
        );
        await this.recalculateRouterScores();
      }
    } catch (error) {
      this.logger.error('Failed to validate router scores:', error);
    }
  }
}
