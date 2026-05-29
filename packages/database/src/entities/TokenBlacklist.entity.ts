import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { User } from './User.entity';

@Entity('token_blacklist')
@Index(['token'], { unique: true })
@Index(['user_id'])
@Index(['expires_at'])
export class TokenBlacklist {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  token: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column()
  user_id: number;

  @CreateDateColumn({ type: 'timestamptz' })
  revoked_at: Date;

  @Column({ type: 'timestamptz' })
  expires_at: Date;
}
