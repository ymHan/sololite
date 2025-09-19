import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('job_outputs', { schema: 'basic' })
@Index(['jobId', 'kind'], { where: 'job_id IS NOT NULL' })
export class JobOutputEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  jobId: string;

  @Column({ type: 'text' })
  kind: string;

  @Column({ type: 'text' })
  uri: string;

  @Column({ type: 'jsonb', nullable: true })
  meta: any;

  @CreateDateColumn()
  createdAt: Date;
}
