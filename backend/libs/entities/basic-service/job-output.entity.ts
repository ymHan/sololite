import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('job_outputs', { schema: 'basic' })
@Index(['jobId', 'kind'], { where: 'job_id IS NOT NULL' })
export class JobOutputEntity extends BaseEntity {
    @Column({ type: 'uuid' })
  jobId: string;

  @Column({ type: 'text' })
  kind: string;

  @Column({ type: 'text' })
  uri: string;

  @Column({ type: 'jsonb', nullable: true })
  meta: any;

  }
