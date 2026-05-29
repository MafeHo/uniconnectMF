import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Program } from './Program.entity';
import { Group } from './Group.entity';
import { Enrollment } from './Enrollment.entity';

@Entity('course')
export class Course {
  @PrimaryGeneratedColumn()
  id_course: number;

  @Column({ nullable: true })
  name: string;

  @ManyToOne(() => Program, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_program' })
  program: Program;

  @Column({ nullable: true })
  id_program: number;

  @OneToMany(() => Group, (g) => g.course)
  groups: Group[];

  @OneToMany(() => Enrollment, (e) => e.course)
  enrollments: Enrollment[];
}
