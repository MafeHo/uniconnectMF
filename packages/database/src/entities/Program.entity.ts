import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Course } from './Course.entity';
import { User } from './User.entity';
import { Event } from './Event.entity';

@Entity('program')
export class Program {
  @PrimaryGeneratedColumn()
  id_program: number;

  @Column({ nullable: true })
  name: string;

  @OneToMany(() => Course, (c) => c.program)
  courses: Course[];

  @OneToMany(() => User, (u) => u.program)
  users: User[];

  @OneToMany(() => Event, (e) => e.program)
  events: Event[];
}
