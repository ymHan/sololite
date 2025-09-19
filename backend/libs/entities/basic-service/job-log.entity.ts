import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('job_logs', { schema: 'basic' })
@Index(['jobId', 'at'], { where: 'at IS NOT NULL' })
@Index(['level'], { where: 'level IS NOT NULL' })
export class JobLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @CreateDateColumn()
  createdAt: Date;
}
