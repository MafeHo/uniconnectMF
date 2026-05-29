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
import { Program } from './Program.entity';

@Entity('events')
@Index(['date'])
@Index(['type'])
@Index(['id_program'])
@Index(['created_by'])
export class Event {
  @PrimaryGeneratedColumn()
  id_event: number;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'timestamp' })
  date: Date;

  @Column({ type: 'text' })
  time: string;

  @Column({ type: 'text' })
  location: string;

  @Column({
    type: 'enum',
    enum: ['Cultural', 'Deportivo', 'Academico', 'Social'],
  })
  type: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @Column()
  created_by: number;

  @ManyToOne(() => Program, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_program' })
  program: Program;

  @Column({ nullable: true })
  id_program: number;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
