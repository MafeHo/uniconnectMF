import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Faculty } from './Faculty.entity';
import { Section } from './Section.entity';
import { AcademicMapping } from './AcademicMapping.entity';

@Entity('career')
export class Career {
  @PrimaryGeneratedColumn()
  id_career: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  code: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @ManyToOne(() => Faculty, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_faculty' })
  faculty: Faculty;

  @Column({ nullable: true })
  id_faculty: number;

  @OneToMany(() => Section, s => s.career)
  sections: Section[];

  @OneToMany(() => AcademicMapping, am => am.career)
  academic_mappings: AcademicMapping[];
}
