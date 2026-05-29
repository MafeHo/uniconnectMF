import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { User } from './User.entity';

@Entity('push_token')
@Index(['token'], { unique: true })
export class PushToken {
  @PrimaryGeneratedColumn()
  id_token: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_user' })
  user: User;

  @Column()
  id_user: number;

  @Column({ type: 'text' })
  token: string;

  @Column()
  device_type: string;

  @Column({ nullable: true })
  device_name: string;

  @Column({ default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
