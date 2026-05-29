import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Access } from './Access.entity';

@Entity('permission')
export class Permission {
  @PrimaryGeneratedColumn()
  id_permission: number;

  @Column()
  name: string;

  @Column()
  description: string;

  @Column()
  claim: string;

  @OneToMany(() => Access, (a) => a.permission)
  accesses: Access[];
}
