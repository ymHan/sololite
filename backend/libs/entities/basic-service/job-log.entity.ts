import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

@Entity('job_logs', { schema: 'basic' })
@Index(['jobId', 'at'], { where: 'at IS NOT NULL' })
@Index(['level'], { where: 'level IS NOT NULL' })
export class JobLogEntity extends BaseEntity {
    @Column({ type: 'uuid' })
  jobId: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  at: Date;

  @Column({ type: 'text', default: 'info' })
  level: string;

  @Column({ type: 'text', nullable: true })
  fromService: string;

  @Column({ type: 'text', nullable: true })
  code: string;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  context: any;

  }
