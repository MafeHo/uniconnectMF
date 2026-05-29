import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Career } from './Career.entity';
import { AcademicMapping } from './AcademicMapping.entity';

@Entity('faculty')
export class Faculty {
  @PrimaryGeneratedColumn()
  id_faculty: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  code: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @OneToMany(() => Career, c => c.faculty)
  careers: Career[];

  @OneToMany(() => AcademicMapping, am => am.faculty)
  academic_mappings: AcademicMapping[];
}
