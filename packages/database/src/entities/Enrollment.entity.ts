import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User.entity';
import { Course } from './Course.entity';

@Entity('enrollment')
@Index(['id_user', 'id_course'], { unique: true })
export class Enrollment {
  @PrimaryGeneratedColumn()
  id_enrollment: number;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_user' })
  user: User;

  @Column({ nullable: true })
  id_user: number;

  @ManyToOne(() => Course, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_course' })
  course: Course;

  @Column({ nullable: true })
  id_course: number;

  @Column({ nullable: true })
  status: string;
}
