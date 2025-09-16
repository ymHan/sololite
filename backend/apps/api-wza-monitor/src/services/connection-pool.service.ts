import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { DataSource, QueryRunner } from 'typeorm';

@Injectable()
export class ConnectionPoolService implements OnModuleDestroy {
  private readonly logger = new Logger(ConnectionPoolService.name);
  private readonly queryRunners = new Set<QueryRunner>();
  private readonly maxPoolSize = 10;
  private readonly connectionTimeout = 30000; // 30초

  constructor(private readonly dataSource: DataSource) {}

  /**
   * 쿼리 러너 풀에서 가져오기
   */
  async getQueryRunner(): Promise<QueryRunner> {
    if (this.queryRunners.size >= this.maxPoolSize) {
      this.logger.warn(
        `Connection pool is full (${this.maxPoolSize}), waiting for available connection`,
      );
      // 풀이 가득 찬 경우 기다림
      await this.waitForAvailableConnection();
    }

    const queryRunner = this.dataSource.createQueryRunner();
    this.queryRunners.add(queryRunner);

    await queryRunner.connect();
    this.logger.debug(`Acquired query runner, pool size: ${this.queryRunners.size}`);

    return queryRunner;
  }

  /**
   * 쿼리 러너를 풀에 반환
   */
  async releaseQueryRunner(queryRunner: QueryRunner): Promise<void> {
    try {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }

      await queryRunner.release();
      this.queryRunners.delete(queryRunner);

      this.logger.debug(`Released query runner, pool size: ${this.queryRunners.size}`);
    } catch (error) {
      this.logger.error('Error releasing query runner:', error);
      // 강제로 풀에서 제거
      this.queryRunners.delete(queryRunner);
    }
  }

  /**
   * 트랜잭션 실행
   */
  async executeTransaction<T>(callback: (queryRunner: QueryRunner) => Promise<T>): Promise<T> {
    const queryRunner = await this.getQueryRunner();

    try {
      await queryRunner.startTransaction();
      const result = await callback(queryRunner);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await this.releaseQueryRunner(queryRunner);
    }
  }

  /**
   * 사용 가능한 연결을 기다림
   */
  private async waitForAvailableConnection(): Promise<void> {
    const startTime = Date.now();

    while (this.queryRunners.size >= this.maxPoolSize) {
      if (Date.now() - startTime > this.connectionTimeout) {
        throw new Error('Connection pool timeout');
      }

      await new Promise((resolve) => {
        // eslint-disable-next-line no-undef
        setTimeout(resolve, 100);
      });
    }
  }

  /**
   * 연결 풀 상태 조회
   */
  getPoolStatus(): {
    activeConnections: number;
    maxConnections: number;
    availableConnections: number;
  } {
    return {
      activeConnections: this.queryRunners.size,
      maxConnections: this.maxPoolSize,
      availableConnections: this.maxPoolSize - this.queryRunners.size,
    };
  }

  /**
   * 연결 풀 정리
   */
  async cleanupPool(): Promise<void> {
    this.logger.log('Cleaning up connection pool...');

    const releasePromises = Array.from(this.queryRunners).map(async (queryRunner) => {
      try {
        await this.releaseQueryRunner(queryRunner);
      } catch (error) {
        this.logger.error('Error during pool cleanup:', error);
      }
    });

    await Promise.allSettled(releasePromises);
    this.logger.log('Connection pool cleanup completed');
  }

  /**
   * 모듈 종료 시 연결 풀 정리
   */
  async onModuleDestroy(): Promise<void> {
    await this.cleanupPool();
  }
}
