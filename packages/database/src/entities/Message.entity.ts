import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Membership } from './Membership.entity';
import { File } from './File.entity';

@Entity('message')
@Index(['id_membership'])
export class Message {
  @PrimaryGeneratedColumn()
  id_message: number;

  @ManyToOne(() => Membership, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_membership' })
  membership: Membership;

  @Column({ nullable: true })
  id_membership: number;

  @Column({ nullable: true })
  text_content: string;

  @CreateDateColumn()
  send_at: Date;

  @Column({ type: 'text', nullable: true })
  attachments: string;

  @Column({ type: 'timestamptz', nullable: true })
  edited_at: Date;

  @Column({ default: false })
  is_edited: boolean;

  @OneToMany(() => File, (f) => f.message)
  files: File[];
}
