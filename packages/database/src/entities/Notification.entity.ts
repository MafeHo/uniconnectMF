import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from './User.entity';

@Entity('notification')
export class Notification {
  @PrimaryGeneratedColumn()
  id_notification: number;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_user' })
  user: User;

  @Column({ nullable: true })
  id_user: number;

  @Column({ nullable: true })
  message: string;

  @Column({ default: false })
  is_read: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @Column({ nullable: true })
  related_entity_id: number;

  @Column({ nullable: true })
  notification_type: string;

  @Column({ default: false })
  push_sent: boolean;
}
