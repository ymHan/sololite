import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';
// import { Model } from './model.entity';

@Entity('firmwares')
export class Firmware {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'model_id' })
  @Index()
  modelId: string;

  @Column({ name: 'version' })
  version: string;

  @Column({ name: 'build_number', nullable: true })
  buildNumber: string;

  @Column({ name: 'release_date' })
  releaseDate: Date;

  @Column({ name: 'file_size_bytes' })
  fileSizeBytes: number;

  @Column({ name: 'checksum_md5', nullable: true })
  checksumMd5: string;

  @Column({ name: 'checksum_sha256', nullable: true })
  checksumSha256: string;

  @Column({ name: 'download_url', nullable: true })
  downloadUrl: string;

  @Column({ name: 'is_stable', default: true })
  isStable: boolean;

  @Column({ name: 'is_latest', default: false })
  isLatest: boolean;

  @Column({ name: 'release_notes', type: 'text', nullable: true })
  releaseNotes: string;

  @Column({ name: 'compatibility_matrix', type: 'jsonb', nullable: true })
  compatibilityMatrix: any;

  @Column({ name: 'installation_instructions', type: 'text', nullable: true })
  installationInstructions: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  // Relations
  @ManyToOne('Model', 'firmwares', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  model: any;
}